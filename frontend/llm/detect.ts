// Which on-device engine suits this browser: WebLLM on the GPU when there is a
// real one, otherwise llama.cpp in WebAssembly on the CPU.

export interface LocalDevice {
  gpu: boolean;
  /** The GPU can compute in 16-bit floats, which the smaller, faster model build needs. */
  f16: boolean;
}

// Just the parts of WebGPU read here, so the viewer needn't depend on its type package.
interface Adapter {
  features: { has(name: string): boolean };
  info?: { isFallbackAdapter?: boolean };
  isFallbackAdapter?: boolean;
}
interface WebGPU {
  requestAdapter(options?: { powerPreference?: string }): Promise<Adapter | null>;
}

let detected: Promise<LocalDevice> | null = null;

export function detectLocal(): Promise<LocalDevice> {
  detected ??= probe().catch(() => ({ gpu: false, f16: false }));
  return detected;
}

async function probe(): Promise<LocalDevice> {
  const gpu = (navigator as { gpu?: WebGPU }).gpu;
  const adapter = await gpu?.requestAdapter({ powerPreference: "high-performance" });
  // A fallback adapter is the GPU emulated in software, which runs a model slower
  // than WebAssembly does, so it counts as no GPU. Older browsers put the flag on
  // the adapter itself rather than in its info.
  if (!adapter || adapter.info?.isFallbackAdapter || adapter.isFallbackAdapter) {
    return { gpu: false, f16: false };
  }
  return { gpu: true, f16: adapter.features.has("shader-f16") };
}
