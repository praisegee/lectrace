import type { Wllama } from "@wllama/wllama";
import type { Backend } from "./types";

// wllama runs llama.cpp in WebAssembly. Its JS is a lazy chunk of the viewer; the
// wasm engine comes from a CDN so it isn't shipped inside the Python package.
const WASM_URL = "https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/wasm/wllama.wasm";
// A small code model, quantised to Q4_0: the fastest 4-bit format on a CPU. Pinned
// to a commit, so a later push to the repo can't change what readers download.
const MODEL_FILE = "qwen2.5-coder-0.5b-instruct-q4_0.gguf";
const MODEL_URL = "https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF/resolve/"
  + "ebb2015119c907b064c512bf053e945850b5875f/" + MODEL_FILE;
const CONTEXT_TOKENS = 2048;

/** The model on the CPU, in WebAssembly: it works in every browser that runs the viewer. */
export function wllamaBackend(): Backend {
  let llm: Wllama | null = null;
  // Bumped by unload(), so a load it interrupted throws its model away when it lands.
  let loads = 0;
  // Settles when the running answer has wound down: wllama cancels an aborted
  // answer asynchronously, and exiting before then leaves it cancelling nothing.
  let answering = Promise.resolve();

  return {
    id: "cpu",
    model: MODEL_FILE,
    where: "on your device (CPU)",
    budget: "small",
    downloadSize: "about 430 MB",

    async load(onProgress) {
      if (llm) return;
      const run = ++loads;
      const progress = (loaded: number, total: number) => {
        if (!total) return;
        onProgress(loaded / total, loaded < total
          ? `Downloaded ${toMB(loaded)} of ${toMB(total)} MB`
          : "Preparing the model…");
      };
      const started = await start(progress);
      if (run !== loads) {
        await started.exit().catch(() => {});
        throw new Error("The model was unloaded while it loaded.");
      }
      llm = started;
    },

    async *generate(messages, { signal, maxTokens, temperature }) {
      if (!llm) throw new Error("The model isn't loaded.");
      let finished = () => {};
      answering = new Promise((resolve) => { finished = resolve; });
      try {
        const stream = await llm.createChatCompletion({
          messages, stream: true, abortSignal: signal,
          // A small model drifts and repeats itself in long answers, so penalise repeats.
          temperature, max_tokens: maxTokens, penalty_repeat: 1.15,
        });
        for await (const chunk of stream) yield chunk.choices[0]?.delta.content ?? "";
      } finally {
        finished();
      }
    },

    async unload() {
      loads++;
      await answering;
      const old = llm;
      llm = null;
      await old?.exit();
    },
  };
}

async function start(progress: (loaded: number, total: number) => void): Promise<Wllama> {
  const { Wllama } = await import("@wllama/wllama");
  const llm = new Wllama({ default: WASM_URL }, { suppressNativeLog: true, allowOffline: true });
  try {
    await llm.loadModelFromUrl(MODEL_URL, {
      n_ctx: CONTEXT_TOKENS,
      // Keep every layer on the CPU: WebLLM is what runs the model on a GPU.
      n_gpu_layers: 0,
      progressCallback: ({ loaded, total }) => progress(loaded, total),
    });
    return llm;
  } catch (e) {
    await llm.exit().catch(() => {});
    throw e;
  }
}

function toMB(bytes: number): number {
  return Math.round(bytes / 1e6);
}
