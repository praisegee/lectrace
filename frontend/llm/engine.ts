import type { Backend, Progress } from "./types";

// One model is loaded on the device at a time: two would hold close to a gigabyte
// between them. A cloud backend holds nothing here, so it never displaces one:
// switching to the cloud is immediate, and switching back needs no reload.
let active: { backend: Backend; ready: Promise<void> } | null = null;
// Progress goes to whoever asked last, so a step opened mid-download still shows it.
let listener: Progress = () => {};

/** Load `backend`, unloading the other on-device backend if one was loaded, and wait until it's ready. */
export async function acquire(backend: Backend, onProgress: Progress): Promise<Backend> {
  if (backend.id === "cloud") {
    await backend.load(onProgress);
    return backend;
  }
  listener = onProgress;
  let entry = active;
  if (entry?.backend !== backend) {
    const previous = active?.backend;
    const loading = {
      backend,
      ready: (async () => {
        await previous?.unload().catch(() => {});
        await backend.load((fraction, text) => listener(fraction, text));
      })(),
    };
    active = entry = loading;
    // A failed load leaves nothing behind, so the next request starts afresh.
    loading.ready.catch(() => { if (active === loading) void release(); });
  }
  await entry.ready;
  return backend;
}

/** Unload the on-device backend so the next request builds a fresh one (from the cached model file). */
export async function release(): Promise<void> {
  const old = active;
  active = null;
  await old?.backend.unload().catch(() => {});
}
