import {
  QUIZ_DE_HITOS_PACK,
  RECUERDO_DEL_DIA_PACK,
  type PackId,
} from "@/packs";
import type { Memory } from "@/store/types";
import { DESIGNER_SYSTEM_PROMPT } from "./prompts";
import type {
  Agent,
  AgentContext,
  DesignerInput,
  ExerciseInstance,
  FactItem,
  FactSheet,
  QuizQuestion,
  QuizQuestionType,
} from "./types";
import { verifyDraftDeterministic } from "./verifier";

const FALLBACK_PLACES = [
  "Córdoba",
  "Mendoza",
  "Mar del Plata",
  "Rosario",
  "Bariloche",
  "Salta",
  "Buenos Aires",
  "Colonia",
  "Montevideo",
  "Tandil",
];

const FALLBACK_PEOPLE = [
  "Carlos",
  "Marta",
  "Roberto",
  "Elena",
  "Susana",
  "Jorge",
  "Lucía",
  "Alberto",
  "Rosa",
  "Miguel",
];

export function buildFactSheet(memory: Memory): FactSheet {
  const facts: FactItem[] = [];

  for (const person of memory.people) {
    if (person.trim()) {
      facts.push({ field: "people", value: person.trim() });
    }
  }

  if (memory.place?.trim()) {
    facts.push({ field: "place", value: memory.place.trim() });
  }

  if (memory.date?.year) {
    const label = memory.date.approx
      ? `alrededor de ${memory.date.year}`
      : String(memory.date.year);
    facts.push({ field: "date", value: label });
  }

  if (memory.note?.trim()) {
    facts.push({ field: "note", value: memory.note.trim() });
  }

  for (const tag of memory.tags) {
    if (tag.trim()) {
      facts.push({ field: "tags", value: tag.trim() });
    }
  }

  return {
    memoryId: memory.id,
    facts,
  };
}

function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const copy = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Genera distractores de años exclusivamente con código (nunca con el modelo).
 * Nivel 1-3: lejanos (> 10 años), 3 opciones.
 * Nivel 4-7: medios (5-10 años), 4 opciones.
 * Nivel 8-10: cercanos (2-4 años), 6 opciones.
 */
export function buildYearQuizOptions(
  correctYear: number,
  level: number,
  currentYear: number,
  seed: string,
): string[] {
  const rule =
    QUIZ_DE_HITOS_PACK.levels.find(
      (l) => level >= l.range[0] && level <= l.range[1],
    ) ?? QUIZ_DE_HITOS_PACK.levels[0]!;

  const offsetsByDifficulty: Record<"lejanos" | "medios" | "cercanos", number[]> = {
    lejanos: [-15, 14, -22, 18, -12, 24],
    medios: [-7, 6, -9, 8, -5, 10],
    cercanos: [-3, 2, -4, 3, -2, 4],
  };

  const candidates = new Set<number>([correctYear]);
  for (const delta of offsetsByDifficulty[rule.distractors]) {
    if (candidates.size >= rule.options) break;
    const candidate = correctYear + delta;
    if (candidate >= 1920 && candidate <= currentYear && candidate !== correctYear) {
      candidates.add(candidate);
    }
  }

  // Respaldo determinista si correctYear está muy cerca del año actual
  let fallbackStep = rule.distractors === "lejanos" ? 12 : rule.distractors === "medios" ? 6 : 2;
  while (candidates.size < rule.options) {
    const candidate = correctYear - fallbackStep;
    if (candidate >= 1920 && !candidates.has(candidate)) {
      candidates.add(candidate);
    }
    fallbackStep += 2;
  }

  return deterministicShuffle(
    Array.from(candidates).map(String),
    seed,
  );
}

function buildTextQuizOptions(
  correctValue: string,
  poolFromVault: string[],
  fallbackCatalog: string[],
  optionCount: number,
  seed: string,
): string[] {
  const seen = new Set<string>([correctValue.toLowerCase()]);
  const result: string[] = [correctValue];

  for (const item of [...poolFromVault, ...fallbackCatalog]) {
    if (result.length >= optionCount) break;
    const clean = item.trim();
    if (!clean) continue;
    if (!seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  }

  return deterministicShuffle(result, seed);
}

export function buildQuizQuestion(
  memory: Memory,
  allMemories: Memory[],
  level: number,
  now: Date,
): QuizQuestion | null {
  const rule =
    QUIZ_DE_HITOS_PACK.levels.find(
      (l) => level >= l.range[0] && level <= l.range[1],
    ) ?? QUIZ_DE_HITOS_PACK.levels[0]!;

  const availableTypes: QuizQuestionType[] = [];
  if (memory.date?.year) availableTypes.push("year");
  if (memory.place?.trim()) availableTypes.push("place");
  if (memory.people.length > 0) availableTypes.push("person");

  const chosenType = availableTypes[0];
  if (!chosenType) return null;

  const seed = `${memory.id}-${level}-${chosenType}`;

  if (chosenType === "year" && memory.date?.year) {
    const correct = String(memory.date.year);
    const options = buildYearQuizOptions(
      memory.date.year,
      level,
      now.getFullYear(),
      seed,
    );
    return {
      type: "year",
      prompt: "¿Te acordás alrededor de qué año fue esta foto?",
      options,
      correctAnswer: correct,
      warmReveal: `Fue en ${correct}. ¡Qué lindo recuerdo!`,
    };
  }

  if (chosenType === "place" && memory.place?.trim()) {
    const correct = memory.place.trim();
    const otherPlaces = allMemories
      .filter((m) => m.id !== memory.id && m.place)
      .map((m) => m.place!.trim());
    const options = buildTextQuizOptions(
      correct,
      otherPlaces,
      FALLBACK_PLACES,
      rule.options,
      seed,
    );
    return {
      type: "place",
      prompt: "¿Te acordás en qué lugar fue esta foto?",
      options,
      correctAnswer: correct,
      warmReveal: `Fue en ${correct}. ¡Qué lindo lugar!`,
    };
  }

  const correctPerson = memory.people[0]?.trim();
  if (correctPerson) {
    const otherPeople = allMemories
      .filter((m) => m.id !== memory.id)
      .flatMap((m) => m.people);
    const options = buildTextQuizOptions(
      correctPerson,
      otherPeople,
      FALLBACK_PEOPLE,
      rule.options,
      seed,
    );
    return {
      type: "person",
      prompt: "¿Te acordás quién aparece en esta foto?",
      options,
      correctAnswer: correctPerson,
      warmReveal: `Es ${correctPerson}. ¡Qué lindo volver a verlo en esta foto!`,
    };
  }

  return null;
}

function pickCandidateMemory(
  candidates: Memory[],
  packId: PackId,
  excludeIds: string[],
  preferFavorite: boolean,
): Memory | null {
  const excluded = new Set(excludeIds);
  let eligible = candidates.filter((m) => !excluded.has(m.id));
  if (eligible.length === 0) {
    eligible = [...candidates];
  }
  if (eligible.length === 0) return null;

  if (packId === "quiz-de-hitos") {
    const quizEligible = eligible.filter(
      (m) => Boolean(m.date?.year || m.place?.trim() || m.people.length > 0),
    );
    if (quizEligible.length > 0) {
      eligible = quizEligible;
    }
  }

  if (preferFavorite) {
    const favorites = eligible.filter((m) => m.favorite);
    if (favorites.length > 0) {
      return favorites[0]!;
    }
  }

  // Preferir recuerdos con más campos completos para enriquecer la hoja de hechos
  const scored = [...eligible].sort((a, b) => {
    const score = (m: Memory) =>
      (m.favorite ? 2 : 0) +
      (m.people.length > 0 ? 1 : 0) +
      (m.place ? 1 : 0) +
      (m.date?.year ? 1 : 0) +
      (m.note ? 1 : 0);
    return score(b) - score(a);
  });

  return scored[0] ?? null;
}

function buildDeterministicOpening(
  factSheet: FactSheet,
  level: number,
  safeFallbacks: ReadonlyArray<string>,
): string {
  // Nivel 1-3: preguntas abiertas con una pista real de la hoja de hechos
  if (level <= 3) {
    const place = factSheet.facts.find((f) => f.field === "place")?.value;
    const person = factSheet.facts.find((f) => f.field === "people")?.value;
    if (place) {
      return `¡Qué linda foto en ${place}! Contame qué te acordás de ese momento.`;
    }
    if (person) {
      return `¡Qué lindo ver a ${person} en esta foto! ¿Qué te hace sentir este recuerdo?`;
    }
  }

  // Nivel 4-10 o sin pistas: pregunta abierta segura
  return safeFallbacks[0] ?? "Contame qué ves en esta foto.";
}

export const designerAgent: Agent<DesignerInput, ExerciseInstance | null> = {
  name: "disenador",
  async run(
    input: DesignerInput,
    ctx: AgentContext,
  ): Promise<ExerciseInstance | null> {
    const clampedLevel = Math.min(10, Math.max(1, Math.round(input.level)));
    const memory = pickCandidateMemory(
      input.candidates,
      input.packId,
      input.excludeMemoryIds ?? [],
      Boolean(input.preferFavorite),
    );

    if (!memory) {
      ctx.log({
        at: ctx.now.toISOString(),
        agent: "disenador",
        action: "sin_recuerdos",
        detail: "No hay recuerdos disponibles para armar un ejercicio.",
      });
      return null;
    }

    const factSheet = buildFactSheet(memory);

    if (input.packId === "quiz-de-hitos") {
      const quiz = buildQuizQuestion(
        memory,
        input.candidates,
        clampedLevel,
        ctx.now,
      );
      if (quiz) {
        ctx.log({
          at: ctx.now.toISOString(),
          agent: "disenador",
          action: "ejercicio_creado",
          detail: `Quiz de hitos (${quiz.type}) nivel ${clampedLevel}.`,
        });

        return {
          id: `ex-${memory.id}-${ctx.now.getTime()}`,
          packId: "quiz-de-hitos",
          packName: QUIZ_DE_HITOS_PACK.name,
          memoryId: memory.id,
          level: clampedLevel,
          maxTurns: 1,
          style: "quiz con distractores generados por código",
          factSheet,
          openingPrompt: quiz.prompt,
          safeFallbacks: QUIZ_DE_HITOS_PACK.safeFallbacks,
          quiz,
        };
      }
    }

    // Recuerdo del día (o respaldo si el recuerdo no tenía campos para quiz)
    const levelRule =
      RECUERDO_DEL_DIA_PACK.levels.find(
        (l) => clampedLevel >= l.range[0] && clampedLevel <= l.range[1],
      ) ?? RECUERDO_DEL_DIA_PACK.levels[0]!;

    let openingPrompt = buildDeterministicOpening(
      factSheet,
      clampedLevel,
      RECUERDO_DEL_DIA_PACK.safeFallbacks,
    );

    if (input.useModelForOpening) {
      try {
        const factsText =
          factSheet.facts.map((f) => `- ${f.field}: ${f.value}`).join("\n") ||
          "- (sin datos adicionales, hacer solo pregunta abierta)";
        const res = await ctx.model.complete({
          system: DESIGNER_SYSTEM_PROMPT,
          messages: [
            {
              role: "user",
              content: `Nivel: ${clampedLevel}. Estilo: ${levelRule.style}.\nHoja de hechos:\n${factsText}\nRedactá la consigna inicial.`,
            },
          ],
          maxTokens: 90,
        });
        const verified = verifyDraftDeterministic({
          draft: res.text,
          factSheet,
          userTurns: [],
        });
        if (verified.status === "ok" && res.text.trim()) {
          openingPrompt = res.text.trim();
        }
      } catch {
        // Mantiene la consigna determinista verificada
      }
    }

    ctx.log({
      at: ctx.now.toISOString(),
      agent: "disenador",
      action: "ejercicio_creado",
      detail: `Recuerdo del día nivel ${clampedLevel} (${levelRule.turns} turnos).`,
    });

    return {
      id: `ex-${memory.id}-${ctx.now.getTime()}`,
      packId: "recuerdo-del-dia",
      packName: RECUERDO_DEL_DIA_PACK.name,
      memoryId: memory.id,
      level: clampedLevel,
      maxTurns: levelRule.turns,
      style: levelRule.style,
      factSheet,
      openingPrompt,
      safeFallbacks: RECUERDO_DEL_DIA_PACK.safeFallbacks,
    };
  },
};

