import { NextResponse } from "next/server";
import {
  DailyRateLimiter,
  stripModelThoughtTags,
  validateInferPayload,
} from "./validation";

const rateLimiter = new DailyRateLimiter();

function getSponsoredConfig() {
  const baseUrl = process.env.SPONSORED_BASE_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.SPONSORED_API_KEY?.trim();
  const model = process.env.SPONSORED_MODEL?.trim();
  const rawLimit = Number.parseInt(
    process.env.SPONSORED_DAILY_LIMIT ?? "30",
    10,
  );
  const dailyLimit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 30;

  return {
    configured: Boolean(baseUrl && apiKey && model),
    baseUrl: baseUrl ?? "",
    apiKey: apiKey ?? "",
    model: model ?? "",
    dailyLimit,
  };
}

export async function GET() {
  const config = getSponsoredConfig();
  return NextResponse.json(
    { available: config.configured },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Nube patrocinada: recibe SOLO texto (consigna, hoja de hechos, turnos).
 * Nunca recibe fotos. No guarda ni registra contenido.
 */
export async function POST(request: Request) {
  const config = getSponsoredConfig();
  if (!config.configured) {
    return NextResponse.json(
      { code: "SPONSORED_UNAVAILABLE" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const validation = validateInferPayload(rawBody);
  if (!validation.ok) {
    return NextResponse.json(
      { code: validation.code },
      { status: validation.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const deviceId =
    request.headers.get("x-device-id")?.slice(0, 64) ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "anonymous";

  const allowed = rateLimiter.checkAndIncrement(deviceId, config.dailyLimit);
  if (!allowed) {
    return NextResponse.json(
      { code: "DAILY_LIMIT_REACHED" },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const isGoogleEndpoint = config.baseUrl.includes(
      "generativelanguage.googleapis.com",
    );
    const isGeminiThinkingModel =
      isGoogleEndpoint && /^gemini/i.test(config.model);
    const upstreamMaxTokens = isGoogleEndpoint
      ? Math.max(validation.data.maxTokens, 1024)
      : validation.data.maxTokens;

    const upstream = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: validation.data.system },
          ...validation.data.messages,
        ],
        max_tokens: upstreamMaxTokens,
        temperature: 0.4,
        ...(isGeminiThinkingModel ? { reasoning_effort: "low" } : {}),
        ...(validation.data.json
          ? { response_format: { type: "json_object" } }
          : {}),
      }),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { code: "UPSTREAM_ERROR" },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const text = stripModelThoughtTags(
      data.choices?.[0]?.message?.content ?? "",
    );

    return NextResponse.json(
      { text },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { code: "UPSTREAM_ERROR" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

