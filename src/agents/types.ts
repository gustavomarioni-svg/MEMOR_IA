import type { ModelProvider } from "@/model/types";
import type { PackId } from "@/packs";
import type { Memory } from "@/store/types";

export interface AgentEvent {
  at: string;
  agent: string;
  action: string;
  detail: string;
}

export interface AgentContext {
  model: ModelProvider;
  locale: string; // "es-AR"
  now: Date;
  log(event: AgentEvent): void; // registro local, nunca remoto
}

export interface Agent<I, O> {
  name: string;
  run(input: I, ctx: AgentContext): Promise<O>;
}

export type FactField = "people" | "place" | "date" | "note" | "tags";

export interface FactItem {
  field: FactField;
  value: string;
}

export interface FactSheet {
  memoryId: string;
  facts: FactItem[];
}

export type QuizQuestionType = "year" | "place" | "person";

export interface QuizQuestion {
  type: QuizQuestionType;
  prompt: string;
  options: string[];
  correctAnswer: string;
  warmReveal: string;
}

export interface ExerciseInstance {
  id: string;
  packId: PackId;
  packName: string;
  memoryId: string;
  level: number;
  maxTurns: number;
  style: string;
  factSheet: FactSheet;
  openingPrompt: string;
  safeFallbacks: ReadonlyArray<string>;
  quiz?: QuizQuestion;
}

export interface ConversationTurn {
  role: "persona" | "companero";
  text: string;
}

export interface DesignerInput {
  packId: PackId;
  candidates: Memory[];
  level: number;
  excludeMemoryIds?: string[];
  preferFavorite?: boolean;
  useModelForOpening?: boolean;
}

export interface CompanionInput {
  exercise: ExerciseInstance;
  userMessage?: string;
  history: ConversationTurn[];
  retryReason?: string;
  softenTone?: boolean;
}

export interface CompanionOutput {
  draft: string;
}

export interface VerifierInput {
  draft: string;
  factSheet: FactSheet;
  userTurns: string[];
  useModelSecondCheck?: boolean;
}

export interface VerifierOutput {
  status: "ok" | "rechazado";
  reason?: string;
  flaggedItems?: string[];
}

export type GuardianDecision = "ok" | "suavizar" | "detener";

export interface GuardianInput {
  userMessage?: string;
  draft?: string;
  recentUserTurns: string[];
}

export interface GuardianOutput {
  decision: GuardianDecision;
  reason?: string;
  suggestion?: "bajar_dificultad" | "cambiar_a_favorito" | "proponer_terminar" | "mostrar_contacto";
}

export interface OrchestratorTurnInput {
  exercise: ExerciseInstance;
  userMessage: string;
  history: ConversationTurn[];
  turnIndex: number;
  useModelSecondCheck?: boolean;
}

export interface OrchestratorTurnOutput {
  message: string;
  guardianDecision: GuardianDecision;
  guardianSuggestion?: GuardianOutput["suggestion"];
  usedFallback: boolean;
  shouldCloseExercise: boolean;
  retries: number;
}

