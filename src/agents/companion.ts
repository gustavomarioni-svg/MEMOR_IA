import { COMPANION_SYSTEM_PROMPT } from "./prompts";
import type {
  Agent,
  AgentContext,
  CompanionInput,
  CompanionOutput,
} from "./types";

export const companionAgent: Agent<CompanionInput, CompanionOutput> = {
  name: "companero",
  async run(
    input: CompanionInput,
    ctx: AgentContext,
  ): Promise<CompanionOutput> {
    const factsLines =
      input.exercise.factSheet.facts
        .map((f) => `- ${f.field}: ${f.value}`)
        .join("\n") || "- (sin datos extra; hacé solo preguntas abiertas)";

    const systemParts = [
      COMPANION_SYSTEM_PROMPT,
      `Estilo del nivel ${input.exercise.level}: ${input.exercise.style}.`,
      `Hoja de hechos de esta foto (ÚNICA fuente de datos permitidos además de lo que diga la persona):\n${factsLines}`,
    ];

    if (input.softenTone) {
      systemParts.push(
        "La persona mostró un poco de cansancio o dificultad. Respondé con extra suavidad, sin insistir en datos exactos, validando sus ganas y ofreciendo pasar a otro recuerdo o descansar si prefiere.",
      );
    }

    if (input.retryReason) {
      systemParts.push(
        `ATENCIÓN: Tu borrador anterior fue rechazado por el Verificador por este motivo: ${input.retryReason}. Reescribí tu respuesta sin afirmar ningún dato fuera de la Hoja de Hechos.`,
      );
    }

    const recentHistory = input.history.slice(-6).map((turn) => ({
      role: turn.role === "persona" ? ("user" as const) : ("assistant" as const),
      content: turn.text,
    }));

    if (input.userMessage) {
      recentHistory.push({ role: "user", content: input.userMessage });
    }

    const response = await ctx.model.complete({
      system: systemParts.join("\n\n"),
      messages:
        recentHistory.length > 0
          ? recentHistory
          : [{ role: "user", content: "Empecemos el ejercicio." }],
      maxTokens: 140,
    });

    const draft = response.text.trim();

    ctx.log({
      at: ctx.now.toISOString(),
      agent: "companero",
      action: input.retryReason ? "reintento_borrador" : "borrador_generado",
      detail: `Longitud ${draft.length} caracteres.`,
    });

    return { draft };
  },
};

