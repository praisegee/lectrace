import { Component, type ReactNode, useEffect, useState } from "react";
import type { Trace } from "../../types/trace";
import type { ModelOption } from "../../llm/types";
import { PROVIDERS, type ProviderId, mergeModels } from "../../llm/providers";
import { cleanKey, isRemembered, loadKey } from "../../llm/cloudKey";
import { type BackendChoice, type CloudChoice, useExplainer } from "../../hooks/useExplainer";
import { buildExplainMessages } from "../../utils/explainPrompt";
import { buildEnv } from "./EnvPanel";
import { MarkdownView } from "../renderers/MarkdownView";
import { CloseIcon, SparkleIcon } from "../icons";

interface Props {
  trace: Trace;
  tracePath: string;
  stepIndex: number;
  onClose: () => void;
}

/** The card is an extra: if it breaks, only it closes, never the lecture behind it. */
class CardBoundary extends Component<{ onClose: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error("lectrace explain:", e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="explain-card">
        <div className="explain-header">
          <span>Explain</span>
          <button onClick={this.props.onClose} aria-label="Close explanation"><CloseIcon size={14} /></button>
        </div>
        <div className="explain-body explain-body--error">Explanations don't work in this browser. The lecture itself isn't affected.</div>
      </div>
    );
  }
}

export function ExplainCard(props: Props) {
  return <CardBoundary onClose={props.onClose}><Explain {...props} /></CardBoundary>;
}

function Explain({ trace, tracePath, stepIndex, onClose }: Props) {
  const {
    status, text, progress, explain, consent, fellBack,
    choice, choose, backend, cloud, configureCloud, resetCloud,
  } = useExplainer();
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const elapsed = useElapsedSeconds(status === "loading");

  useEffect(() => {
    explain(
      `${tracePath}:${stepIndex}`,
      (budget) => buildExplainMessages(trace, stepIndex, buildEnv(trace, stepIndex), budget),
    );
  }, [trace, tracePath, stepIndex, explain, attempt]);

  const showSettings = choice === "cloud" && (editing || status === "needs-settings");

  return (
    <div className="explain-card">
      <div className="explain-header">
        <SparkleIcon size={14} />
        <span>Explain step {stepIndex + 1}</span>
        <select
          className="explain-backend"
          value={choice}
          onChange={(e) => { setEditing(false); choose(e.target.value as BackendChoice); }}
          aria-label="Where the model runs"
        >
          <option value="local">On this device</option>
          <option value="cloud">Cloud model</option>
        </select>
        <button onClick={onClose} aria-label="Close explanation"><CloseIcon size={14} /></button>
      </div>
      <div className={`explain-body explain-body--${showSettings ? "needs-settings" : status}`}>
        {showSettings ? (
          <CloudForm
            initial={cloud}
            onSave={(settings, key, remember) => { configureCloud(settings, key, remember); setEditing(false); }}
            onCancel={cloud ? () => setEditing(false) : undefined}
          />
        ) : (
          <>
            {status === "needs-consent" && (
              <>
                {fellBack && backend?.id === "cpu" && <p>Your graphics card couldn't run the model, so it can run on your processor instead.</p>}
                <p>
                  Explanations come from a small AI model that runs on your {backend?.id === "gpu" ? "graphics card" : "computer's processor"}.
                  {" "}The first use downloads it ({backend?.downloadSize}); after that it loads from your browser's cache.
                </p>
                <button className="explain-download" onClick={consent}>Download model</button>
              </>
            )}
            {status === "loading" && (
              <>
                <div className="explain-progress-label">
                  <span>{backend?.id === "cloud" ? "Connecting…" : "Loading the model…"} {formatElapsed(elapsed)}</span>
                  {backend?.id !== "cloud" && <span>{Math.round(progress * 100)}%</span>}
                </div>
                {backend?.id !== "cloud" && (
                  <>
                    <progress className="explain-progress" value={progress} />
                    <small>
                      {text || `The first time, this downloads the model (${backend?.downloadSize ?? "a few hundred MB"}), which can take several minutes. After that it loads from your browser's cache.`}
                    </small>
                  </>
                )}
              </>
            )}
            {status === "streaming" && !text && "Thinking…"}
            {(status === "streaming" || status === "done") && <MarkdownView content={text} untrusted />}
            {status === "error" && (
              <>
                <p>Couldn't get an explanation: {text}</p>
                <button className="explain-download" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
              </>
            )}
          </>
        )}
      </div>
      <div className="explain-footer">
        {backend?.id === "cloud"
          ? <>Sent to {backend.where} ({backend.model}) · <button className="explain-link" onClick={() => setEditing(true)}>Settings</button> · <button className="explain-link" onClick={() => { setEditing(false); resetCloud(); }}>Forget</button> · AI can be wrong</>
          : choice === "cloud" ? "Nothing from the lecture is sent until you save" : `Runs ${backend?.where ?? "on your device"} · AI can be wrong`}
      </div>
    </div>
  );
}

interface CloudFormProps {
  initial: CloudChoice | null;
  onSave: (choice: CloudChoice, key: string, remember: boolean) => void;
  onCancel?: () => void;
}

// Wait for the reader to stop typing before checking a key against the provider.
const KEY_PAUSE_MS = 600;

function CloudForm({ initial, onSave, onCancel }: CloudFormProps) {
  const [provider, setProvider] = useState<ProviderId>(initial?.provider ?? "anthropic");
  const [key, setKey] = useState("");
  const [models, setModels] = useState<ModelOption[]>(() => withModel(initial?.provider ?? "anthropic", initial));
  const [modelId, setModelId] = useState(() => initial?.model.id ?? PROVIDERS[provider].models[0].id);
  const [checking, setChecking] = useState(false);
  const [remember, setRemember] = useState(() => isRemembered(initial?.provider ?? "anthropic"));
  const [error, setError] = useState("");
  const saved = loadKey(provider);
  const typed = cleanKey(key);
  const usable = typed || saved;

  // The built-in list shows at once. With a key, the provider's own list for it
  // replaces it, which also tells whether the key works before anything from the
  // lecture is sent. If that fails, the built-in list stays and the error shows.
  useEffect(() => {
    setError("");
    if (!usable) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const live = await PROVIDERS[provider].listModels(usable, controller.signal);
        if (controller.signal.aborted) return;
        if (!live.length) throw new Error("This key can't use any chat models.");
        const list = mergeModels(provider, live);
        setModels(list);
        setModelId((current) => (list.some((m) => m.id === current) ? current : list[0].id));
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    }, typed ? KEY_PAUSE_MS : 0);
    return () => { controller.abort(); clearTimeout(timer); setChecking(false); };
  }, [provider, typed, usable]);

  const pickProvider = (next: ProviderId) => {
    setProvider(next);
    setKey("");
    const list = withModel(next, initial);
    setModels(list);
    setModelId(initial?.provider === next ? initial.model.id : list[0].id);
    setRemember(isRemembered(next));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const model = models.find((m) => m.id === modelId);
    if (!model) return;
    try {
      onSave({ provider, model }, key, remember);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <form className="explain-cloud" onSubmit={submit}>
      <p>Each explanation sends this step's code and variable values to the provider you choose, using your own API key.</p>
      <label>
        Provider
        <select value={provider} onChange={(e) => pickProvider(e.target.value as ProviderId)}>
          {Object.values(PROVIDERS).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      <label>
        API key
        <input
          type="password" value={key} onChange={(e) => setKey(e.target.value)}
          placeholder={saved ? "Saved. Type a new key to replace it" : PROVIDERS[provider].keyPlaceholder}
          autoComplete="off" spellCheck={false}
        />
      </label>
      <label>
        Model
        <select value={modelId} onChange={(e) => setModelId(e.target.value)}>
          {models.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <label className="explain-remember">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Remember the key on this device (otherwise it's forgotten when the tab closes)
      </label>
      {error && <p className="explain-error">{error}</p>}
      <div className="explain-actions">
        <button type="submit" className="explain-download" disabled={!usable}>Save</button>
        {checking && <span className="explain-checking">Checking the key…</span>}
        {onCancel && <button type="button" className="explain-link" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

/** The provider's built-in models, plus the saved one if the list no longer has it. */
function withModel(provider: ProviderId, saved: CloudChoice | null): ModelOption[] {
  const list = PROVIDERS[provider].models;
  if (saved?.provider !== provider || list.some((m) => m.id === saved.model.id)) return list;
  return [saved.model, ...list];
}

function useElapsedSeconds(running: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    setSeconds(0);
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [running]);
  return seconds;
}

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}
