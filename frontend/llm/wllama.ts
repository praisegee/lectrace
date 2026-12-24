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
const MODEL_BYTES = 428_730_240;
const CONTEXT_TOKENS = 2048;
const MB = 1024 * 1024;
// How long unload() waits for a cancelled answer to wind down. A crashed engine never does.
const WIND_DOWN_MS = 3000;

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
        const chunks = stream[Symbol.asyncIterator]();
        try {
          for (;;) {
            const { value, done } = await chunks.next();
            if (done) return;
            yield value.choices[0]?.delta.content ?? "";
          }
        } finally {
          // After a cancel, wllama still has to stop the engine and then reports the
          // cancel as an error. Read on until it has, without holding up the reader.
          const drained = drain(chunks);
          const settle = finished;
          finished = () => {};
          void drained.then(settle);
        }
      } finally {
        finished();
      }
    },

    async unload() {
      loads++;
      const old = llm;
      llm = null;
      await Promise.race([answering, new Promise((resolve) => setTimeout(resolve, WIND_DOWN_MS))]);
      await old?.exit();
    },
  };
}

async function start(progress: (loaded: number, total: number) => void): Promise<Wllama> {
  const { Wllama, DOWNLOAD_CONFIG } = await import("@wllama/wllama");
  // When the connection drops, wllama keeps only the finished parts at the start of
  // the file. Its 32 MB parts, noted every 256 MB, lose most of the work on a poor
  // connection; these lose at most a few seconds of it, even if the tab closes.
  DOWNLOAD_CONFIG.partSize = 4 * MB;
  DOWNLOAD_CONFIG.savePrefixEvery = 4 * MB;
  const llm = new Wllama({ default: WASM_URL }, { suppressNativeLog: true, allowOffline: true });
  try {
    await checkSpace(llm);
    await download(llm, progress);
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

const DOWNLOAD_RETRIES = 5;

/**
 * Get the model into the browser's storage. wllama gives up after a few failures in
 * a row, so go on for as long as the tries get further, each from where the last stopped.
 */
async function download(llm: Wllama, progress: (loaded: number, total: number) => void): Promise<void> {
  let best = 0;
  for (let failures = 0; ;) {
    let reached = 0;
    try {
      await llm.modelManager.getModelOrDownload({ url: MODEL_URL }, {
        progressCallback: ({ loaded, total }) => {
          reached = Math.max(reached, loaded);
          progress(loaded, total);
        },
      });
      return;
    } catch (e) {
      const permanent = e instanceof DOMException && ["QuotaExceededError", "NoModificationAllowedError"].includes(e.name);
      failures = reached > best + 4 * MB ? 0 : failures + 1;
      best = Math.max(best, reached);
      if (permanent || !navigator.onLine || failures > DOWNLOAD_RETRIES) throw e;
      await new Promise((resolve) => setTimeout(resolve, 1000 * failures));
    }
  }
}

async function drain(chunks: AsyncIterator<unknown>): Promise<void> {
  try {
    while (!(await chunks.next()).done);
  } catch { /* the cancel, reported as an error */ }
}

/** Fail before the download, not most of the way through it, if the browser can't store the model. */
async function checkSpace(llm: Wllama): Promise<void> {
  const { quota, usage } = await navigator.storage?.estimate?.().catch(() => ({})) as StorageEstimate ?? {};
  if (quota === undefined || usage === undefined) return;
  const cache = llm.cacheManager;
  const stored = Math.max(0, await cache.getSize(await cache.getNameFromURL(MODEL_URL)).catch(() => 0));
  if (quota - usage < MODEL_BYTES - stored) {
    throw new DOMException("Not enough storage for the model.", "QuotaExceededError");
  }
}

function toMB(bytes: number): number {
  return Math.round(bytes / 1e6);
}
