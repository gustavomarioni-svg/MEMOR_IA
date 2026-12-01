export interface WebGpuSupport {
  supported: boolean;
  reason?: string;
}

interface GpuLike {
  requestAdapter?: () => Promise<unknown>;
}

export async function detectWebGpu(): Promise<WebGpuSupport> {
  if (typeof navigator === "undefined") {
    return { supported: false, reason: "SSR" };
  }

  const gpu = (navigator as unknown as { gpu?: GpuLike }).gpu;
  if (!gpu || typeof gpu.requestAdapter !== "function") {
    return { supported: false, reason: "NO_WEBGPU_API" };
  }

  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) {
      return { supported: false, reason: "NO_GPU_ADAPTER" };
    }
    return { supported: true };
  } catch {
    return { supported: false, reason: "GPU_ADAPTER_ERROR" };
  }
}
