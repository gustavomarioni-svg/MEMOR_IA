"use client";

import { useEffect, useRef, useState } from "react";
import { t } from "@/i18n";
import {
  DEFAULT_PROGRESS,
  getProgress,
  listMemories,
  listSessions,
  type Memory,
  type Progress,
  type Session,
} from "@/store";
import {
  BottomNav,
  Highlight,
  LevelBar,
  OrbitalMotif,
  WeeklyStreak,
} from "@/ui";

interface VisitedMemoryItem {
  memory: Memory;
  thumbUrl: string;
}

export default function ProgressPage() {
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [sessionsCount, setSessionsCount] = useState(0);
  const [visited, setVisited] = useState<VisitedMemoryItem[]>([]);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [prog, sessions, memories] = await Promise.all([
          getProgress(),
          listSessions(50),
          listMemories(),
        ]);

        if (!active) return;

        setProgress(prog);
        setSessionsCount(sessions.length);

        const memById = new Map(memories.map((m) => [m.id, m]));
        const seenIds = new Set<string>();
        const visitedList: VisitedMemoryItem[] = [];

        for (const s of sessions as Session[]) {
          for (const ex of s.exercises) {
            if (seenIds.has(ex.memoryId)) continue;
            const mem = memById.get(ex.memoryId);
            if (!mem) continue;
            seenIds.add(ex.memoryId);
            const url = URL.createObjectURL(mem.thumb);
            urlsRef.current.push(url);
            visitedList.push({ memory: mem, thumbUrl: url });
            if (visitedList.length >= 6) break;
          }
          if (visitedList.length >= 6) break;
        }

        setVisited(visitedList);
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
      for (const url of urlsRef.current) {
        URL.revokeObjectURL(url);
      }
      urlsRef.current = [];
    };
  }, []);

  const streakLabel =
    progress.streakDays === 0
      ? t("home.streakZero")
      : progress.streakDays === 1
        ? t("home.streakSingle")
        : t("home.streakTitle", { days: progress.streakDays });

  return (
    <div className="flex flex-col gap-8 pb-28">
      <header className="flex flex-col gap-3 border-b border-line pb-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="m-0 text-[var(--text-title-size)] font-semibold leading-[var(--text-title-leading)] text-ink">
            {t("progress.title")}
          </h1>
          <span className="h-[2px] w-10 bg-highlight" aria-hidden="true" />
        </div>
        <p className="m-0 text-[var(--text-support-size)] text-ink-2">
          {t("progress.subtitle")}
        </p>
      </header>

      {loading ? (
        <div className="flex justify-center py-12">
          <OrbitalMotif state="preparing" />
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-5 border-b border-line pb-8">
            <span className="text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
              {t("progress.weekTitle")}
            </span>
            <p className="m-0 text-[var(--text-prompt-size)] font-semibold text-ink">
              <Highlight>{streakLabel}</Highlight>
            </p>
            <WeeklyStreak week={progress.week} />
          </section>

          <section className="flex flex-col gap-5 border-b border-line pb-8">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
                {t("progress.levelTitle")}
              </span>
              <span className="text-[var(--text-body-size)] font-semibold text-ink">
                {t("home.levelLabel", { level: progress.level })}
              </span>
            </div>
            <LevelBar level={progress.level} />

            <div className="flex items-center justify-between rounded-[var(--radius-card)] border border-line bg-surface px-5 py-4">
              <span className="text-[var(--text-support-size)] text-ink-2">
                {t("progress.sessionsCompleted")}
              </span>
              <span className="text-[var(--text-prompt-size)] font-semibold text-ink">
                {sessionsCount}
              </span>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
              {t("progress.visitedTitle")}
            </h2>

            {visited.length === 0 ? (
              <p className="m-0 text-[var(--text-body-size)] text-ink-2">
                {t("progress.visitedEmpty")}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {visited.map(({ memory, thumbUrl }) => (
                  <article
                    key={memory.id}
                    className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-line bg-surface p-3"
                  >
                    <div className="overflow-hidden rounded-[12px] bg-paper">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbUrl}
                        alt={
                          memory.people.join(", ") ||
                          memory.place ||
                          t("vault.title")
                        }
                        className="h-36 w-full object-contain"
                      />
                    </div>
                    <p className="m-0 truncate text-[var(--text-support-size)] font-semibold text-ink">
                      {memory.people.join(", ") || memory.place || t("vault.noDate")}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <BottomNav activeHref="/progreso" />
    </div>
  );
}

