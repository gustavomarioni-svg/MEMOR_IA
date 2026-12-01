import Dexie, { type EntityTable } from "dexie";
import type {
  AgentLogEntry,
  Memory,
  Progress,
  Session,
  Settings,
} from "./types";

export class MemorIADatabase extends Dexie {
  memories!: EntityTable<Memory, "id">;
  sessions!: EntityTable<Session, "id">;
  progress!: EntityTable<Progress, "id">;
  settings!: EntityTable<Settings, "id">;
  agentLogs!: EntityTable<AgentLogEntry, "id">;

  constructor() {
    super("memor-ia-db");

    this.version(1).stores({
      memories: "id, createdAt, favorite, addedBy",
      sessions: "id, startedAt, endedAt",
      progress: "id",
      settings: "id",
      agentLogs: "++id, at, agent",
    });
  }
}

let dbInstance: MemorIADatabase | null = null;

export function getDb(): MemorIADatabase {
  if (!dbInstance) {
    dbInstance = new MemorIADatabase();
  }
  return dbInstance;
}

export function resetDbInstance(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

