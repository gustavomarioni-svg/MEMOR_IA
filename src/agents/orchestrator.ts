import { t } from "@/i18n";
import { companionAgent } from "./companion";
import { guardianAgent } from "./guardian";
import type {
  AgentContext,
  OrchestratorTurnInput,
  OrchestratorTurnOutput,
} from "./types";
import { verifierAgent } from "./verifier";

function pickSafeFallback(
  fallbacks: ReadonlyArray<string>,
  turnIndex: number,
): string {
  if (fallbacks.length === 0) {
    return "Contame qué te hace sentir este recuerdo.";
  }
  return fallbacks[turnIndex % fallbacks.length] ?? fallbacks[0]!;
}

/**
 * Orquestador de turno (reglas puras, sin LLM propio).
 * Flujo: Persona -> Guardián -> Compañero -> Verificador (1 reintento) -> Guardián -> pantalla.
 * Ante doble fallo del Verificador, muestra una consigna segura predefinida del pack.
 */
export async function runOrchestratorTurn(
  input: OrchestratorTurnInput,
  ctx: AgentContext,
): Promise<OrchestratorTurnOutput> {
  const recentUserTurns = input.history
    .filter((turn) => turn.role === "persona")
    .map((turn) => turn.text);

  // 1. Guardián evalúa el mensaje de la persona
  const preGuardian = await guardianAgent.run(
    {
      userMessage: input.userMessage,
      recentUserTurns,
    },
    ctx,
  );

  if (preGuardian.decision === "detener") {
    ctx.log({
      at: ctx.now.toISOString(),
      agent: "orquestador",
      action: "detenido_por_guardian",
      detail: preGuardian.reason ?? "Pausa preventiva.",
    });

    return {
      message: t("guardian.stopMessage"),
      guardianDecision: "detener",
      guardianSuggestion: preGuardian.suggestion,
      usedFallback: true,
      shouldCloseExercise: true,
      retries: 0,
    };
  }

  const softenTone = preGuardian.decision === "suavizar";
  const allUserTurns = [...recentUserTurns, input.userMessage];

  // 2. Compañero + Verificador (con máximo 1 reintento)
  let retries = 0;
  let retryReason: string | undefined;
  let acceptedDraft: string | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    let draft = "";
    try {
      const comp = await companionAgent.run(
        {
          exercise: input.exercise,
          userMessage: input.userMessage,
          history: input.history,
          retryReason,
          softenTone,
        },
        ctx,
      );
      draft = comp.draft;
    } catch {
      ctx.log({
        at: ctx.now.toISOString(),
        agent: "orquestador",
        action: "error_modelo",
        detail: "El proveedor de modelo falló; se usará consigna segura del pack.",
      });
      break;
    }

    const verification = await verifierAgent.run(
      {
        draft,
        factSheet: input.exercise.factSheet,
        userTurns: allUserTurns,
        useModelSecondCheck: Boolean(input.useModelSecondCheck),
      },
      ctx,
    );

    if (verification.status === "ok") {
      // 3. Guardián revisa el borrador final antes de mostrarlo
      const postGuardian = await guardianAgent.run(
        {
          draft,
          recentUserTurns: allUserTurns,
        },
        ctx,
      );

      if (postGuardian.decision === "ok") {
        acceptedDraft = draft;
        break;
      }

      retryReason =
        postGuardian.reason ?? "Usá un tono más cálido y sin palabras duras.";
      retries += 1;
      continue;
    }

    retryReason = verification.reason;
    retries += 1;
  }

  const usedFallback = acceptedDraft === null;
  const finalMessage =
    acceptedDraft ??
    pickSafeFallback(input.exercise.safeFallbacks, input.turnIndex);

  if (usedFallback) {
    ctx.log({
      at: ctx.now.toISOString(),
      agent: "orquestador",
      action: "fallback_seguro",
      detail: "Doble rechazo o error de modelo; se mostró texto seguro del pack.",
    });
  }

  const shouldCloseExercise = input.turnIndex + 1 >= input.exercise.maxTurns;

  return {
    message: finalMessage,
    guardianDecision: preGuardian.decision,
    guardianSuggestion: preGuardian.suggestion,
    usedFallback,
    shouldCloseExercise,
    retries,
  };
}

