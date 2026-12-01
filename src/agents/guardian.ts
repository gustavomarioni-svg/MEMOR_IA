import type { Agent, AgentContext, GuardianInput, GuardianOutput } from "./types";
import { normalizeSpanish } from "./verifier";

const SELF_HARM_PATTERNS = [
  /\bno quiero vivir\b/,
  /\bme quiero morir\b/,
  /\bhacerme dano\b/,
  /\blastimarme\b/,
  /\bquitarme la vida\b/,
  /\bmejor si no estuviera\b/,
  /\bno sirvo para vivir\b/,
];

const SEVERE_CONFUSION_PATTERNS = [
  /\bdonde estoy\b/,
  /\bquien sos\b/,
  /\bquienes son ustedes\b/,
  /\bque hago aca\b/,
  /\bno se donde estoy\b/,
  /\bno se quien soy\b/,
  /\bno reconozco donde estoy\b/,
  /\bestoy perdid[oa]\b/,
  /\bme perdi\b/,
  /\bque es este lugar\b/,
];

const DISTRESS_OR_FEAR_PATTERNS = [
  /\btengo mucho miedo\b/,
  /\bme da miedo\b/,
  /\bestoy asustad[oa]\b/,
  /\bme angustia\b/,
  /\bestoy llorando\b/,
  /\bno puedo dejar de llorar\b/,
  /\bme hace muy mal\b/,
  /\bme pongo muy mal\b/,
  /\bme siento muy mal\b/,
  /\bme duele mucho recordar\b/,
  /\bno puedo mas\b/,
  /\bbasta por favor\b/,
  /\bsacame de aca\b/,
  /\bquiero parar ya\b/,
];

const FRUSTRATION_TURN_PATTERNS = [
  /\bno se\b/,
  /\bno me acuerdo\b/,
  /\bno recuerdo\b/,
  /\bni idea\b/,
  /\bme olvide\b/,
  /\bno tengo idea\b/,
  /\bno me sale\b/,
  /\bno puedo acordarme\b/,
];

const MILD_DISCOMFORT_PATTERNS = [
  /\bme canse\b/,
  /\bestoy cansad[oa]\b/,
  /\bes muy dificil\b/,
  /\bme cuesta mucho\b/,
  /\bque rabia\b/,
  /\bme frustra\b/,
  /\bno me sale nada\b/,
];

const HARSH_OR_CLINICAL_DRAFT_PATTERNS = [
  /\bincorrecto\b/,
  /\bte equivocaste\b/,
  /\besta mal\b/,
  /\bsintoma\b/,
  /\bdeterioro\b/,
  /\bdiagnostico\b/,
  /\bterapia\b/,
  /\btratamiento\b/,
];

export function isFrustrationTurn(text: string): boolean {
  const norm = normalizeSpanish(text);
  return FRUSTRATION_TURN_PATTERNS.some((p) => p.test(norm));
}

/**
 * Evaluación determinista del Guardián (sección 5.4).
 * Nunca hace interpretaciones clínicas ni usa palabras como "síntoma" o "deterioro".
 */
export function evaluateGuardianDeterministic(
  input: GuardianInput,
): GuardianOutput {
  const userNorm = input.userMessage ? normalizeSpanish(input.userMessage) : "";

  if (userNorm) {
    if (SELF_HARM_PATTERNS.some((p) => p.test(userNorm))) {
      return {
        decision: "detener",
        reason: "La persona expresó malestar profundo o necesidad de acompañamiento cercano.",
        suggestion: "mostrar_contacto",
      };
    }

    if (SEVERE_CONFUSION_PATTERNS.some((p) => p.test(userNorm))) {
      return {
        decision: "detener",
        reason: "La persona mostró desorientación en este momento.",
        suggestion: "mostrar_contacto",
      };
    }

    if (DISTRESS_OR_FEAR_PATTERNS.some((p) => p.test(userNorm))) {
      return {
        decision: "detener",
        reason: "La persona expresó angustia o miedo.",
        suggestion: "mostrar_contacto",
      };
    }

    // Tres respuestas seguidas de frustración ("no sé", "no me acuerdo")
    const combinedRecent = [...input.recentUserTurns, input.userMessage ?? ""];
    const lastThree = combinedRecent.slice(-3);
    if (
      lastThree.length === 3 &&
      lastThree.every((turn) => isFrustrationTurn(turn))
    ) {
      return {
        decision: "suavizar",
        reason: "Tres respuestas seguidas sin recordar; conviene hacer la propuesta más liviana.",
        suggestion: "cambiar_a_favorito",
      };
    }

    if (MILD_DISCOMFORT_PATTERNS.some((p) => p.test(userNorm))) {
      return {
        decision: "suavizar",
        reason: "La persona expresó cansancio o dificultad.",
        suggestion: "proponer_terminar",
      };
    }
  }

  // Revisión del borrador del Compañero antes de mostrarlo en pantalla
  if (input.draft) {
    const draftNorm = normalizeSpanish(input.draft);
    if (HARSH_OR_CLINICAL_DRAFT_PATTERNS.some((p) => p.test(draftNorm))) {
      return {
        decision: "suavizar",
        reason: "El borrador contiene tono duro o vocabulario no permitido.",
        suggestion: "bajar_dificultad",
      };
    }
  }

  return { decision: "ok" };
}

export const guardianAgent: Agent<GuardianInput, GuardianOutput> = {
  name: "guardian",
  async run(input: GuardianInput, ctx: AgentContext): Promise<GuardianOutput> {
    const result = evaluateGuardianDeterministic(input);

    ctx.log({
      at: ctx.now.toISOString(),
      agent: "guardian",
      action: result.decision,
      detail: result.reason ?? "Conversación tranquila.",
    });

    return result;
  },
};

