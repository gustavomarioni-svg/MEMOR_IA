"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { t } from "@/i18n";
import {
  appendNoteToMemory,
  computeUpdatedProgress,
  DEFAULT_PROGRESS,
  getProgress,
  getSession,
  saveProgress,
  saveSession,
  type Progress,
  type Session,
} from "@/store";
import {
  OrbitalMotif,
  PrimaryButton,
  SecondaryButton,
  WeeklyStreak,
} from "@/ui";

function SessionCloseContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("id");

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [storyDecision, setStoryDecision] = useState<
    "pending" | "saved" | "skipped"
  >("pending");
  const appliedRef = useRef(false);

  useEffect(() => {
    if (appliedRef.current) return;
    appliedRef.current = true;

    async function finalize() {
      try {
        const [loadedSession, currentProgress] = await Promise.all([
          sessionId ? getSession(sessionId) : Promise.resolve(undefined),
          getProgress(),
        ]);

        if (loadedSession) {
          setSession(loadedSession);
          const hasCorrectOrParticipation =
            loadedSession.turns.some((turn) => turn.role === "persona") ||
            loadedSession.exercises.some((ex) => ex.correct === true);

          const updated = computeUpdatedProgress(
            currentProgress,
            {
              goodParticipation: hasCorrectOrParticipation,
              frustrated: false,
              stoppedByGuardian: loadedSession.stoppedByGuardian,
            },
            new Date(),
          );
          await saveProgress(updated);
          setProgress(updated);
        } else {
          setProgress(currentProgress);
        }
      } finally {
        setLoading(false);
      }
    }

    void finalize();
  }, [sessionId]);

  const userStory = session
    ? session.turns
        .filter((turn) => turn.role === "persona")
        .map((turn) => turn.text.trim())
        .filter(Boolean)
        .join(" ")
    : "";

  const firstMemoryId = session?.exercises[0]?.memoryId;

  async function handleSaveStory() {
    if (!session || !userStory) return;
    if (firstMemoryId) {
      await appendNoteToMemory(firstMemoryId, userStory);
    }
    await saveSession({ ...session, savedStory: userStory });
    setStoryDecision("saved");
  }

  if (loading) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center">
        <OrbitalMotif state="preparing" size={120} />
      </div>
    );
  }

  const streakHeading =
    progress.streakDays <= 1
      ? t("home.streakSingle")
      : t("home.streakTitle", { days: progress.streakDays });

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-7 pb-8">
      <section className="flex flex-col gap-5 pt-2">
        <div className="flex justify-start">
          <OrbitalMotif state="check" size={96} />
        </div>

        <h1 className="m-0 text-[var(--text-display-size)] font-light leading-[var(--text-display-leading)] text-ink">
          {t("session.closeTitle")}
        </h1>

        <p className="m-0 text-[calc(24px*var(--text-scale))] font-bold leading-snug text-ink">
          <span className="memor-highlight-draw">{streakHeading}</span>
        </p>

        <WeeklyStreak week={progress.week} highlightTodayRing />

        {userStory && (
          <div className="flex flex-col gap-2.5 rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <span className="text-[calc(14px*var(--text-scale))] font-semibold uppercase tracking-[0.08em] text-ink">
              {t("session.storyPreviewLabel")}
            </span>
            <p className="m-0 text-[calc(20px*var(--text-scale))] leading-[calc(28px*var(--text-scale))] text-ink">
              «{userStory}»
            </p>
          </div>
        )}

        {storyDecision === "saved" && (
          <p
            role="status"
            aria-live="polite"
            className="m-0 rounded-[var(--radius-card)] bg-highlight-soft px-5 py-4 text-[var(--text-body-size)] font-medium text-ink"
          >
            {t("session.storySaved")}
          </p>
        )}
      </section>

      {userStory && storyDecision === "pending" ? (
        <section className="flex flex-col gap-3.5">
          <p className="m-0 text-[calc(22px*var(--text-scale))] font-semibold text-ink">
            {t("session.saveStoryPrompt")}
          </p>
          <PrimaryButton onClick={() => void handleSaveStory()}>
            {t("session.saveStoryYes")}
          </PrimaryButton>
          <SecondaryButton
            fullWidth
            onClick={() => setStoryDecision("skipped")}
          >
            {t("session.saveStoryNo")}
          </SecondaryButton>
        </section>
      ) : (
        <Link href="/" className="no-underline">
          <PrimaryButton>{t("session.backToHome")}</PrimaryButton>
        </Link>
      )}
    </div>
  );
}

export default function SessionClosePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70dvh] items-center justify-center">
          <OrbitalMotif state="preparing" size={120} />
        </div>
      }
    >
      <SessionCloseContent />
    </Suspense>
  );
}
