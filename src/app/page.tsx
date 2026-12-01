"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { t } from "@/i18n";
import {
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  getProgress,
  getSettings,
  listMemories,
  type Progress,
  type Settings,
} from "@/store";
import {
  BottomNav,
  BrandMark,
  Highlight,
  LevelBar,
  OrbitalMotif,
  PrimaryButton,
  SignatureLine,
  WeeklyStreak,
} from "@/ui";

export default function HomePage() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [memoryCount, setMemoryCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [s, p, mems] = await Promise.all([
        getSettings(),
        getProgress(),
        listMemories(),
      ]);
      if (!active) return;
      setSettings(s);
      setProgress(p);
      setMemoryCount(mems.length);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const greeting = settings.displayName.trim()
    ? t("home.greeting", { name: settings.displayName.trim() })
    : t("home.greetingDefault");

  const streakText =
    progress.streakDays === 0
      ? t("home.streakZero")
      : progress.streakDays === 1
        ? t("home.streakSingle")
        : t("home.streakTitle", { days: progress.streakDays });

  const needsSetup =
    memoryCount !== null && !settings.onboardingCompleted && memoryCount === 0;

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-4 pb-24">
      {/* Encabezado + línea de firma verde */}
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <BrandMark size="sm" />
          <Link
            href="/ajustes"
            aria-label={t("nav.settings")}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full text-ink no-underline transition-colors duration-[var(--duration-fast)] hover:bg-surface-2"
          >
            <SlidersHorizontal
              className="h-6 w-6"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </Link>
        </div>
        <SignatureLine />
      </header>

      {/* Saludo y pregunta con resaltado verde */}
      <section className="flex flex-col gap-2">
        <h1 className="m-0 text-[calc(40px*var(--text-scale))] font-light leading-[calc(44px*var(--text-scale))] tracking-tight text-ink">
          {greeting}
        </h1>
        <p className="m-0 text-[calc(24px*var(--text-scale))] font-semibold leading-[calc(32px*var(--text-scale))] text-ink">
          {t("home.subtitlePrefix")}
          <Highlight>{t("home.subtitleHighlight")}</Highlight>
          {t("home.subtitleSuffix")}
        </p>
      </section>

      {/* Motivo orbital centrado */}
      <div className="flex items-center justify-center py-1">
        <OrbitalMotif state="decorative" size={136} />
      </div>

      {/* Bloque de semana, nivel y acción principal */}
      <section className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[calc(14px*var(--text-scale))] font-semibold uppercase tracking-[0.08em] text-ink">
            {t("home.yourWeek")}
          </span>
          <span className="text-[calc(18px*var(--text-scale))] font-semibold text-ink">
            {streakText}
          </span>
        </div>

        <WeeklyStreak week={progress.week} />
        <LevelBar level={progress.level} compact />

        <Link
          href={needsSetup ? "/bienvenida" : "/sesion"}
          className="pt-1 no-underline"
        >
          <PrimaryButton>{t("home.startButton")}</PrimaryButton>
        </Link>
      </section>

      <BottomNav activeHref="/" />
    </div>
  );
}
