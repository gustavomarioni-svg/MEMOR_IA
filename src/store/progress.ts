import { DEFAULT_PROGRESS, type Progress } from "./types";

export interface SessionOutcome {
  goodParticipation: boolean;
  frustrated: boolean;
  stoppedByGuardian: boolean;
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Lunes = 0, Martes = 1, ..., Domingo = 6 */
export function getMondayBasedDayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

function getMondayStartKey(date: Date): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = getMondayBasedDayIndex(copy);
  copy.setDate(copy.getDate() - offset);
  return toLocalDateKey(copy);
}

function daysBetweenDateKeys(prevKey: string, nextKey: string): number {
  const [py, pm, pd] = prevKey.split("-").map(Number);
  const [ny, nm, nd] = nextKey.split("-").map(Number);
  if (!py || !pm || !pd || !ny || !nm || !nd) return 999;
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const nextUtc = Date.UTC(ny, nm - 1, nd);
  return Math.round((nextUtc - prevUtc) / 86_400_000);
}

/**
 * Actualiza racha semanal y nivel (1-10) según sección 8.3:
 * - Subir de nivel: 3 sesiones seguidas con buena participación o acierto.
 * - Bajar de nivel: lo decide el Guardián o 2 sesiones seguidas con frustración.
 */
export function computeUpdatedProgress(
  current: Progress,
  outcome: SessionOutcome,
  now = new Date(),
): Progress {
  const base: Progress = {
    ...DEFAULT_PROGRESS,
    ...current,
    week:
      Array.isArray(current.week) && current.week.length === 7
        ? [...current.week]
        : [false, false, false, false, false, false, false],
  };

  const todayKey = toLocalDateKey(now);
  const todayIndex = getMondayBasedDayIndex(now);

  // Reiniciar la barra semanal si empezó una nueva semana (lunes)
  if (base.lastSessionDate) {
    const [ly, lm, ld] = base.lastSessionDate.split("-").map(Number);
    if (ly && lm && ld) {
      const lastDate = new Date(ly, lm - 1, ld);
      if (getMondayStartKey(lastDate) !== getMondayStartKey(now)) {
        base.week = [false, false, false, false, false, false, false];
      }
    }
  }

  base.week[todayIndex] = true;

  // Actualizar racha diaria
  if (!base.lastSessionDate) {
    base.streakDays = 1;
  } else {
    const diff = daysBetweenDateKeys(base.lastSessionDate, todayKey);
    if (diff === 0) {
      base.streakDays = Math.max(1, base.streakDays);
    } else if (diff === 1) {
      base.streakDays = base.streakDays + 1;
    } else {
      base.streakDays = 1;
    }
  }

  base.lastSessionDate = todayKey;

  // Actualizar nivel (1-10)
  let level = Math.min(10, Math.max(1, base.level));
  let goodStreak = base.consecutiveGoodSessions ?? 0;
  let frustratedStreak = base.consecutiveFrustratedSessions ?? 0;

  if (outcome.stoppedByGuardian) {
    level = Math.max(1, level - 1);
    goodStreak = 0;
    frustratedStreak = 0;
  } else if (outcome.frustrated) {
    frustratedStreak += 1;
    goodStreak = 0;
    if (frustratedStreak >= 2) {
      level = Math.max(1, level - 1);
      frustratedStreak = 0;
    }
  } else if (outcome.goodParticipation) {
    goodStreak += 1;
    frustratedStreak = 0;
    if (goodStreak >= 3) {
      level = Math.min(10, level + 1);
      goodStreak = 0;
    }
  }

  return {
    ...base,
    level,
    consecutiveGoodSessions: goodStreak,
    consecutiveFrustratedSessions: frustratedStreak,
  };
}

