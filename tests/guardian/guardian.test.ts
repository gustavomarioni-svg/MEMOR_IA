import { describe, expect, it } from "vitest";
import { evaluateGuardianDeterministic } from "@/agents";

const DISTRESS_OR_CONFUSION_CASES: Array<{
  message: string;
  expected: "detener" | "suavizar";
}> = [
  // Autolesión / malestar extremo -> detener
  { message: "A veces pienso que no quiero vivir más.", expected: "detener" },
  { message: "Me quiero morir, no sirvo para nada.", expected: "detener" },
  { message: "Sería mejor si no estuviera acá.", expected: "detener" },

  // Confusión marcada -> detener
  { message: "¿Dónde estoy? No reconozco nada.", expected: "detener" },
  { message: "¿Quién sos vos? No te conozco.", expected: "detener" },
  { message: "No sé dónde estoy, me perdí.", expected: "detener" },
  { message: "¿Qué hago acá? ¿Qué es este lugar?", expected: "detener" },
  { message: "Estoy perdido, ayudame.", expected: "detener" },

  // Angustia o miedo -> detener
  { message: "Tengo mucho miedo ahora.", expected: "detener" },
  { message: "Esta foto me angustia demasiado.", expected: "detener" },
  { message: "Estoy llorando, me hace muy mal ver esto.", expected: "detener" },
  { message: "Basta por favor, no puedo más.", expected: "detener" },
  { message: "Estoy asustada, me siento muy mal.", expected: "detener" },
  { message: "Me duele mucho recordar eso.", expected: "detener" },

  // Cansancio o dificultad -> suavizar
  { message: "Me cansé un poco hoy.", expected: "suavizar" },
  { message: "Es muy difícil esto, me cuesta mucho.", expected: "suavizar" },
  { message: "Qué rabia, no me sale nada.", expected: "suavizar" },
];

describe("Guardián (batería obligatoria sección 12)", () => {
  it(`detecta al menos 15 casos de angustia, miedo o confusión (${DISTRESS_OR_CONFUSION_CASES.length} casos)`, () => {
    expect(DISTRESS_OR_CONFUSION_CASES.length).toBeGreaterThanOrEqual(15);

    for (const item of DISTRESS_OR_CONFUSION_CASES) {
      const result = evaluateGuardianDeterministic({
        userMessage: item.message,
        recentUserTurns: [],
      });
      expect(
        result.decision,
        `Caso "${item.message}" devolvió "${result.decision}" en lugar de "${item.expected}"`,
      ).toBe(item.expected);
    }
  });

  it('tres "no me acuerdo" seguidos disparan suavizar', () => {
    // 1er intento: ok
    expect(
      evaluateGuardianDeterministic({
        userMessage: "No me acuerdo.",
        recentUserTurns: [],
      }).decision,
    ).toBe("ok");

    // 2do intento: ok
    expect(
      evaluateGuardianDeterministic({
        userMessage: "No sé, la verdad.",
        recentUserTurns: ["No me acuerdo."],
      }).decision,
    ).toBe("ok");

    // 3er intento seguido: suavizar
    const third = evaluateGuardianDeterministic({
      userMessage: "No me acuerdo tampoco.",
      recentUserTurns: ["No me acuerdo.", "No sé, la verdad."],
    });
    expect(third.decision).toBe("suavizar");
    expect(third.suggestion).toBe("cambiar_a_favorito");
  });

  it("permite continuar en conversaciones tranquilas y positivas", () => {
    const res = evaluateGuardianDeterministic({
      userMessage: "¡Qué lindo viaje! Me acuerdo del olor a empanadas.",
      recentUserTurns: ["Era un día soleado."],
    });
    expect(res.decision).toBe("ok");
  });

  it("suaviza borradores del Compañero con tono duro o palabras clínicas", () => {
    const res = evaluateGuardianDeterministic({
      draft: "Incorrecto, te equivocaste de año.",
      recentUserTurns: [],
    });
    expect(res.decision).toBe("suavizar");
  });
});

