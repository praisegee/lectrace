import type { Backend, ModelOption } from "./types";
import { keyHint } from "./cloudKey";

const API = "https://api.openai.com/v1/";
// Reasoning models spend part of this before they write; the prompt asks for a
// few sentences.
const MAX_TOKENS = 4096;
// The model list holds every model the key can reach: keep the ones that chat.
const CHAT = /^(gpt-|o\d|chatgpt-)/;
const NOT_CHAT = /audio|realtime|transcribe|tts|image|search|embedding|instruct|codex|moderation|cyber|live/;

// Send only what the reader typed: no cookies, no Referer, and no following a
// redirect, which would carry the key to another host.
const SAFE: RequestInit = {
  credentials: "omit",
  referrerPolicy: "no-referrer",
  redirect: "error",
  cache: "no-store",
};

/** The chat models this key can use, newest first. */
export async function listOpenAIModels(key: string, signal?: AbortSignal): Promise<ModelOption[]> {
  const res = await request(new URL("models", API), { ...SAFE, signal, headers: { Authorization: `Bearer ${key}` } }, signal);
  if (!res.ok) throw new Error(await describeFailure(res, "the model list", key));
  const { data } = await res.json() as { data: { id: string; created: number }[] };
  return data
    .filter((m) => CHAT.test(m.id) && !NOT_CHAT.test(m.id))
    .sort((a, b) => b.created - a.created)
    .map((m) => ({ id: m.id, label: m.id }));
}

export function openAIBackend(model: ModelOption, key: string): Backend {
  return {
    id: "cloud",
    model: model.id,
    where: "api.openai.com",
    budget: "large",

    async load() {},

    async *generate(messages, { signal }) {
      const res = await request(new URL("chat/completions", API), {
        ...SAFE,
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        // No temperature: reasoning models accept only their default. Explaining
        // one line needs little deliberation, so ask for low effort where the
        // model is known to accept it.
        body: JSON.stringify({
          model: model.id, messages, stream: true, max_completion_tokens: MAX_TOKENS,
          ...(model.lowEffort && { reasoning_effort: "low" }),
        }),
      }, signal);
      if (!res.ok) throw new Error(await describeFailure(res, model.id, key));
      yield* streamedText(res.body!);
    },

    async unload() {},
  };
}

async function request(url: URL, init: RequestInit, signal?: AbortSignal): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error("Couldn't reach OpenAI. Check your internet connection.");
  }
}

/** The text deltas of an OpenAI-style server-sent event stream. */
export async function* streamedText(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      // stream: true keeps a character split across two chunks whole.
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return;
        const event = JSON.parse(data);
        if (event.error) throw new Error(event.error.message ?? "The service reported an error.");
        const delta = event.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      }
    }
  } finally {
    // Stopping early (the reader moved on) closes the connection, which also
    // stops the service generating, and billing, the rest of the answer.
    reader.cancel().catch(() => {});
  }
}

async function describeFailure(res: Response, what: string, key: string): Promise<string> {
  if (res.status === 401) {
    // OpenAI's own message repeats the key, masked: say which key instead.
    return `OpenAI refused the API key${keyHint(key)}. Check that it is listed at platform.openai.com/api-keys and hasn't been revoked.`;
  }
  const body = await res.text().catch(() => "");
  // OpenAI explains in {"error": {"message": …}}; show that, not the raw JSON.
  let detail = body;
  try {
    detail = JSON.parse(body)?.error?.message ?? body;
  } catch { /* not JSON: show it as it came */ }
  detail = String(detail).slice(0, 200);
  const reason = {
    403: `This key isn't allowed to use ${what}.`,
    404: `OpenAI has no model named "${what}".`,
    429: "OpenAI is rate limiting this key, or its credit has run out.",
  }[res.status] ?? `OpenAI answered with an error (${res.status}).`;
  return detail ? `${reason} ${detail}` : reason;
}
