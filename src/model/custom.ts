import { stripModelThoughtTags } from "@/app/api/infer/validation";
import type { CustomEndpointConfig } from "@/store";
import {
  ModelProviderError,
  type ModelAvailability,
  type ModelCompletionRequest,
  type ModelCompletionResponse,
  type ModelProvider,
} from "./types";

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

export function createCustomProvider(
  config?: CustomEndpointConfig,
): ModelProvider {
  return {
    id: "propia",
    async available(): Promise<ModelAvailability> {
      if (!config?.baseUrl?.trim() || !config?.apiKey?.trim() || !config?.model?.trim()) {
        return { ok: false, reason: "CUSTOM_NOT_CONFIGURED" };
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return { ok: false, reason: "OFFLINE" };
      }
      return { ok: true };
    },
    async complete(
      req: ModelCompletionRequest,
    ): Promise<ModelCompletionResponse> {
      if (!config?.baseUrl?.trim() || !config?.apiKey?.trim() || !config?.model?.trim()) {
        throw new ModelProviderError("CUSTOM_NOT_CONFIGURED");
      }

      const endpoint = `${normalizeBaseUrl(config.baseUrl)}/chat/completions`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: config.model.trim(),
          messages: [
            { role: "system", content: req.system },
            ...req.messages.map((m) => ({ role: m.role, content: m.content })),
          ],
          max_tokens: req.maxTokens,
          temperature: 0.4,
          ...(req.json ? { response_format: { type: "json_object" } } : {}),
        }),
      });

      if (!res.ok) {
        throw new ModelProviderError("REQUEST_FAILED");
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const text = stripModelThoughtTags(
        data.choices?.[0]?.message?.content ?? "",
      );
      return { text };
    },
  };
}

