import type AnthropicClient from "@anthropic-ai/sdk";
import type { Backend, ModelOption } from "./types";
import { keyHint } from "./cloudKey";

type SDK = typeof import("@anthropic-ai/sdk");

// Thinking tokens count toward max_tokens, so leave room for them; the prompt
// itself asks for a few sentences.
const MAX_TOKENS = 4096;
// The models the server-side fallback covers: if one declines a request, the
// API reruns it on another model in the same call instead of returning nothing.
const FALLBACK_MODELS = new Set([
  "claude-fable-5-2", "claude-fable-5-1", "claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5",
]);

let sdk: Promise<SDK> | null = null;

// The SDK is a lazy chunk: only readers who choose Anthropic download it.
async function connect(key: string): Promise<{ sdk: SDK; client: AnthropicClient }> {
  sdk ??= import("@anthropic-ai/sdk");
  const loaded = await sdk;
  // The key is the reader's own, typed into this page and sent only to Anthropic,
  // which is the case this option exists for.
  return { sdk: loaded, client: new loaded.default({ apiKey: key, dangerouslyAllowBrowser: true }) };
}

/** The models this key can use, newest first, as Anthropic lists them. */
export async function listAnthropicModels(key: string, signal?: AbortSignal): Promise<ModelOption[]> {
  const { sdk, client } = await connect(key);
  const models: ModelOption[] = [];
  try {
    for await (const model of client.models.list({ limit: 100 }, { signal })) {
      models.push({
        id: model.id,
        label: model.display_name,
        lowEffort: model.capabilities?.effort?.low?.supported ?? false,
      });
    }
  } catch (e) {
    throw new Error(describe(sdk, e, "the model list", key));
  }
  return models;
}

export function anthropicBackend(model: ModelOption, key: string): Backend {
  let connection: { sdk: SDK; client: AnthropicClient } | null = null;

  return {
    id: "cloud",
    model: model.id,
    where: "api.anthropic.com",
    budget: "large",

    async load() {
      connection ??= await connect(key);
    },

    async *generate(messages, { signal }) {
      if (!connection) throw new Error("Not connected.");
      const { sdk, client } = connection;
      const params = {
        model: model.id,
        max_tokens: MAX_TOKENS,
        // The Messages API takes the system prompt on its own, not as a message.
        system: messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n"),
        messages: messages
          .filter((m) => m.role !== "system")
          .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
        // Explaining one line needs little deliberation; models without the
        // setting get none rather than an error.
        ...(model.lowEffort && { output_config: { effort: "low" as const } }),
      };
      const stream = FALLBACK_MODELS.has(model.id)
        ? client.beta.messages.stream(
          { ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }, { signal },
        )
        : client.messages.stream(params, { signal });

      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            yield event.delta.text;
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") throw new Error("The model declined to explain this step.");
      } catch (e) {
        if (signal.aborted) throw e;
        throw new Error(describe(sdk, e, model.id, key));
      } finally {
        // Leaving early (the reader moved on) closes the connection, so Anthropic
        // stops generating, and billing, the rest of the answer.
        stream.abort();
      }
    },

    async unload() {},
  };
}

/** A message fit to show the reader, from the SDK's typed errors. */
function describe(sdk: SDK, e: unknown, what: string, key: string): string {
  const { default: Anthropic } = sdk;
  if (e instanceof Anthropic.AuthenticationError) {
    return `Anthropic refused the API key${keyHint(key)}. Check that it is listed at platform.claude.com and hasn't been revoked.`;
  }
  if (e instanceof Anthropic.PermissionDeniedError) return `This key isn't allowed to use ${what}.`;
  if (e instanceof Anthropic.NotFoundError) return `Anthropic has no model named "${what}".`;
  if (e instanceof Anthropic.RateLimitError) return "Anthropic is rate limiting this key. Wait a moment and try again.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach Anthropic. Check your internet connection.";
  if (e instanceof Anthropic.APIError) return `Anthropic answered with an error (${e.status ?? "no status"}): ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}
