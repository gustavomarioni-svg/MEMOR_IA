export type PackId = "recuerdo-del-dia" | "quiz-de-hitos";

export interface RecuerdoLevelRule {
  range: [number, number];
  turns: number;
  style: string;
}

export interface QuizLevelRule {
  range: [number, number];
  options: number;
  distractors: "lejanos" | "medios" | "cercanos";
}

export interface RecuerdoPackDefinition {
  id: "recuerdo-del-dia";
  version: number;
  name: string;
  goal: string;
  requires: ReadonlyArray<"photo">;
  prefers: ReadonlyArray<"people" | "place" | "date">;
  levels: ReadonlyArray<RecuerdoLevelRule>;
  safeFallbacks: ReadonlyArray<string>;
  success: "participacion";
}

export interface QuizPackDefinition {
  id: "quiz-de-hitos";
  version: number;
  name: string;
  goal: string;
  requires: ReadonlyArray<"photo" | "date">;
  questionTypes: ReadonlyArray<"year" | "place" | "person">;
  levels: ReadonlyArray<QuizLevelRule>;
  safeFallbacks: ReadonlyArray<string>;
  success: "acierto";
}

export type PackDefinition = RecuerdoPackDefinition | QuizPackDefinition;

export const RECUERDO_DEL_DIA_PACK: RecuerdoPackDefinition = {
  id: "recuerdo-del-dia",
  version: 1,
  name: "Recuerdo del día",
  goal: "Memoria episódica y conversación",
  requires: ["photo"],
  prefers: ["people", "place", "date"],
  levels: [
    {
      range: [1, 3],
      turns: 3,
      style: "preguntas abiertas con pistas tomadas de la hoja de hechos",
    },
    {
      range: [4, 7],
      turns: 4,
      style: "preguntas abiertas sin pistas",
    },
    {
      range: [8, 10],
      turns: 5,
      style: "pedir un relato y profundizar en emociones",
    },
  ],
  safeFallbacks: [
    "Contame qué ves en esta foto.",
    "¿Qué te hace sentir este recuerdo?",
    "¿Qué es lo primero que se te viene a la mente al mirar esta foto?",
  ],
  success: "participacion",
};

export const QUIZ_DE_HITOS_PACK: QuizPackDefinition = {
  id: "quiz-de-hitos",
  version: 1,
  name: "Quiz de hitos",
  goal: "Memoria semántica personal",
  requires: ["photo", "date"],
  questionTypes: ["year", "place", "person"],
  levels: [
    { range: [1, 3], options: 3, distractors: "lejanos" },
    { range: [4, 7], options: 4, distractors: "medios" },
    { range: [8, 10], options: 6, distractors: "cercanos" },
  ],
  safeFallbacks: [
    "¿Te acordás de cuándo fue esto?",
    "¿Te acordás de dónde fue esta foto?",
    "¿Te acordás de quién aparece en esta foto?",
  ],
  success: "acierto",
};

export const PACKS: Record<PackId, PackDefinition> = {
  "recuerdo-del-dia": RECUERDO_DEL_DIA_PACK,
  "quiz-de-hitos": QUIZ_DE_HITOS_PACK,
};

export function getPack(packId: PackId): PackDefinition {
  return PACKS[packId];
}

