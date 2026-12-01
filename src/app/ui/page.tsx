"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { t } from "@/i18n";
import {
  BottomNav,
  BrandMark,
  CompanionBubble,
  Highlight,
  LevelBar,
  MicButton,
  OrbitalMotif,
  PersonBubble,
  PhotoCard,
  PillTag,
  PrimaryButton,
  QuizOption,
  SecondaryButton,
  WeeklyStreak,
} from "@/ui";
import type { QuizOptionState } from "@/ui";

const TEXT_SCALES = [
  { value: 1 as const, labelKey: "ui.scaleNormal" as const },
  { value: 1.15 as const, labelKey: "ui.scaleLarge" as const },
  { value: 1.3 as const, labelKey: "ui.scaleMax" as const },
];

const QUIZ_OPTIONS = [
  { id: "1994", labelKey: "ui.sampleQuizOpt1" as const },
  { id: "2002", labelKey: "ui.sampleQuizOpt2" as const },
  { id: "2011", labelKey: "ui.sampleQuizOpt3" as const },
];

const CORRECT_QUIZ_ID = "2002";

export default function UiShowcasePage() {
  const [textScale, setTextScale] = useState<1 | 1.15 | 1.3>(1);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.style.setProperty("--text-scale", String(textScale));
    return () => {
      document.documentElement.style.setProperty("--text-scale", "1");
    };
  }, [textScale]);

  function getOptionState(id: string): QuizOptionState {
    if (!selectedQuiz) return "idle";
    if (id === CORRECT_QUIZ_ID) return "correct";
    if (id === selectedQuiz) return "selected";
    return "muted";
  }

  return (
    <div className="flex flex-col gap-10 pb-16">
      <header className="flex flex-col gap-5 border-b border-line pb-6">
        <div className="flex items-center justify-between gap-4">
          <BrandMark size="sm" />
          <Link
            href="/"
            className="inline-flex min-h-14 items-center gap-2 text-[var(--text-support-size)] font-semibold text-ink no-underline hover:underline"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{t("ui.backHome")}</span>
          </Link>
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-[var(--text-title-size)] font-semibold leading-[var(--text-title-leading)] text-ink">
            {t("ui.pageTitle")}
          </h1>
          <p className="m-0 text-[var(--text-body-size)] leading-[var(--text-body-leading)] text-ink-2">
            {t("ui.pageSubtitle")}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-[var(--text-label-size)] font-semibold uppercase leading-[var(--text-label-leading)] tracking-[0.08em] text-ink-2">
            {t("ui.textScaleLabel")}
          </span>
          <div className="flex flex-wrap gap-3" role="group" aria-label={t("ui.textScaleLabel")}>
            {TEXT_SCALES.map(({ value, labelKey }) => {
              const active = textScale === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTextScale(value)}
                  aria-pressed={active}
                  className={`min-h-14 cursor-pointer rounded-full border-[1.5px] px-5 py-2.5 text-[var(--text-support-size)] font-semibold transition-colors duration-[var(--duration-fast)] ${
                    active
                      ? "border-ink bg-ink text-surface"
                      : "border-line bg-surface text-ink hover:border-ink"
                  }`}
                >
                  {t(labelKey)}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* 1. Marca, etiqueta y resaltador */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionBrand")}
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <BrandMark size="lg" />
          <PillTag>{t("ui.samplePackTag")}</PillTag>
        </div>
        <p className="m-0 text-[var(--text-display-size)] font-light leading-[var(--text-display-leading)] text-ink">
          {t("home.greeting", { name: "María" })}
        </p>
        <p className="m-0 text-[var(--text-body-size)] leading-[var(--text-body-leading)] text-ink">
          <Highlight>{t("home.streakTitle", { days: 4 })}</Highlight>{" "}
          {t("home.streakNext", { next: 5 })}
        </p>
      </section>

      {/* 2. Botones */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionButtons")}
        </h2>
        <PrimaryButton>{t("home.startButton")}</PrimaryButton>
        <div className="flex flex-wrap gap-3">
          <SecondaryButton>{t("ui.sampleSecondary")}</SecondaryButton>
          <SecondaryButton variant="danger">
            {t("ui.sampleDanger")}
          </SecondaryButton>
        </div>
      </section>

      {/* 3. Botón de micrófono */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionMic")}
        </h2>
        <div className="flex justify-center py-2">
          <MicButton
            listening={listening}
            onClick={() => setListening((prev) => !prev)}
          />
        </div>
      </section>

      {/* 4. Motivo orbital */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionOrbital")}
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="flex justify-center">
            <OrbitalMotif
              state="preparing"
              label={t("ui.sampleOrbitalPreparing")}
            />
          </div>
          <div className="flex justify-center">
            <OrbitalMotif
              state="listening"
              label={t("ui.sampleOrbitalListening")}
            />
          </div>
          <div className="flex justify-center">
            <OrbitalMotif
              state="thinking"
              label={t("ui.sampleOrbitalThinking")}
            />
          </div>
        </div>
      </section>

      {/* 5. Burbujas de conversación */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionConversation")}
        </h2>
        <div className="flex flex-col gap-4">
          <CompanionBubble
            text={t("ui.sampleCompanion")}
            speaking={speaking}
            onListen={() => setSpeaking((prev) => !prev)}
          />
          <PersonBubble text={t("ui.samplePerson")} />
        </div>
      </section>

      {/* 6. Tarjeta de foto */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionPhoto")}
        </h2>
        <PhotoCard
          src="/samples/mendoza-sample.svg"
          alt={t("ui.samplePhotoAlt")}
          caption={t("ui.samplePhotoCaption")}
        />
      </section>

      {/* 7. Opciones de quiz */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionQuiz")}
        </h2>
        <p className="m-0 text-[var(--text-prompt-size)] font-semibold leading-[var(--text-prompt-leading)] text-ink">
          {t("ui.sampleQuizQuestion")}
        </p>
        <div className="flex flex-col gap-3">
          {QUIZ_OPTIONS.map(({ id, labelKey }) => (
            <QuizOption
              key={id}
              label={t(labelKey)}
              state={getOptionState(id)}
              onClick={() =>
                setSelectedQuiz((prev) => (prev === id ? null : id))
              }
            />
          ))}
        </div>
        {selectedQuiz && (
          <p
            aria-live="polite"
            className="m-0 rounded-[var(--radius-card)] bg-surface-2 px-5 py-4 text-[var(--text-body-size)] font-medium text-ink"
          >
            {t("ui.sampleQuizFeedback")}
          </p>
        )}
      </section>

      {/* 8. Racha semanal y barra de nivel */}
      <section className="flex flex-col gap-6 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionProgress")}
        </h2>
        <WeeklyStreak week={[true, true, true, true, false, false, false]} />
        <LevelBar level={4} />
      </section>

      {/* 9. Navegación inferior */}
      <section className="flex flex-col gap-5">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("ui.sectionNav")}
        </h2>
        <BottomNav activeHref="/" inline />
      </section>
    </div>
  );
}

