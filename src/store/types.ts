export interface MemoryDate {
  year?: number;
  month?: number;
  day?: number;
  approx: boolean;
}

export interface Memory {
  id: string;
  createdAt: string; // ISO
  photo: Blob; // imagen reescalada (lado mayor 1600 px)
  thumb: Blob; // miniatura local
  people: string[]; // "Luci", "mi hermano Jorge"
  place?: string; // "Mendoza"
  date?: MemoryDate;
  note?: string; // lo que cuenta el familiar o la persona
  tags: string[]; // "cumpleaños", "viaje"
  favorite: boolean;
  addedBy: "persona" | "familiar";
  isDemo?: boolean;
}

export interface SessionExerciseRecord {
  packId: string;
  memoryId: string;
  level: number;
  correct?: boolean;
}

export interface SessionTurn {
  role: "persona" | "companero";
  text: string;
  at: string;
}

export interface Session {
  id: string;
  startedAt: string;
  endedAt?: string;
  exercises: SessionExerciseRecord[];
  turns: SessionTurn[];
  savedStory?: string;
  stoppedByGuardian: boolean;
}

export interface Progress {
  id: "current";
  level: number; // 1 a 10
  streakDays: number;
  week: boolean[]; // L a D
  lastSessionDate?: string;
  consecutiveGoodSessions?: number;
  consecutiveFrustratedSessions?: number;
}

export interface CustomEndpointConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface TrustedContact {
  name: string;
  phone: string;
}

export type AiMode = "local" | "patrocinada" | "propia";

export interface Settings {
  id: "current";
  displayName: string;
  onboardingCompleted: boolean;
  aiMode: AiMode;
  customEndpoint?: CustomEndpointConfig;
  textScale: 1 | 1.15 | 1.3;
  voiceIn: boolean;
  voiceOut: boolean;
  voicePrivacyAccepted: boolean;
  reminderTime?: string; // "11:00"
  trustedContact?: TrustedContact;
  locale: "es-AR";
}

export interface AgentLogEntry {
  id?: number;
  at: string;
  agent: string;
  action: string;
  detail: string;
}

export const DEFAULT_PROGRESS: Progress = {
  id: "current",
  level: 1,
  streakDays: 0,
  week: [false, false, false, false, false, false, false],
  consecutiveGoodSessions: 0,
  consecutiveFrustratedSessions: 0,
};

export const DEFAULT_SETTINGS: Settings = {
  id: "current",
  displayName: "",
  onboardingCompleted: false,
  aiMode: "patrocinada",
  textScale: 1,
  voiceIn: false,
  voiceOut: true,
  voicePrivacyAccepted: false,
  locale: "es-AR",
};

