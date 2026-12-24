// The cloud providers a reader can choose. Each one's endpoint is fixed here,
// never typed in or read from a link, so a key can only go to its own provider.
import type { Backend, ModelOption } from "./types";
import { anthropicBackend, listAnthropicModels } from "./anthropic";
import { listOpenAIModels, openAIBackend } from "./openai";

export type ProviderId = "anthropic" | "openai";

export interface Provider {
  id: ProviderId;
  label: string;
  keyPlaceholder: string;
  /**
   * The provider's current models, shown before a key is entered. A key replaces
   * them with the provider's own list for that key. The first is the default.
   */
  models: ModelOption[];
  listModels(key: string, signal?: AbortSignal): Promise<ModelOption[]>;
  backend(model: ModelOption, key: string): Backend;
}

export const PROVIDERS: Record<ProviderId, Provider> = {
  anthropic: {
    id: "anthropic",
    label: "Anthropic (Claude)",
    keyPlaceholder: "sk-ant-…",
    models: [
      { id: "claude-opus-5-5", label: "Claude Opus 5.5", lowEffort: true },
      { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", lowEffort: true },
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", lowEffort: true },
      { id: "claude-fable-5-2", label: "Claude Fable 5.2", lowEffort: true },
    ],
    listModels: listAnthropicModels,
    backend: anthropicBackend,
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    keyPlaceholder: "sk-…",
    // From developers.openai.com/api/docs/models, December 2026; all support
    // Chat Completions with streaming and a low reasoning effort.
    models: [
      { id: "gpt-6.3-astra", label: "GPT-6.3 Astra", lowEffort: true },
      { id: "gpt-6.2-sol", label: "GPT-6.2 Sol", lowEffort: true },
      { id: "gpt-6.1-terra", label: "GPT-6.1 Terra", lowEffort: true },
      { id: "gpt-6-luna", label: "GPT-6 Luna", lowEffort: true },
    ],
    listModels: listOpenAIModels,
    backend: openAIBackend,
  },
};

/**
 * The provider's list for a key, ordered as the built-in list where they overlap,
 * so the default stays first, and keeping what the built-in list knows about each.
 */
export function mergeModels(provider: ProviderId, live: ModelOption[]): ModelOption[] {
  const known = PROVIDERS[provider].models;
  const byId = new Map(known.map((m) => [m.id, m]));
  const first = known.filter((m) => live.some((l) => l.id === m.id));
  const rest = live.filter((m) => !byId.has(m.id));
  return [...first, ...rest];
}

export function isProviderId(value: unknown): value is ProviderId {
  return typeof value === "string" && Object.hasOwn(PROVIDERS, value);
}
