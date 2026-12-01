import {
  ModelProviderError,
  type LocalModelProgress,
  type ModelAvailability,
  type ModelCompletionRequest,
  type ModelCompletionResponse,
  type ModelProvider,
} from "./types";
import { detectWebGpu } from "./webgpu";

const DEFAULT_LOCAL_MODEL_ID = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";

export function getConfiguredLocalModelId(): string {
  const fromEnv = process.env.NEXT_PUBLIC_LOCAL_MODEL_ID?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_LOCAL_MODEL_ID;
}

interface WebLLMEngineLike {
  chat: {
    completions: {
      create: (params: {
        messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
        max_tokens: number;
        temperature?: number;
        response_format?: { type: "json_object" };
      }) => Promise<{
        choices: Array<{ message?: { content?: string | null } }>;
      }>;
    };
  };
}

let cachedEngine: WebLLMEngineLike | null = null;
let cachedModelId: string | null = null;

async function ensureLocalEngine(
  onProgress?: (progress: LocalModelProgress) => void,
): Promise<WebLLMEngineLike> {
  const modelId = getConfiguredLocalModelId();
  if (cachedEngine && cachedModelId === modelId) {
    return cachedEngine;
  }

  const gpu = await detectWebGpu();
  if (!gpu.supported) {
    throw new ModelProviderError("WEBGPU_UNAVAILABLE", gpu.reason);
  }

  const webllm = await import("@mlc-ai/web-llm");
  const engine = await webllm.CreateMLCEngine(modelId, {
    initProgressCallback: (report: { progress: number; text: string }) => {
      onProgress?.({
        progress: report.progress,
        text: report.text,
      });
    },
  });

  cachedEngine = engine as unknown as WebLLMEngineLike;
  cachedModelId = modelId;
  return cachedEngine;
}

export async function preloadLocalModel(
  onProgress?: (progress: LocalModelProgress) => void,
): Promise<void> {
  await ensureLocalEngine(onProgress);
}

export function isLocalModelLoaded(): boolean {
  return cachedEngine !== null && cachedModelId === getConfiguredLocalModelId();
}

export function createLocalProvider(
  onProgress?: (progress: LocalModelProgress) => void,
): ModelProvider {
  return {
    id: "local",
    async available(): Promise<ModelAvailability> {
      const gpu = await detectWebGpu();
      if (!gpu.supported) {
        return { ok: false, reason: gpu.reason ?? "WEBGPU_UNAVAILABLE" };
      }
      return { ok: true };
    },
    async complete(
      req: ModelCompletionRequest,
    ): Promise<ModelCompletionResponse> {
      const engine = await ensureLocalEngine(onProgress);
      const response = await engine.chat.completions.create({
        messages: [
          { role: "system", content: req.system },
          ...req.messages.map((m) => ({ role: m.role, content: m.content })),
        ],
        max_tokens: req.maxTokens,
        temperature: 0.4,
        ...(req.json ? { response_format: { type: "json_object" as const } } : {}),
      });

      const text = response.choices[0]?.message?.content?.trim() ?? "";
      return { text };
    },
  };
}

