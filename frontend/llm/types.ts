// The one shape every way of running a model has, so the explain UI never depends
// on a particular library.

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type BackendId = "gpu" | "cpu" | "cloud";

/** How much context the prompt builder may send: a small local model or a large cloud one. */
export type PromptBudget = "small" | "large";

export interface GenerateOptions {
  signal: AbortSignal;
  /** Room for the answer. Cloud backends set their own, since reasoning counts toward it. */
  maxTokens: number;
  /** Used by the on-device models; current cloud models reject anything but their default. */
  temperature: number;
}

/** A model a cloud provider offers, as its model list describes it. */
export interface ModelOption {
  id: string;
  label: string;
  /** The model accepts a low reasoning effort (Anthropic's output_config.effort). */
  lowEffort?: boolean;
}

export type Progress = (fraction: number, text: string) => void;

export interface Backend {
  readonly id: BackendId;
  /** Names the model, so answers from different models never share a cache entry. */
  readonly model: string;
  /** Where the prompt goes, for the footer: "on your device (GPU)" or a host name. */
  readonly where: string;
  readonly budget: PromptBudget;
  /** For a model that runs on the device: how much its first use downloads, e.g. "about 290 MB". */
  readonly downloadSize?: string;
  /** Download and start the model. Safe to call again after unload(). */
  load(onProgress: Progress): Promise<void>;
  /** Stream the answer as text chunks; stops early when the signal aborts. */
  generate(messages: ChatMessage[], options: GenerateOptions): AsyncIterable<string>;
  unload(): Promise<void>;
}
