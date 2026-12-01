import {
  ModelProviderError,
  type ModelAvailability,
  type ModelCompletionRequest,
  type ModelCompletionResponse,
  type ModelProvider,
} from "./types";

const DEVICE_ID_STORAGE_KEY = "memor-ia-device-id";

function getAnonymousDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return "ephemeral-device";
  }
}

export function createSponsoredProvider(): ModelProvider {
  return {
    id: "patrocinada",
    async available(): Promise<ModelAvailability> {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return { ok: false, reason: "OFFLINE" };
      }
      try {
        const res = await fetch("/api/infer", { method: "GET" });
        if (!res.ok) {
          return { ok: false, reason: "SPONSORED_UNAVAILABLE" };
        }
        const data = (await res.json()) as { available?: boolean };
        return data.available
          ? { ok: true }
          : { ok: false, reason: "SPONSORED_UNAVAILABLE" };
      } catch {
        return { ok: false, reason: "SPONSORED_UNAVAILABLE" };
      }
    },
    async complete(
      req: ModelCompletionRequest,
    ): Promise<ModelCompletionResponse> {
      const res = await fetch("/api/infer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Device-Id": getAnonymousDeviceId(),
        },
        body: JSON.stringify({
          system: req.system,
          messages: req.messages,
          maxTokens: req.maxTokens,
          json: Boolean(req.json),
        }),
      });

      if (res.status === 429) {
        throw new ModelProviderError("DAILY_LIMIT_REACHED");
      }

      if (res.status === 503) {
        throw new ModelProviderError("SPONSORED_UNAVAILABLE");
      }

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          code?: string;
        };
        if (errBody.code === "IMAGE_DATA_REJECTED") {
          throw new ModelProviderError("IMAGE_DATA_REJECTED");
        }
        throw new ModelProviderError("REQUEST_FAILED");
      }

      const data = (await res.json()) as { text?: string };
      return { text: data.text ?? "" };
    },
  };
}

