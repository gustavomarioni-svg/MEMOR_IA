"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, Send, X } from "lucide-react";
import {
  designerAgent,
  runOrchestratorTurn,
  type AgentContext,
  type ConversationTurn,
  type ExerciseInstance,
} from "@/agents";
import { t } from "@/i18n";
import {
  isSpeechRecognitionSupported,
  speakSpanish,
  startSpeechRecognition,
  stopSpeaking,
  type SpeechRecognitionController,
} from "@/lib/speech";
import { createModelProvider } from "@/model";
import {
  addAgentLog,
  getProgress,
  getSettings,
  listMemories,
  saveSession,
  saveSettings,
  type Memory,
  type Session,
  type SessionExerciseRecord,
  type SessionTurn,
  type Settings,
} from "@/store";
import {
  CompanionBubble,
  Highlight,
  MicButton,
  OrbitalMotif,
  PersonBubble,
  PhotoCard,
  PillTag,
  PrimaryButton,
  QuizOption,
  SecondaryButton,
  TertiaryAction,
  type QuizOptionState,
} from "@/ui";

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ses-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getFactBadge(exercise: ExerciseInstance): string | undefined {
  if (exercise.packId === "quiz-de-hitos") return undefined;
  const place = exercise.factSheet.facts.find((f) => f.field === "place")?.value;
  const date = exercise.factSheet.facts.find((f) => f.field === "date")?.value;
  const tag = exercise.factSheet.facts.find((f) => f.field === "tags")?.value;
  if (place && date) {
    const yearOnly = date.match(/\d{4}/)?.[0];
    return yearOnly ? `${place}, ${yearOnly}` : place;
  }
  return place ?? tag ?? undefined;
}

export default function SessionPage() {
  const router = useRouter();

  const [phase, setPhase] = useState<
    "preparing" | "empty" | "active" | "guardian_stop" | "favorite_view"
  >("preparing");

  const [settings, setSettings] = useState<Settings | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [exercises, setExercises] = useState<ExerciseInstance[]>([]);
  const [exerciseIndex, setExerciseIndex] = useState(0);

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [favoritePhotoUrl, setFavoritePhotoUrl] = useState<string | null>(null);
  const [favoriteTitle, setFavoriteTitle] = useState<string>("");

  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [draftInput, setDraftInput] = useState("");
  const [inputMode, setInputMode] = useState<"voice" | "text">("voice");
  const [thinking, setThinking] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [exerciseReadyToAdvance, setExerciseReadyToAdvance] = useState(false);
  const [softenBanner, setSoftenBanner] = useState(false);
  const [listening, setListening] = useState(false);
  const [showVoicePrivacy, setShowVoicePrivacy] = useState(false);
  const [speechRecognitionReady, setSpeechRecognitionReady] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionController | null>(null);

  const [selectedQuizOption, setSelectedQuizOption] = useState<string | null>(
    null,
  );

  const sessionIdRef = useRef<string>(generateSessionId());
  const startedAtRef = useRef<string>(new Date().toISOString());
  const allTurnsRef = useRef<SessionTurn[]>([]);
  const exerciseRecordsRef = useRef<SessionExerciseRecord[]>([]);
  const photoUrlRef = useRef<string | null>(null);
  const favoriteUrlRef = useRef<string | null>(null);

  const currentExercise = exercises[exerciseIndex] ?? null;

  const updatePhotoForMemory = useCallback(
    (memoryId: string, pool: Memory[]) => {
      if (photoUrlRef.current) {
        URL.revokeObjectURL(photoUrlRef.current);
        photoUrlRef.current = null;
      }
      const mem = pool.find((m) => m.id === memoryId);
      if (!mem) {
        setPhotoUrl(null);
        return;
      }
      const url = URL.createObjectURL(mem.photo);
      photoUrlRef.current = url;
      setPhotoUrl(url);
    },
    [],
  );

  const makeAgentContext = useCallback((activeSettings: Settings): AgentContext => {
    return {
      model: createModelProvider(activeSettings),
      locale: activeSettings.locale,
      now: new Date(),
      log(event) {
        void addAgentLog(event);
      },
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function prepareSession() {
      const [loadedMemories, loadedSettings, loadedProgress] =
        await Promise.all([listMemories(), getSettings(), getProgress()]);

      if (!active) return;

      const speechOk =
        isSpeechRecognitionSupported() && loadedSettings.aiMode !== "local";
      setSettings(loadedSettings);
      setMemories(loadedMemories);
      setSpeechRecognitionReady(speechOk);
      setInputMode(speechOk ? "voice" : "text");

      if (loadedMemories.length === 0) {
        setPhase("empty");
        return;
      }

      const ctx = makeAgentContext(loadedSettings);
      const built: ExerciseInstance[] = [];

      const ex1 = await designerAgent.run(
        {
          packId: "recuerdo-del-dia",
          candidates: loadedMemories,
          level: loadedProgress.level,
          useModelForOpening: false,
        },
        ctx,
      );
      if (ex1) built.push(ex1);

      const ex2 = await designerAgent.run(
        {
          packId: "quiz-de-hitos",
          candidates: loadedMemories,
          level: loadedProgress.level,
          excludeMemoryIds:
            ex1 && loadedMemories.length > 1 ? [ex1.memoryId] : [],
        },
        ctx,
      );
      if (ex2 && ex2.quiz) built.push(ex2);

      if (!active) return;

      if (built.length === 0) {
        setPhase("empty");
        return;
      }

      setExercises(built);
      setExerciseIndex(0);
      const first = built[0]!;
      updatePhotoForMemory(first.memoryId, loadedMemories);
      const openingTurn: ConversationTurn = {
        role: "companero",
        text: first.openingPrompt,
      };
      setTurns([openingTurn]);
      allTurnsRef.current = [
        {
          role: "companero",
          text: first.openingPrompt,
          at: new Date().toISOString(),
        },
      ];
      setTurnIndex(0);
      setSelectedQuizOption(null);
      setExerciseReadyToAdvance(false);
      setPhase("active");
    }

    void prepareSession();

    return () => {
      active = false;
      stopSpeaking();
      recognitionRef.current?.stop();
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
      if (favoriteUrlRef.current) URL.revokeObjectURL(favoriteUrlRef.current);
    };
  }, [makeAgentContext, updatePhotoForMemory]);

  function handleListen(text: string, idx: number) {
    if (speakingIndex === idx) {
      stopSpeaking();
      setSpeakingIndex(null);
      return;
    }
    setSpeakingIndex(idx);
    speakSpanish(text, () => setSpeakingIndex(null));
  }

  function handleMicClick() {
    if (listening) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setListening(false);
      return;
    }

    if (!settings?.voicePrivacyAccepted) {
      setShowVoicePrivacy(true);
      return;
    }

    startDictation();
  }

  function startDictation() {
    stopSpeaking();
    setListening(true);
    recognitionRef.current = startSpeechRecognition({
      onTranscript: (text) => {
        setDraftInput((prev) => (prev ? `${prev} ${text}` : text));
        setInputMode("text");
      },
      onEnd: () => {
        setListening(false);
        recognitionRef.current = null;
      },
    });
  }

  async function handleAcceptVoicePrivacyInSession() {
    const updated = await saveSettings({
      voiceIn: true,
      voicePrivacyAccepted: true,
    });
    setSettings(updated);
    setShowVoicePrivacy(false);
    startDictation();
  }

  async function persistAndGoToClose(stoppedByGuardian: boolean) {
    stopSpeaking();
    const session: Session = {
      id: sessionIdRef.current,
      startedAt: startedAtRef.current,
      endedAt: new Date().toISOString(),
      exercises: exerciseRecordsRef.current,
      turns: allTurnsRef.current,
      stoppedByGuardian,
    };
    await saveSession(session);
    if (!stoppedByGuardian) {
      router.push(`/sesion/cierre?id=${encodeURIComponent(session.id)}`);
    }
  }

  async function handleSendTurn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = draftInput.trim();
    if (!clean || !currentExercise || !settings || thinking) return;

    setDraftInput("");
    setThinking(true);
    setSoftenBanner(false);

    const userTurn: ConversationTurn = { role: "persona", text: clean };
    const nextHistory = [...turns, userTurn];
    setTurns(nextHistory);
    allTurnsRef.current.push({
      role: "persona",
      text: clean,
      at: new Date().toISOString(),
    });

    try {
      const ctx = makeAgentContext(settings);
      const result = await runOrchestratorTurn(
        {
          exercise: currentExercise,
          userMessage: clean,
          history: turns,
          turnIndex,
        },
        ctx,
      );

      if (result.guardianDecision === "detener") {
        setPhase("guardian_stop");
        await persistAndGoToClose(true);
        return;
      }

      if (result.guardianDecision === "suavizar") {
        setSoftenBanner(true);
      }

      const companionTurn: ConversationTurn = {
        role: "companero",
        text: result.message,
      };
      setTurns([...nextHistory, companionTurn]);
      allTurnsRef.current.push({
        role: "companero",
        text: result.message,
        at: new Date().toISOString(),
      });
      setTurnIndex((prev) => prev + 1);

      if (result.shouldCloseExercise) {
        exerciseRecordsRef.current.push({
          packId: currentExercise.packId,
          memoryId: currentExercise.memoryId,
          level: currentExercise.level,
        });
        setExerciseReadyToAdvance(true);
      }
    } finally {
      setThinking(false);
    }
  }

  function handleSelectQuizOption(option: string) {
    if (!currentExercise?.quiz || selectedQuizOption !== null) return;
    setSelectedQuizOption(option);
    const correct = option === currentExercise.quiz.correctAnswer;

    allTurnsRef.current.push(
      { role: "persona", text: option, at: new Date().toISOString() },
      {
        role: "companero",
        text: currentExercise.quiz.warmReveal,
        at: new Date().toISOString(),
      },
    );

    exerciseRecordsRef.current.push({
      packId: currentExercise.packId,
      memoryId: currentExercise.memoryId,
      level: currentExercise.level,
      correct,
    });
    setExerciseReadyToAdvance(true);
  }

  function getQuizOptionState(option: string): QuizOptionState {
    if (!currentExercise?.quiz || selectedQuizOption === null) return "idle";
    if (option === currentExercise.quiz.correctAnswer) return "correct";
    return "idle";
  }

  async function handleAdvance() {
    if (!currentExercise) return;

    const alreadyRecorded = exerciseRecordsRef.current.some(
      (r) =>
        r.packId === currentExercise.packId &&
        r.memoryId === currentExercise.memoryId,
    );
    if (!alreadyRecorded) {
      exerciseRecordsRef.current.push({
        packId: currentExercise.packId,
        memoryId: currentExercise.memoryId,
        level: currentExercise.level,
      });
    }

    const nextIdx = exerciseIndex + 1;
    if (nextIdx < exercises.length) {
      const nextEx = exercises[nextIdx]!;
      setExerciseIndex(nextIdx);
      updatePhotoForMemory(nextEx.memoryId, memories);
      setTurns([{ role: "companero", text: nextEx.openingPrompt }]);
      allTurnsRef.current.push({
        role: "companero",
        text: nextEx.openingPrompt,
        at: new Date().toISOString(),
      });
      setTurnIndex(0);
      setSelectedQuizOption(null);
      setExerciseReadyToAdvance(false);
      setSoftenBanner(false);
    } else {
      await persistAndGoToClose(false);
    }
  }

  async function handleSwitchToFavorite() {
    if (!settings || !currentExercise) return;
    const ctx = makeAgentContext(settings);
    const favEx = await designerAgent.run(
      {
        packId: "recuerdo-del-dia",
        candidates: memories,
        level: Math.max(1, currentExercise.level - 1),
        excludeMemoryIds: [currentExercise.memoryId],
        preferFavorite: true,
      },
      ctx,
    );
    if (!favEx) return;
    const nextList = [...exercises];
    nextList[exerciseIndex] = favEx;
    setExercises(nextList);
    updatePhotoForMemory(favEx.memoryId, memories);
    setTurns([{ role: "companero", text: favEx.openingPrompt }]);
    setTurnIndex(0);
    setSoftenBanner(false);
    setExerciseReadyToAdvance(false);
  }

  function handleOpenFavoriteFromPause() {
    const favorite = memories.find((m) => m.favorite) ?? memories[0];
    if (!favorite) {
      router.push("/baul");
      return;
    }
    if (favoriteUrlRef.current) {
      URL.revokeObjectURL(favoriteUrlRef.current);
    }
    const url = URL.createObjectURL(favorite.photo);
    favoriteUrlRef.current = url;
    setFavoritePhotoUrl(url);
    setFavoriteTitle(
      favorite.place || favorite.tags[0] || favorite.people.join(", ") || "",
    );
    setPhase("favorite_view");
  }

  if (phase === "preparing") {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-6">
        <OrbitalMotif state="preparing" size={150} label={t("session.preparing")} />
      </div>
    );
  }

  if (phase === "empty") {
    return (
      <div className="flex min-h-[70dvh] flex-col justify-center gap-6">
        <h1 className="m-0 text-[var(--text-title-size)] font-semibold leading-[var(--text-title-leading)] text-ink">
          {t("session.emptyVaultTitle")}
        </h1>
        <p className="m-0 text-[var(--text-body-size)] text-ink-2">
          {t("session.emptyVaultBody")}
        </p>
        <Link href="/baul/nuevo" className="no-underline">
          <PrimaryButton>{t("vault.addButton")}</PrimaryButton>
        </Link>
        <div>
          <Link href="/" className="no-underline">
            <SecondaryButton>{t("ui.backHome")}</SecondaryButton>
          </Link>
        </div>
      </div>
    );
  }

  /* Vista tranquila de foto favorita desde la Pausa (sin ejercicio) */
  if (phase === "favorite_view") {
    return (
      <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-8 pb-8">
        <div className="flex flex-col gap-6 pt-4">
          {favoritePhotoUrl && (
            <PhotoCard
              src={favoritePhotoUrl}
              alt={favoriteTitle || t("guardian.seeFavoritePhoto")}
              badge={favoriteTitle || undefined}
              sessionFrame={false}
            />
          )}
        </div>
        <Link href="/" className="no-underline">
          <SecondaryButton fullWidth>{t("guardian.backHome")}</SecondaryButton>
        </Link>
      </div>
    );
  }

  /* 3.8 Pausa del Guardián */
  if (phase === "guardian_stop") {
    const contact = settings?.trustedContact;
    const hasContact = Boolean(contact?.name?.trim() && contact?.phone?.trim());

    return (
      <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-8 pb-8">
        <div className="flex justify-center pt-4">
          <OrbitalMotif state="breathing" size={170} />
        </div>

        <section className="flex flex-col gap-4">
          <h1 className="m-0 text-[var(--text-display-size)] font-light leading-[var(--text-display-leading)] text-ink">
            {t("guardian.stopTitle")}
          </h1>
          <p className="m-0 text-[calc(22px*var(--text-scale))] leading-[calc(32px*var(--text-scale))] text-ink">
            {t("guardian.stopMessage")}
          </p>
        </section>

        <section className="flex flex-col items-center gap-3.5">
          <PrimaryButton onClick={handleOpenFavoriteFromPause}>
            {t("guardian.seeFavoritePhoto")}
          </PrimaryButton>

          {hasContact && contact ? (
            <a
              href={`tel:${contact.phone}`}
              className="w-full no-underline"
            >
              <SecondaryButton fullWidth>
                <Phone className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                <span>{t("guardian.callContact", { name: contact.name })}</span>
              </SecondaryButton>
            </a>
          ) : (
            <Link href="/ajustes#contacto" className="w-full no-underline">
              <SecondaryButton fullWidth>
                <Phone className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                <span>{t("guardian.callFamilyFallback")}</span>
              </SecondaryButton>
            </Link>
          )}

          <Link href="/" className="no-underline">
            <TertiaryAction>{t("guardian.endForToday")}</TertiaryAction>
          </Link>
        </section>
      </div>
    );
  }

  if (!currentExercise) return null;

  const isQuiz =
    currentExercise.packId === "quiz-de-hitos" && currentExercise.quiz;
  const photoBadge = getFactBadge(currentExercise);

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-6 pb-8">
      {/* Barra superior: X (56px) · Etiqueta píldora · contador 1 / 3 */}
      <header className="grid grid-cols-[56px_1fr_56px] items-center gap-2">
        <Link
          href="/"
          onClick={() => stopSpeaking()}
          aria-label={t("session.exit")}
          className="inline-flex h-14 w-14 items-center justify-center rounded-full text-ink no-underline hover:bg-surface-2"
        >
          <X className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </Link>

        <div className="flex justify-center">
          <PillTag>{currentExercise.packName}</PillTag>
        </div>

        <span className="text-right text-[calc(16px*var(--text-scale))] font-semibold text-ink">
          {t("session.stepCounter", {
            current: exerciseIndex + 1,
            total: exercises.length,
          })}
        </span>
      </header>

      {/* Foto (250 px, encuadre inteligente 12%, pastilla solo en Recuerdo del día) */}
      {photoUrl && (
        <PhotoCard
          src={photoUrl}
          alt={currentExercise.packName}
          badge={photoBadge}
          sessionFrame
        />
      )}

      {softenBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5"
        >
          <p className="m-0 text-[var(--text-body-size)] text-ink">
            {t("session.softenPrompt")}
          </p>
          <div className="flex flex-wrap gap-3">
            <SecondaryButton onClick={() => void handleSwitchToFavorite()}>
              {t("session.switchFavorite")}
            </SecondaryButton>
            <SecondaryButton onClick={() => void persistAndGoToClose(false)}>
              {t("guardian.endForToday")}
            </SecondaryButton>
          </div>
        </div>
      )}

      {/* 3.3 Quiz de hitos */}
      {isQuiz && currentExercise.quiz ? (
        <section className="flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-col gap-5">
            <h1 className="m-0 text-[calc(26px*var(--text-scale))] font-semibold leading-[calc(34px*var(--text-scale))] text-ink">
              {currentExercise.quiz.prompt}
            </h1>

            <div className="grid grid-cols-2 gap-3">
              {currentExercise.quiz.options.map((opt) => (
                <QuizOption
                  key={opt}
                  label={opt}
                  state={getQuizOptionState(opt)}
                  disabled={selectedQuizOption !== null}
                  onClick={() => handleSelectQuizOption(opt)}
                />
              ))}
            </div>

            {selectedQuizOption !== null && (
              <CompanionBubble
                speaking={speakingIndex === 1}
                onListen={() =>
                  handleListen(currentExercise.quiz!.warmReveal, 1)
                }
              >
                {selectedQuizOption === currentExercise.quiz.correctAnswer
                  ? t("session.quizCorrectPrefix")
                  : t("session.quizWarmPrefix")}
                <Highlight>{currentExercise.quiz.correctAnswer}</Highlight>.
              </CompanionBubble>
            )}
          </div>

          {exerciseReadyToAdvance && (
            <PrimaryButton onClick={() => void handleAdvance()}>
              {t("session.continueButton")}
            </PrimaryButton>
          )}
        </section>
      ) : (
        /* 3.2 Recuerdo del día */
        <section className="flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            {turns.map((turn, idx) =>
              turn.role === "companero" ? (
                <CompanionBubble
                  key={`${idx}-${turn.text.slice(0, 12)}`}
                  text={turn.text}
                  speaking={speakingIndex === idx}
                  onListen={() => handleListen(turn.text, idx)}
                />
              ) : (
                <PersonBubble
                  key={`${idx}-${turn.text.slice(0, 12)}`}
                  text={turn.text}
                />
              ),
            )}

            {thinking && (
              <div className="flex justify-center py-2">
                <OrbitalMotif
                  state="thinking"
                  size={76}
                  label={t("session.thinking")}
                />
              </div>
            )}
          </div>

          {exerciseReadyToAdvance ? (
            <PrimaryButton onClick={() => void handleAdvance()}>
              {t("session.continueButton")}
            </PrimaryButton>
          ) : (
            <div className="flex flex-col items-center gap-3 pt-2">
              {showVoicePrivacy && (
                <div className="flex w-full flex-col gap-4 rounded-[var(--radius-card)] border border-ink bg-surface p-5">
                  <p className="m-0 text-[var(--text-body-size)] text-ink">
                    {t("settings.voicePrivacyNotice")}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <SecondaryButton
                      onClick={() => void handleAcceptVoicePrivacyInSession()}
                    >
                      {t("settings.voicePrivacyAccept")}
                    </SecondaryButton>
                    <SecondaryButton
                      onClick={() => {
                        setShowVoicePrivacy(false);
                        setInputMode("text");
                      }}
                    >
                      {t("settings.voicePrivacyCancel")}
                    </SecondaryButton>
                  </div>
                </div>
              )}

              {inputMode === "voice" && speechRecognitionReady ? (
                <>
                  <MicButton
                    listening={listening}
                    onClick={handleMicClick}
                    disabled={thinking}
                    hideCaption
                  />
                  <div className="flex items-center gap-3 text-[calc(18px*var(--text-scale))] text-ink">
                    <span className="font-semibold">
                      {listening
                        ? t("ui.sampleListening")
                        : t("session.tapToSpeak")}
                    </span>
                    <span className="text-line" aria-hidden="true">
                      |
                    </span>
                    <TertiaryAction onClick={() => setInputMode("text")}>
                      {t("session.preferWrite")}
                    </TertiaryAction>
                  </div>
                </>
              ) : (
                <form
                  onSubmit={(e) => void handleSendTurn(e)}
                  className="flex w-full flex-col gap-3"
                >
                  <textarea
                    rows={2}
                    value={draftInput}
                    onChange={(e) => setDraftInput(e.target.value)}
                    placeholder={t("session.typePlaceholder")}
                    disabled={thinking}
                    className="min-h-14 w-full rounded-[var(--radius-card)] border-[1.5px] border-ink bg-surface px-5 py-3 text-[calc(20px*var(--text-scale))] leading-snug text-ink"
                  />
                  <PrimaryButton
                    type="submit"
                    disabled={thinking || draftInput.trim().length === 0}
                  >
                    <Send
                      className="h-5 w-5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>{t("session.send")}</span>
                  </PrimaryButton>

                  {speechRecognitionReady && (
                    <div className="flex justify-center">
                      <TertiaryAction onClick={() => setInputMode("voice")}>
                        {t("session.preferSpeak")}
                      </TertiaryAction>
                    </div>
                  )}
                </form>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
