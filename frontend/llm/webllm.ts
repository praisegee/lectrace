import type { ModelRecord, WebWorkerMLCEngine } from "@mlc-ai/web-llm";
import type { Backend } from "./types";

// The same model as on the CPU (Qwen2.5-Coder-0.5B), so answers and prompt tuning
// carry over, compiled for WebGPU by MLC.
//
// WebLLM's own model list fetches the compiled library from the moving `main`
// branch of a GitHub repo, and that library is code that runs in the page. So
// every file here is pinned to a commit, and the code and text files are also
// checked against a hash. The weights can't be hashed this way, but they are data.
const LIBS = "https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/b8abdcc3cf23f1ad9ad72c865377d246961ffdc4/web-llm-models/v0_2_87/base/";
const TOKENIZER = { "tokenizer.json": "sha256-wDghF+oynN8JcEETL21zWSS2l5JNb2/DlFcT6WzodTk=" };

const MODELS: Record<"f16" | "f32", ModelRecord> = {
  // 16-bit floats: smaller and faster, on GPUs that support shader-f16.
  f16: {
    model_id: "Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC",
    model: "https://huggingface.co/mlc-ai/Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC/resolve/b0c035a7873e2f0db0eef83c910c92b34b44af80/",
    model_lib: LIBS + "Qwen2-0.5B-Instruct-q4f16_1_cs1k-webgpu.wasm",
    vram_required_MB: 944.62,
    low_resource_required: true,
    required_features: ["shader-f16"],
    overrides: { context_window_size: 4096 },
    integrity: {
      config: "sha256-4axPjjI/t0VWKc8xqjAh529DmWV6GK6JNiM781smV6E=",
      model_lib: "sha256-KiA6qSgARP1LbSecLIvz7xHp5FBDW5c+9JTl1GHk8t0=",
      tokenizer: TOKENIZER,
    },
  },
  f32: {
    model_id: "Qwen2.5-Coder-0.5B-Instruct-q4f32_1-MLC",
    model: "https://huggingface.co/mlc-ai/Qwen2.5-Coder-0.5B-Instruct-q4f32_1-MLC/resolve/2035ca7410922b3e36b92d6156be2e2bf1f95e62/",
    model_lib: LIBS + "Qwen2-0.5B-Instruct-q4f32_1_cs1k-webgpu.wasm",
    vram_required_MB: 1060.2,
    low_resource_required: true,
    overrides: { context_window_size: 4096 },
    integrity: {
      config: "sha256-Zx2SXj1kYmkUeWB3DASkBgZRxdp2CdX1BziFG6IqbUw=",
      model_lib: "sha256-a6i4+Fvi6G98oWRU0Zm/yD5nLsAQ9PbiZSQMIlBfWCk=",
      tokenizer: TOKENIZER,
    },
  },
};

const DOWNLOAD_MB = 290;
const RETRIES = 5;

/** The model on the GPU, through WebLLM in a Web Worker. */
export function webllmBackend(f16: boolean): Backend {
  const record = f16 ? MODELS.f16 : MODELS.f32;
  let engine: WebWorkerMLCEngine | null = null;
  let worker: Worker | null = null;
  // Bumped by unload(), so a load it interrupted throws its model away when it lands.
  let loads = 0;
  // Settles when the running answer has stopped, so unload() doesn't pull the
  // engine out from under it.
  let answering = Promise.resolve();
  // Rejects if the worker dies. WebLLM doesn't notice that, and would wait forever.
  let crashed: Promise<never> = new Promise(() => {});

  return {
    id: "gpu",
    model: record.model_id,
    where: "on your device (GPU)",
    budget: "small",
    downloadSize: `about ${DOWNLOAD_MB} MB`,

    async load(onProgress) {
      if (engine) return;
      const run = ++loads;
      const { CreateWebWorkerMLCEngine } = await import("@mlc-ai/web-llm");
      // WebLLM gives up on the whole load when one shard's download drops, where
      // wllama retries. Shards that finished stay cached, so trying again resumes.
      for (let attempt = 1; ; attempt++) {
        const thread = new Worker(new URL("./webllm.worker.ts", import.meta.url), { type: "module" });
        try {
          const died = workerCrash(thread);
          const started = await Promise.race([died, CreateWebWorkerMLCEngine(thread, record.model_id, {
            appConfig: { model_list: [record] },
            initProgressCallback: ({ progress, text }) => onProgress(progress, describe(progress, text)),
          })]);
          crashed = died;
          if (run !== loads) throw new Error("The model was unloaded while it loaded.");
          engine = started;
          worker = thread;
          return;
        } catch (e) {
          // Ending the worker releases everything it held on the GPU.
          thread.terminate();
          if (attempt > RETRIES || run !== loads || !isNetworkError(e)) throw e;
          onProgress(0, "The download was interrupted. Resuming…");
          await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
        }
      }
    },

    async *generate(messages, { signal, maxTokens, temperature }) {
      if (!engine) throw new Error("The model isn't loaded.");
      const llm = engine;
      let finished = () => {};
      answering = new Promise((resolve) => { finished = resolve; });
      let complete = false;
      const stop = () => llm.interruptGenerate();
      signal.addEventListener("abort", stop, { once: true });
      try {
        const stream = await Promise.race([crashed, llm.chat.completions.create({
          messages, stream: true, max_tokens: maxTokens, temperature,
          // A small model drifts and repeats itself in long answers, so penalise repeats.
          repetition_penalty: 1.15,
        })]);
        const chunks = stream[Symbol.asyncIterator]();
        for (;;) {
          const { value, done } = await Promise.race([crashed, chunks.next()]);
          if (done) break;
          yield value.choices[0]?.delta.content ?? "";
        }
        complete = true;
      } finally {
        signal.removeEventListener("abort", stop);
        // The reader stopped listening early: stop the GPU working on an answer nobody reads.
        if (!complete && !signal.aborted) llm.interruptGenerate();
        finished();
      }
    },

    async unload() {
      loads++;
      await answering;
      const old = { engine, worker };
      engine = null;
      worker = null;
      await old.engine?.unload().catch(() => {});
      old.worker?.terminate();
    },
  };
}

function workerCrash(worker: Worker): Promise<never> {
  const crash = new Promise<never>((_, reject) => {
    worker.addEventListener("error", (e) => reject(new Error(e.message || "The model stopped unexpectedly.")));
  });
  // It is only listened to during a load or an answer, so a crash between them isn't unhandled.
  crash.catch(() => {});
  return crash;
}

/** True when a load failed for lack of network, which falling back to the CPU won't fix. */
export function isNetworkError(e: unknown): boolean {
  // Errors cross from the worker as plain messages, so their class is lost.
  const message = e instanceof Error ? e.message : String(e);
  return /failed to fetch|networkerror|network error|load failed|err_network|err_internet/i.test(message);
}

// WebLLM's progress text is long ("Fetching param cache[3/12]: 120MB fetched. 40%
// completed, 12 secs elapsed. It can take a while…"); keep the part that matters.
// It reports only as each ~30 MB shard lands, so the first figure comes a while
// after the download starts.
function describe(progress: number, text: string): string {
  const fetched = /(\d+)\s*MB fetched/i.exec(text);
  if (fetched) return `Downloaded ${fetched[1]} of about ${DOWNLOAD_MB} MB`;
  if (/start to fetch/i.test(text)) return `Downloading the model (about ${DOWNLOAD_MB} MB)…`;
  return progress >= 1 || /loading model|shader|gpu/i.test(text) ? "Preparing the model…" : "Starting…";
}
