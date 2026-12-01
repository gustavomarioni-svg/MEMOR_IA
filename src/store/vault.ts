import { getDb, resetDbInstance } from "./db";
import {
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  type AgentLogEntry,
  type Memory,
  type MemoryDate,
  type Progress,
  type Session,
  type Settings,
} from "./types";
import { createZip, readZip, type ZipEntry } from "./zip";

export interface ExportedMemoryMetadata {
  id: string;
  createdAt: string;
  photoFile: string;
  thumbFile: string;
  photoType: string;
  thumbType: string;
  people: string[];
  place?: string;
  date?: MemoryDate;
  note?: string;
  tags: string[];
  favorite: boolean;
  addedBy: "persona" | "familiar";
}

export interface ExportedVaultManifest {
  version: 1;
  exportedAt: string;
  memories: ExportedMemoryMetadata[];
}

export interface CreateMemoryInput {
  photo: Blob;
  thumb: Blob;
  people: string[];
  place?: string;
  date?: MemoryDate;
  note?: string;
  tags?: string[];
  favorite?: boolean;
  addedBy: "persona" | "familiar";
  isDemo?: boolean;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function listMemories(): Promise<Memory[]> {
  const db = getDb();
  const rows = await db.memories.orderBy("createdAt").reverse().toArray();
  return rows;
}

/** Cantidad de recuerdos sin cargar las fotos en memoria. */
export async function countMemories(): Promise<number> {
  return getDb().memories.count();
}

export async function getMemory(id: string): Promise<Memory | undefined> {
  return getDb().memories.get(id);
}

export async function addMemory(input: CreateMemoryInput): Promise<Memory> {
  const memory: Memory = {
    id: generateId(),
    createdAt: new Date().toISOString(),
    photo: input.photo,
    thumb: input.thumb,
    people: input.people.map((p) => p.trim()).filter(Boolean),
    place: input.place?.trim() || undefined,
    date: input.date,
    note: input.note?.trim() || undefined,
    tags: (input.tags ?? []).map((tag) => tag.trim()).filter(Boolean),
    favorite: Boolean(input.favorite),
    addedBy: input.addedBy,
    isDemo: Boolean(input.isDemo),
  };

  await getDb().memories.put(memory);
  return memory;
}

export async function toggleFavoriteMemory(id: string): Promise<boolean> {
  const db = getDb();
  const existing = await db.memories.get(id);
  if (!existing) return false;
  const next = !existing.favorite;
  await db.memories.update(id, { favorite: next });
  return next;
}

export async function appendNoteToMemory(
  id: string,
  story: string,
): Promise<void> {
  const clean = story.trim();
  if (!clean) return;
  const db = getDb();
  const existing = await db.memories.get(id);
  if (!existing) return;
  const merged = existing.note ? `${existing.note}\n\n${clean}` : clean;
  await db.memories.update(id, { note: merged });
}

export async function deleteMemory(id: string): Promise<void> {
  await getDb().memories.delete(id);
}

export async function clearDemoMemories(): Promise<number> {
  const db = getDb();
  const all = await db.memories.toArray();
  const demoIds = all.filter((m) => m.isDemo).map((m) => m.id);
  if (demoIds.length > 0) {
    await db.memories.bulkDelete(demoIds);
  }
  return demoIds.length;
}

export async function getSettings(): Promise<Settings> {
  const saved = await getDb().settings.get("current");
  return saved ? { ...DEFAULT_SETTINGS, ...saved } : { ...DEFAULT_SETTINGS };
}

export async function saveSettings(
  patch: Partial<Omit<Settings, "id">>,
): Promise<Settings> {
  const current = await getSettings();
  const updated: Settings = { ...current, ...patch, id: "current" };
  await getDb().settings.put(updated);
  return updated;
}

export async function getProgress(): Promise<Progress> {
  const saved = await getDb().progress.get("current");
  return saved ? { ...DEFAULT_PROGRESS, ...saved } : { ...DEFAULT_PROGRESS };
}

export async function saveProgress(
  patch: Partial<Omit<Progress, "id">>,
): Promise<Progress> {
  const current = await getProgress();
  const updated: Progress = { ...current, ...patch, id: "current" };
  await getDb().progress.put(updated);
  return updated;
}

export async function addAgentLog(entry: Omit<AgentLogEntry, "id">): Promise<void> {
  await getDb().agentLogs.add(entry);
}

export async function listAgentLogs(limit = 100): Promise<AgentLogEntry[]> {
  return getDb().agentLogs.orderBy("id").reverse().limit(limit).toArray();
}

export async function saveSession(session: Session): Promise<void> {
  await getDb().sessions.put(session);
}

export async function getSession(id: string): Promise<Session | undefined> {
  return getDb().sessions.get(id);
}

export async function listSessions(limit = 50): Promise<Session[]> {
  return getDb().sessions.orderBy("startedAt").reverse().limit(limit).toArray();
}

function extensionForMime(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

/**
 * Serializa una lista de recuerdos a bytes .zip (memories.json + fotos).
 * Función pura testeable tanto en navegador como en Node/Vitest.
 */
export async function serializeVaultToZip(
  memories: Memory[],
): Promise<Uint8Array> {
  const entries: ZipEntry[] = [];
  const manifestMemories: ExportedMemoryMetadata[] = [];

  for (const mem of memories) {
    const photoType = mem.photo.type || "image/jpeg";
    const thumbType = mem.thumb.type || "image/jpeg";
    const photoExt = extensionForMime(photoType);
    const thumbExt = extensionForMime(thumbType);

    const photoFile = `photos/${mem.id}.${photoExt}`;
    const thumbFile = `thumbs/${mem.id}.${thumbExt}`;

    const [photoBuf, thumbBuf] = await Promise.all([
      mem.photo.arrayBuffer(),
      mem.thumb.arrayBuffer(),
    ]);

    entries.push({ name: photoFile, data: new Uint8Array(photoBuf) });
    entries.push({ name: thumbFile, data: new Uint8Array(thumbBuf) });

    manifestMemories.push({
      id: mem.id,
      createdAt: mem.createdAt,
      photoFile,
      thumbFile,
      photoType,
      thumbType,
      people: mem.people,
      place: mem.place,
      date: mem.date,
      note: mem.note,
      tags: mem.tags,
      favorite: mem.favorite,
      addedBy: mem.addedBy,
    });
  }

  const manifest: ExportedVaultManifest = {
    version: 1,
    exportedAt: new Date().toISOString(),
    memories: manifestMemories,
  };

  entries.unshift({
    name: "memories.json",
    data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)),
  });

  return createZip(entries);
}

/**
 * Deserializa bytes .zip de un baúl exportado a objetos Memory listos para IndexedDB.
 */
export function parseVaultFromZip(zipBytes: Uint8Array): Memory[] {
  const entries = readZip(zipBytes);
  const byName = new Map<string, Uint8Array>();
  for (const entry of entries) {
    byName.set(entry.name, entry.data);
  }

  const manifestBytes = byName.get("memories.json");
  if (!manifestBytes) {
    throw new Error("MISSING_MEMORIES_JSON");
  }

  const parsed = JSON.parse(
    new TextDecoder("utf-8").decode(manifestBytes),
  ) as Partial<ExportedVaultManifest>;

  if (parsed.version !== 1 || !Array.isArray(parsed.memories)) {
    throw new Error("INVALID_VAULT_MANIFEST");
  }

  const restored: Memory[] = [];
  for (const item of parsed.memories) {
    const photoBytes = byName.get(item.photoFile);
    if (!photoBytes) {
      throw new Error(`MISSING_PHOTO_FILE:${item.photoFile}`);
    }
    const thumbBytes = byName.get(item.thumbFile) ?? photoBytes;

    const photoCopy = new Uint8Array(photoBytes);
    const thumbCopy = new Uint8Array(thumbBytes);

    restored.push({
      id: item.id,
      createdAt: item.createdAt,
      photo: new Blob([photoCopy], { type: item.photoType || "image/jpeg" }),
      thumb: new Blob([thumbCopy], { type: item.thumbType || "image/jpeg" }),
      people: Array.isArray(item.people) ? item.people : [],
      place: item.place,
      date: item.date,
      note: item.note,
      tags: Array.isArray(item.tags) ? item.tags : [],
      favorite: Boolean(item.favorite),
      addedBy: item.addedBy === "familiar" ? "familiar" : "persona",
    });
  }

  return restored;
}

export async function exportVaultBlob(): Promise<Blob> {
  const memories = await listMemories();
  const zipBytes = await serializeVaultToZip(memories);
  const copy = new Uint8Array(zipBytes);
  return new Blob([copy], { type: "application/zip" });
}

export async function importVaultBlob(file: Blob): Promise<number> {
  const buffer = await file.arrayBuffer();
  const restored = parseVaultFromZip(new Uint8Array(buffer));
  const db = getDb();
  await db.memories.bulkPut(restored);
  return restored.length;
}

/**
 * Borra absolutamente todo del dispositivo: IndexedDB, OPFS y cachés del navegador.
 */
export async function deleteAllLocalData(): Promise<void> {
  const db = getDb();
  await db.delete();
  resetDbInstance();

  if (typeof navigator !== "undefined" && "storage" in navigator) {
    const storage = navigator.storage as StorageManager & {
      getDirectory?: () => Promise<FileSystemDirectoryHandle>;
    };
    if (typeof storage.getDirectory === "function") {
      try {
        const root = await storage.getDirectory();
        const iterableRoot = root as FileSystemDirectoryHandle & {
          entries?: () => AsyncIterableIterator<[string, FileSystemHandle]>;
        };
        if (typeof iterableRoot.entries === "function") {
          for await (const [name] of iterableRoot.entries()) {
            await root.removeEntry(name, { recursive: true });
          }
        }
      } catch {
        // OPFS no disponible o vacío
      }
    }
  }

  if (typeof caches !== "undefined") {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {
      // Cachés no disponibles
    }
  }
}

