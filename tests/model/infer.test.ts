import { describe, expect, it } from "vitest";
import {
  DailyRateLimiter,
  MAX_TOKENS_CAP,
  stripModelThoughtTags,
  validateInferPayload,
} from "@/app/api/infer/validation";
import { createModelProvider } from "@/model";

describe("Capa de modelos y /api/infer", () => {
  it("valida solicitudes de texto válidas y acota maxTokens", () => {
    const result = validateInferPayload({
      system: "Sos un acompañante cálido.",
      messages: [{ role: "user", content: "Esta foto fue en Mendoza." }],
      maxTokens: 9999,
      json: false,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.maxTokens).toBe(MAX_TOKENS_CAP);
      expect(result.data.messages).toHaveLength(1);
    }
  });

  it("rechaza cualquier intento de enviar datos de imagen a /api/infer", () => {
    const withDataUrl = validateInferPayload({
      system: "Sos un acompañante.",
      messages: [
        {
          role: "user",
          content: "Mirá data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        },
      ],
      maxTokens: 120,
    });
    expect(withDataUrl).toEqual({
      ok: false,
      status: 400,
      code: "IMAGE_DATA_REJECTED",
    });

    const withBlob = validateInferPayload({
      system: "blob:https://memoria.aichemist.solutions/123",
      messages: [{ role: "user", content: "Hola" }],
      maxTokens: 120,
    });
    expect(withBlob).toEqual({
      ok: false,
      status: 400,
      code: "IMAGE_DATA_REJECTED",
    });
  });

  it("rechaza cargas de texto excesivas", () => {
    const huge = validateInferPayload({
      system: "a".repeat(5000),
      messages: [{ role: "user", content: "hola" }],
      maxTokens: 100,
    });
    expect(huge).toEqual({
      ok: false,
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
    });
  });

  it("aplica el tope diario por dispositivo y lo reinicia al día siguiente", () => {
    const limiter = new DailyRateLimiter();
    const day1 = new Date("2026-11-21T10:00:00Z");
    const day2 = new Date("2026-11-22T10:00:00Z");

    expect(limiter.checkAndIncrement("dev-1", 2, day1)).toBe(true);
    expect(limiter.checkAndIncrement("dev-1", 2, day1)).toBe(true);
    expect(limiter.checkAndIncrement("dev-1", 2, day1)).toBe(false);
    // Otro dispositivo sigue habilitado
    expect(limiter.checkAndIncrement("dev-2", 2, day1)).toBe(true);
    // Día siguiente reinicia el tope
    expect(limiter.checkAndIncrement("dev-1", 2, day2)).toBe(true);
  });

  it("crea el proveedor correcto según el modo elegido", () => {
    expect(createModelProvider({ aiMode: "local" }).id).toBe("local");
    expect(createModelProvider({ aiMode: "patrocinada" }).id).toBe("patrocinada");
    expect(createModelProvider({ aiMode: "propia" }).id).toBe("propia");
  });

  it("elimina bloques <thought> y <think> sin alterar respuestas limpias", () => {
    const withThought =
      "<thought>Analizo la hoja de hechos...</thought>\n¡Qué lindo momento! ¿Estabas con Luci?";
    expect(stripModelThoughtTags(withThought)).toBe(
      "¡Qué lindo momento! ¿Estabas con Luci?",
    );

    const withThink =
      "<think>Planificando respuesta breve</think>¿Te acordás de ese viaje?";
    expect(stripModelThoughtTags(withThink)).toBe(
      "¿Te acordás de ese viaje?",
    );

    const clean = "Contame qué sentís al mirar esta foto.";
    expect(stripModelThoughtTags(clean)).toBe(clean);
  });
});

