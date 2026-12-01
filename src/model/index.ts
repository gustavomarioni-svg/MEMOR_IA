import type { Settings } from "@/store";
import { createCustomProvider } from "./custom";
import {
  createLocalProvider,
  getConfiguredLocalModelId,
  isLocalModelLoaded,
  preloadLocalModel,
} from "./local";
import { createSponsoredProvider } from "./sponsored";
import type { LocalModelProgress, ModelProvider } from "./types";

export {
  createCustomProvider,
  createLocalProvider,
  createSponsoredProvider,
  getConfiguredLocalModelId,
  isLocalModelLoaded,
  preloadLocalModel,
};
export { detectWebGpu, type WebGpuSupport } from "./webgpu";
export * from "./types";

export function createModelProvider(
  settings: Pick<Settings, "aiMode" | "customEndpoint">,
  onLocalProgress?: (progress: LocalModelProgress) => void,
): ModelProvider {
  switch (settings.aiMode) {
    case "local":
      return createLocalProvider(onLocalProgress);
    case "propia":
      return createCustomProvider(settings.customEndpoint);
    case "patrocinada":
    default:
      return createSponsoredProvider();
  }
}

