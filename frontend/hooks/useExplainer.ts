import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Backend, ChatMessage, ModelOption, PromptBudget } from "../llm/types";
import { acquire, release, releaseWhenIdle } from "../llm/engine";
import { wllamaBackend } from "../llm/wllama";
import { isNetworkError, webllmBackend } from "../llm/webllm";
import { detectLocal } from "../llm/detect";
import { PROVIDERS, type ProviderId, isProviderId } from "../llm/providers";
import { cleanKey, forgetKey, loadKey, saveKey } from "../llm/cloudKey";

const CHOICE_KEY = "lectrace:explain-backend";
const CLOUD_KEY = "lectrace:explain-cloud";
// Wait this long after a step change before asking for an answer, so holding an
// arrow key doesn't start (and, in the cloud, pay for) an answer on every step.
const DEBOUNCE_MS = 250;

export type ExplainStatus =
  | "needs-consent" | "needs-settings" | "loading" | "streaming" | "done" | "error";
export type BackendChoice = "local" | "cloud";

/** The reader's cloud choice. The key is kept apart from it (see cloudKey.ts). */
export interface CloudChoice {
  provider: ProviderId;
  model: ModelOption;
}

// Every browser that runs the viewer has WebAssembly, so the CPU engine always works.
export const canExplain = typeof WebAssembly === "object";

// A small model drifts and repeats itself in long answers, so keep them short.
const ANSWER: Record<PromptBudget, { maxTokens: number; temperature: number }> = {
  small: { maxTokens: 150, temperature: 0.3 },
  large: { maxTokens: 400, temperature: 0.3 },
};

const cpu: Backend = wllamaBackend();
let gpu: Backend | null = null;
// Set once the GPU fails to run the model; the CPU is used from then on.
let gpuFailed = false;
let generation: AbortController | null = null;

/** The on-device backend for this browser: the GPU if it has a real one that hasn't failed. */
async function pickLocal(): Promise<Backend> {
  const device = await detectLocal();
  if (!device.gpu || gpuFailed) return cpu;
  gpu ??= webllmBackend(device.f16);
  return gpu;
}

// Each model is a separate download, so each is agreed to separately. The CPU
// keeps the key it had before there was a choice.
function consentKey(backend: Backend): string {
  return backend.id === "cpu" ? "lectrace:explain-download" : `lectrace:explain-download:${backend.id}`;
}

export function useExplainer() {
  const [status, setStatus] = useState<ExplainStatus>("loading");
  const [text, setText] = useState("");
  const [progress, setProgress] = useState(0);
  // Bumped on consent, so explain() reads the new answer from storage.
  const [consents, setConsents] = useState(0);
  const [local, setLocal] = useState<Backend | null>(null);
  const [fellBack, setFellBack] = useState(false);
  const [choice, setChoice] = useState<BackendChoice>(
    () => (localStorage.getItem(CHOICE_KEY) === "cloud" ? "cloud" : "local"),
  );
  const [cloud, setCloud] = useState<CloudChoice | null>(readCloudChoice);
  const cache = useRef(new Map<string, string>());
  const latest = useRef(0);

  useEffect(() => {
    let live = true;
    void pickLocal().then((picked) => { if (live) setLocal(picked); });
    return () => { live = false; };
  }, []);

  // The on-device backend (null while the GPU is probed), or a new cloud backend
  // whenever its settings change (null until there is a model and a key).
  const backend = useMemo<Backend | null>(() => {
    if (choice === "local") return local;
    const key = cloud && loadKey(cloud.provider);
    if (!cloud || !key) return null;
    return PROVIDERS[cloud.provider].backend(cloud.model, key);
  }, [choice, cloud, local]);

  // Closing the card stops its answer, which in the cloud also stops the billing.
  useEffect(() => () => {
    latest.current++;
    generation?.abort();
    releaseWhenIdle();
  }, []);

  const consent = useCallback(() => {
    if (!backend) return;
    localStorage.setItem(consentKey(backend), "1");
    // Ask the browser not to evict the cached model when storage runs low.
    navigator.storage?.persist?.().catch(() => {});
    setConsents((n) => n + 1);
  }, [backend]);

  const choose = useCallback((next: BackendChoice) => {
    localStorage.setItem(CHOICE_KEY, next);
    setChoice(next);
  }, []);

  /**
   * Save the provider and model, and the reader's key if they typed one: an empty
   * key keeps the saved one. Throws a message for the reader if there is no key.
   */
  const configureCloud = useCallback((next: CloudChoice, key: string, remember: boolean) => {
    const kept = cleanKey(key) || loadKey(next.provider);
    if (!kept) throw new Error("Enter your API key.");
    // A key the reader has moved away from shouldn't linger in the browser.
    if (cloud && cloud.provider !== next.provider) forgetKey(cloud.provider);
    saveKey(next.provider, kept, remember);
    localStorage.setItem(CLOUD_KEY, JSON.stringify(next));
    setCloud({ ...next });
  }, [cloud]);

  const resetCloud = useCallback(() => {
    if (cloud) forgetKey(cloud.provider);
    localStorage.removeItem(CLOUD_KEY);
    setCloud(null);
  }, [cloud]);

  /** Explain one step. `key` names the step; `build` makes a prompt sized for the backend. */
  const explain = useCallback(async (
    key: string, build: (budget: PromptBudget) => ChatMessage[], restarted = false,
  ): Promise<void> => {
    const run = ++latest.current;
    const isCurrent = () => run === latest.current;

    // A backend answers one request at a time, so stop the answer for the previous step.
    generation?.abort();
    generation = null;

    if (!backend) return setStatus(choice === "cloud" ? "needs-settings" : "loading");
    if (backend.id !== "cloud" && localStorage.getItem(consentKey(backend)) !== "1") {
      return setStatus("needs-consent");
    }

    const cacheKey = `${backend.id}:${backend.where}:${backend.model}:${key}`;
    const cached = cache.current.get(cacheKey);
    if (cached) {
      setText(cached);
      return setStatus("done");
    }

    try {
      setStatus("loading");
      setText("");
      setProgress(0);
      const llm = await acquire(backend, (fraction, message) => {
        if (!isCurrent()) return;
        setProgress(fraction);
        setText(message);
      });
      await new Promise((resolve) => setTimeout(resolve, DEBOUNCE_MS));
      if (!isCurrent()) return;

      setStatus("streaming");
      setText("");
      const controller = new AbortController();
      generation = controller;

      let answer = "";
      const stream = llm.generate(build(llm.budget), { signal: controller.signal, ...ANSWER[llm.budget] });
      for await (const chunk of stream) {
        if (!isCurrent()) return;
        answer += chunk;
        const whole = llm.budget === "small" ? firstSentences(answer) : null;
        if (whole) {
          // Enough said: stop here, rather than let a small model ramble on.
          answer = whole;
          controller.abort();
          break;
        }
        setText(answer);
      }
      setText(answer);
      cache.current.set(cacheKey, answer);
      setStatus("done");
    } catch (e) {
      if (!isCurrent()) return;
      // A GPU that can't run the model (too little memory, a lost device, a driver
      // bug) hands over to the CPU. A network failure would fail there too, so it
      // is reported instead.
      if (backend.id === "gpu" && !isNetworkError(e)) {
        console.warn("lectrace explain: the GPU couldn't run the model, using the CPU.", e);
        gpuFailed = true;
        void release();
        setFellBack(true);
        setLocal(cpu);
        return;
      }
      // The CPU engine can crash (a browser short of memory, say). A fresh one usually
      // works, so restart it once before bothering the reader.
      if (backend.id === "cpu" && !restarted && isEngineCrash(e)) {
        console.warn("lectrace explain: the model stopped, restarting it.", e);
        await release();
        if (isCurrent()) return explain(key, build, true);
        return;
      }
      console.error("lectrace explain:", e);
      // A broken on-device engine is rebuilt on the next request; a cloud error
      // (a refused key, say) is no reason to drop the model loaded on the device.
      if (backend.id !== "cloud") void release();
      setText(backend.id === "cloud" ? messageOf(e) : describeLocalError(e));
      setStatus("error");
    }
  // consents is read through localStorage; listing it reruns explain() after consent.
  }, [backend, choice, consents]);

  return {
    status, text, progress, explain, consent, fellBack,
    choice, choose, backend, cloud, configureCloud, resetCloud,
  };
}

const MAX_SENTENCES = 3;

/** The first few sentences, once there is text after them; null until then. */
function firstSentences(text: string): string | null {
  // A sentence ends with a stop, a space and something that can start the next one,
  // so "3.5", "e.g. low" and "numbers[2]." inside code don't count as ends.
  const ends = [...text.matchAll(/[.!?][)"'`*]*(?=\s+[A-Z`"*(])/g)];
  const last = ends[MAX_SENTENCES - 1];
  return last ? text.slice(0, last.index + last[0].length) : null;
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
const nameOf = (e: unknown) => (e as { name?: string } | null)?.name ?? "";
const isDownloadError = (e: unknown) =>
  isNetworkError(e) || (e as { type?: string } | null)?.type === "download_error" || /incomplete (download|part)/i.test(messageOf(e));

/** True if the engine itself failed, as opposed to the network, the disk or another tab. */
function isEngineCrash(e: unknown): boolean {
  return !isDownloadError(e) && !["QuotaExceededError", "NoModificationAllowedError"].includes(nameOf(e));
}

/** What went wrong with an on-device model, and what the reader can do about it. */
function describeLocalError(e: unknown): string {
  if (nameOf(e) === "QuotaExceededError") {
    return "there isn't enough free storage for the model. Free some disk space (a private window also has less), or choose a cloud model.";
  }
  if (nameOf(e) === "NoModificationAllowedError") {
    return "another tab is downloading the model. Wait for it to finish, then try again.";
  }
  if (isDownloadError(e)) {
    return "the model didn't finish downloading. Check your internet connection, then try again: it continues from where it stopped.";
  }
  return `the model stopped (${messageOf(e)}). Close other tabs to free memory and try again, or choose a cloud model.`;
}

function readCloudChoice(): CloudChoice | null {
  try {
    const saved = JSON.parse(localStorage.getItem(CLOUD_KEY) ?? "null");
    const model = saved?.model;
    if (!isProviderId(saved?.provider) || typeof model?.id !== "string" || typeof model?.label !== "string") {
      return null;
    }
    return { provider: saved.provider, model: { id: model.id, label: model.label, lowEffort: model.lowEffort === true } };
  } catch {
    return null;
  }
}
