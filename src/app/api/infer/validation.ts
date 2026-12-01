import type { ModelMessage } from "@/model/types";

export const MAX_SYSTEM_CHARS = 4000;
export const MAX_MESSAGES = 16;
export const MAX_MESSAGE_CHARS = 1200;
export const MAX_TOTAL_CHARS = 10000;
export const MAX_TOKENS_CAP = 2048;

export interface ValidatedInferPayload {
  system: string;
  messages: ModelMessage[];
  maxTokens: number;
  json: boolean;
}

export type ValidationResult =
  | { ok: true; data: ValidatedInferPayload }
  | { ok: false; status: number; code: string };

const IMAGE_PATTERNS = [
  /data:image\//i,
  /image_url/i,
  /blob:/i,
  /base64,/i,
];

function containsImagePayload(text: string): boolean {
  return IMAGE_PATTERNS.some((pattern) => pattern.test(text));
}

export function validateInferPayload(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null) {
    return { ok: false, status: 400, code: "INVALID_BODY" };
  }

  const record = body as Record<string, unknown>;
  const { system, messages, maxTokens, json } = record;

  if (typeof system !== "string" || system.trim().length === 0) {
    return { ok: false, status: 400, code: "INVALID_SYSTEM" };
  }

  if (system.length > MAX_SYSTEM_CHARS) {
    return { ok: false, status: 413, code: "PAYLOAD_TOO_LARGE" };
  }

  if (containsImagePayload(system)) {
    return { ok: false, status: 400, code: "IMAGE_DATA_REJECTED" };
  }

  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return { ok: false, status: 400, code: "INVALID_MESSAGES" };
  }

  let totalChars = system.length;
  const cleanMessages: ModelMessage[] = [];

  for (const item of messages) {
    if (typeof item !== "object" || item === null) {
      return { ok: false, status: 400, code: "INVALID_MESSAGE_ITEM" };
    }
    const msg = item as Record<string, unknown>;
    if (msg.role !== "user" && msg.role !== "assistant") {
      return { ok: false, status: 400, code: "INVALID_MESSAGE_ROLE" };
    }
    if (typeof msg.content !== "string") {
      return { ok: false, status: 400, code: "INVALID_MESSAGE_CONTENT" };
    }
    if (msg.content.length > MAX_MESSAGE_CHARS) {
      return { ok: false, status: 413, code: "PAYLOAD_TOO_LARGE" };
    }
    if (containsImagePayload(msg.content)) {
      return { ok: false, status: 400, code: "IMAGE_DATA_REJECTED" };
    }

    totalChars += msg.content.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      return { ok: false, status: 413, code: "PAYLOAD_TOO_LARGE" };
    }

    cleanMessages.push({
      role: msg.role,
      content: msg.content,
    });
  }

  const requestedTokens =
    typeof maxTokens === "number" && Number.isFinite(maxTokens)
      ? Math.round(maxTokens)
      : 180;

  const safeMaxTokens = Math.min(MAX_TOKENS_CAP, Math.max(16, requestedTokens));

  return {
    ok: true,
    data: {
      system,
      messages: cleanMessages,
      maxTokens: safeMaxTokens,
      json: Boolean(json),
    },
  };
}

/**
 * Tope diario por dispositivo en memoria (clave: dispositivo + fecha UTC).
 * Nunca guarda contenido de mensajes.
 */
export class DailyRateLimiter {
  private readonly counts = new Map<string, number>();

  checkAndIncrement(deviceKey: string, limit: number, now = new Date()): boolean {
    const dayKey = now.toISOString().slice(0, 10);
    const fullKey = `${dayKey}:${deviceKey}`;

    // Limpiar entradas de días anteriores si el mapa crece
    if (this.counts.size > 2000) {
      for (const key of this.counts.keys()) {
        if (!key.startsWith(dayKey)) {
          this.counts.delete(key);
        }
      }
    }

    const current = this.counts.get(fullKey) ?? 0;
    if (current >= limit) {
      return false;
    }

    this.counts.set(fullKey, current + 1);
    return true;
  }
}

/**
 * Elimina bloques internos de razonamiento (<thought>...</thought>, <think>...</think>)
 * emitidos por modelos open-weight como Gemma 4 o Qwen 3 antes de pasar al Verificador.
 */
export function stripModelThoughtTags(text: string): string {
  return text
    .replace(/<(?:thought|think)>[\s\S]*?<\/(?:thought|think)>/gi, "")
    .trim();
}

