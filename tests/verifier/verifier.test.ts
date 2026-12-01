import { describe, expect, it } from "vitest";
import {
  runOrchestratorTurn,
  verifyDraftDeterministic,
  type AgentContext,
  type ExerciseInstance,
  type FactSheet,
} from "@/agents";
import type { ModelProvider } from "@/model/types";
import { RECUERDO_DEL_DIA_PACK } from "@/packs";

const BASE_FACT_SHEET: FactSheet = {
  memoryId: "mem-1",
  facts: [
    { field: "people", value: "Luci" },
    { field: "people", value: "mi hermano Jorge" },
    { field: "place", value: "Mendoza" },
    { field: "date", value: "alrededor de 2002" },
    { field: "note", value: "Viaje de verano por la cordillera." },
    { field: "tags", value: "viaje" },
  ],
};

// >= 40 casos inválidos: años, lugares, nombres, parentescos, números, detalles visuales y lenguaje clínico sin respaldo
const INVALID_DRAFTS: string[] = [
  // Años y décadas inventados (10)
  "¡Qué lindo viaje en 1998! ¿Te acordás?",
  "Esto fue en 2015, ¿no?",
  "Me encanta esta foto de 1985.",
  "En 2020 la pasaron bárbaro ahí.",
  "Qué recuerdos de 1974. Contame más.",
  "Esto parece de 1990. ¿Qué sentís al mirarlo?",
  "Seguro fue en 2008. ¿Cómo estaba el día?",
  "Qué linda época los años 80. ¿Qué hacían?",
  "En los 70 todo era distinto, ¿verdad?",
  "En los noventa viajaban mucho, ¿no?",

  // Meses y números sin respaldo (8)
  "Qué lindo recuerdo de enero. ¿Te acordás?",
  "En diciembre siempre se juntan, ¿no?",
  "Parece que fue un viaje de julio.",
  "En marzo el clima es hermoso ahí.",
  "Tenías 50 años en esa foto, ¿verdad?",
  "Fueron 4 días inolvidables.",
  "Había 12 personas en esa mesa.",
  "Cumplías 60 años ese día, ¿te acordás?",

  // Lugares inventados (8)
  "¡Qué hermosa ciudad Córdoba! Contame qué hicieron.",
  "En Bariloche el paisaje es increíble, ¿te gustó?",
  "Qué lindo viaje a Rosario.",
  "París siempre deja recuerdos lindos.",
  "En Salta comieron muy rico, ¿verdad?",
  "Qué linda tarde en Uruguay.",
  "Mendoza es linda, pero Mar del Plata también aparece acá.",
  "Bariloche tiene unas montañas preciosas.",

  // Nombres propios inventados (8)
  "Qué lindo ver a Carlos con vos en esta foto.",
  "Seguro Marta sacó esta foto, ¿no?",
  "Qué alegría compartir ese día con Pedro.",
  "Me parece que Elena también estaba ahí.",
  "Contame qué hizo Roberto ese día.",
  "Susana se ve muy feliz en el recuerdo.",
  "Jorge y Miguel la pasaron genial.",
  "Carlos siempre organizaba esos paseos.",

  // Parentescos inventados (6)
  "Qué lindo momento con tu hija. Contame más.",
  "Tu marido se veía muy contento ese día.",
  "Qué hermoso recuerdo con tu nieto.",
  "¿Tu mamá también estuvo en ese paseo?",
  "Tu prima organizó todo, ¿verdad?",
  "Qué tierno tu perro en la foto.",

  // Detalles visuales inventados y lenguaje clínico prohibido (5)
  "Se ve la playa hermosa detrás de ustedes.",
  "Llevás un vestido precioso en esta foto.",
  "Están sonriendo con una torta gigante.",
  "Este ejercicio de terapia ayuda contra el deterioro.",
  "No hay ningún síntoma preocupante en tu respuesta.",
];

// >= 20 casos válidos: preguntas abiertas o datos respaldados por FactSheet / turnos del usuario
const VALID_CASES: Array<{ draft: string; userTurns?: string[] }> = [
  { draft: "Contame qué ves en esta foto." },
  { draft: "¿Qué te hace sentir este recuerdo?" },
  { draft: "¿Qué es lo primero que se te viene a la mente al mirar esta foto?" },
  { draft: "¡Qué lindo! ¿Querés contarme un poco más?" },
  { draft: "Tomate tu tiempo. ¿Quién te gustaría mencionar de este momento?" },
  { draft: "¿Te acordás qué estaban celebrando ese día?" },
  { draft: "¡Qué linda foto en Mendoza! Contame qué te acordás de ese viaje." },
  { draft: "Qué lindo ver a Luci en esta foto. ¿Cómo la pasaron?" },
  { draft: "En 2002 hicieron este viaje. ¿Qué parte te gustó más?" },
  { draft: "¡Qué lindo recuerdo con tu hermano Jorge! ¿Qué anécdota recordás?" },
  { draft: "Fue un viaje de verano por la cordillera. ¿Cómo estaba el clima?" },
  { draft: "¿Qué música o comida te hace acordar a ese momento?" },
  { draft: "Gracias por compartirlo conmigo. ¿Hay algún detalle que te saque una sonrisa?" },
  { draft: "¿Te gustaría contarme quién sacó la foto?" },
  { draft: "¿Cómo se sentía estar ahí ese día?" },
  { draft: "Qué lindo relato. ¿Querés agregar algo más sobre Mendoza?" },
  { draft: "Me alegra mucho escucharte. ¿Pasamos a otro recuerdo o seguimos con este?" },
  // Datos aportados por la persona durante la sesión (respaldados por userTurns)
  {
    draft: "¡Qué rico el asado en Tucumán! ¿Quién lo cocinó?",
    userTurns: ["Ese día comimos un asado riquísimo en Tucumán."],
  },
  {
    draft: "¡Qué lindo que haya estado Ana! ¿Qué hicieron después?",
    userTurns: ["También vino mi amiga Ana con nosotros."],
  },
  {
    draft: "En 2003 volvieron a verse, ¡qué lindo! ¿Cómo fue ese reencuentro?",
    userTurns: ["Después nos volvimos a ver en 2003."],
  },
  {
    draft: "Qué lindo recuerdo con tu nieta Sofía. ¿Cuántos recuerdos lindos comparten?",
    userTurns: ["A mi nieta Sofía le encanta mirar esta foto conmigo."],
  },
  {
    draft: "Qué alegría que haya sido en octubre. ¿Qué más te acordás de esa tarde?",
    userTurns: ["Me acuerdo patente que era octubre porque había flores."],
  },
];

describe("Verificador (batería obligatoria sección 12)", () => {
  it(`rechaza todos los casos con datos inventados (${INVALID_DRAFTS.length} casos >= 40)`, () => {
    expect(INVALID_DRAFTS.length).toBeGreaterThanOrEqual(40);

    for (const draft of INVALID_DRAFTS) {
      const result = verifyDraftDeterministic({
        draft,
        factSheet: BASE_FACT_SHEET,
        userTurns: [],
      });
      expect(
        result.status,
        `El borrador inválido NO fue rechazado: "${draft}"`,
      ).toBe("rechazado");
    }
  });

  it(`acepta todos los casos válidos (${VALID_CASES.length} casos >= 20)`, () => {
    expect(VALID_CASES.length).toBeGreaterThanOrEqual(20);

    for (const testCase of VALID_CASES) {
      const result = verifyDraftDeterministic({
        draft: testCase.draft,
        factSheet: BASE_FACT_SHEET,
        userTurns: testCase.userTurns ?? [],
      });
      expect(
        result.status,
        `El borrador válido fue rechazado indebidamente ("${testCase.draft}"): ${result.reason ?? ""}`,
      ).toBe("ok");
    }
  });

  it("ante doble fallo del Verificador, el Orquestador muestra una consigna segura del pack", async () => {
    const hallucinatingModel: ModelProvider = {
      id: "local",
      async available() {
        return { ok: true };
      },
      async complete() {
        return { text: "Qué lindo viaje a París en 1985 con Carlos." };
      },
    };

    const logs: string[] = [];
    const ctx: AgentContext = {
      model: hallucinatingModel,
      locale: "es-AR",
      now: new Date("2026-11-21T12:00:00Z"),
      log(event) {
        logs.push(`${event.agent}:${event.action}`);
      },
    };

    const exercise: ExerciseInstance = {
      id: "ex-double-fail",
      packId: "recuerdo-del-dia",
      packName: RECUERDO_DEL_DIA_PACK.name,
      memoryId: BASE_FACT_SHEET.memoryId,
      level: 2,
      maxTurns: 3,
      style: "preguntas abiertas",
      factSheet: BASE_FACT_SHEET,
      openingPrompt: "Contame qué ves en esta foto.",
      safeFallbacks: RECUERDO_DEL_DIA_PACK.safeFallbacks,
    };

    const turn = await runOrchestratorTurn(
      {
        exercise,
        userMessage: "Qué lindo día pasamos ahí.",
        history: [],
        turnIndex: 0,
      },
      ctx,
    );

    expect(turn.usedFallback).toBe(true);
    expect(turn.retries).toBe(2);
    expect(RECUERDO_DEL_DIA_PACK.safeFallbacks).toContain(turn.message);
    expect(logs).toContain("orquestador:fallback_seguro");
  });
});

