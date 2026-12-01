"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  Mic,
  Square,
  X,
} from "lucide-react";
import { t } from "@/i18n";
import {
  isSpeechRecognitionSupported,
  startSpeechRecognition,
  type SpeechRecognitionController,
} from "@/lib/speech";
import {
  addMemory,
  getSettings,
  listMemories,
  resizeMemoryPhoto,
  type ResizedPhotoResult,
} from "@/store";
import {
  OrbitalMotif,
  PrimaryButton,
  SecondaryButton,
  TertiaryAction,
} from "@/ui";

function NewMemoryFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSetupFlow = searchParams.get("setup") === "1";
  const initialBy =
    searchParams.get("by") === "persona" ? "persona" : "familiar";

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionController | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [vaultCount, setVaultCount] = useState(0);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [resized, setResized] = useState<ResizedPhotoResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Pastillas de personas
  const [peopleList, setPeopleList] = useState<string[]>([]);
  const [addingPerson, setAddingPerson] = useState(false);
  const [personDraft, setPersonDraft] = useState("");

  const [place, setPlace] = useState("");
  const [yearText, setYearText] = useState("");
  const [approxDate, setApproxDate] = useState(true);
  const [note, setNote] = useState("");
  const [listeningNote, setListeningNote] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
    void Promise.all([getSettings(), listMemories()]).then(([s, mems]) => {
      setDisplayName(s.displayName.trim());
      setVaultCount(mems.length);
    });
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setErrorMessage(null);
    setSavedNotice(null);
    setProcessingPhoto(true);
    try {
      const result = await resizeMemoryPhoto(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const nextUrl = URL.createObjectURL(result.photo);
      setResized(result);
      setPreviewUrl(nextUrl);
    } catch {
      setErrorMessage(t("vault.photoLoadError"));
    } finally {
      setProcessingPhoto(false);
    }
  }

  function handleAddPerson() {
    const parts = personDraft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      setPeopleList((prev) => Array.from(new Set([...prev, ...parts])));
    }
    setPersonDraft("");
    setAddingPerson(false);
  }

  function handleRemovePerson(nameToRemove: string) {
    setPeopleList((prev) => prev.filter((p) => p !== nameToRemove));
  }

  function handleToggleNoteMic() {
    if (listeningNote) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setListeningNote(false);
      return;
    }
    if (!speechSupported) return;
    setListeningNote(true);
    recognitionRef.current = startSpeechRecognition({
      onTranscript: (text) => {
        setNote((prev) => (prev ? `${prev} ${text}` : text));
      },
      onEnd: () => {
        setListeningNote(false);
        recognitionRef.current = null;
      },
    });
  }

  async function saveCurrentMemory(addAnother: boolean) {
    setErrorMessage(null);
    setSavedNotice(null);

    if (!resized) {
      setErrorMessage(t("vault.missingPhotoError"));
      return;
    }

    // Si quedó texto en el campo de persona sin confirmar, lo sumamos automáticamente
    const pendingPeople = personDraft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const finalPeople = Array.from(new Set([...peopleList, ...pendingPeople]));

    setSaving(true);
    try {
      const parsedYear = Number.parseInt(yearText.trim(), 10);
      const date =
        Number.isFinite(parsedYear) && parsedYear > 1850 && parsedYear <= 2100
          ? { year: parsedYear, approx: approxDate }
          : undefined;

      await addMemory({
        photo: resized.photo,
        thumb: resized.thumb,
        people: finalPeople,
        place: place.trim() || undefined,
        date,
        note: note.trim() || undefined,
        tags: [],
        addedBy: initialBy,
      });

      if (addAnother) {
        const nextCount = vaultCount + 1;
        setVaultCount(nextCount);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setResized(null);
        setPreviewUrl(null);
        setPeopleList([]);
        setPersonDraft("");
        setAddingPerson(false);
        setPlace("");
        setYearText("");
        setNote("");
        setSavedNotice(t("vault.savedAddAnotherNotice", { count: nextCount }));
        setSaving(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        router.push("/baul");
      }
    } catch {
      setErrorMessage(t("vault.saveError"));
      setSaving(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await saveCurrentMemory(false);
  }

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-6 pb-12">
      <div className="flex flex-col gap-6">
        {/* 3.7 Barra: flecha de volver · "Nuevo recuerdo" */}
        <header className="flex items-center gap-2">
          <Link
            href="/baul"
            aria-label={t("vault.backToVault")}
            className="inline-flex h-14 w-14 -ml-3 items-center justify-center rounded-full text-ink no-underline hover:bg-surface-2"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
          </Link>
          <h1 className="m-0 text-[calc(26px*var(--text-scale))] font-semibold leading-[calc(34px*var(--text-scale))] text-ink">
            {t("vault.newTitle")}
          </h1>
        </header>

        {isSetupFlow && (
          <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <p className="m-0 text-[var(--text-support-size)] font-semibold text-ink">
              {t("vault.setupCounter", { count: vaultCount })}
            </p>
            {vaultCount >= 1 && (
              <Link href="/" className="no-underline">
                <SecondaryButton fullWidth>
                  <CheckCircle2
                    className="h-5 w-5"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>
                    {displayName
                      ? t("vault.handOffButton", { name: displayName })
                      : t("vault.handOffButtonDefault")}
                  </span>
                </SecondaryButton>
              </Link>
            )}
          </div>
        )}

        {savedNotice && (
          <p
            role="status"
            aria-live="polite"
            className="m-0 rounded-[var(--radius-card)] bg-highlight-soft px-5 py-4 text-[var(--text-body-size)] font-medium text-ink"
          >
            {savedNotice}
          </p>
        )}

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-6"
        >
          {/* Miniatura 132 x 104 px junto al texto explicativo */}
          <div className="flex items-center gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
              aria-label={t("vault.fieldPhoto")}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={processingPhoto}
              className="relative flex h-[104px] w-[132px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[20px] border-[1.5px] border-dashed border-ink bg-surface text-ink transition-colors duration-[var(--duration-fast)] hover:bg-surface-2"
            >
              {previewUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewUrl}
                  alt={t("vault.photoPreviewAlt")}
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <Camera className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-[14px] font-semibold">
                    {processingPhoto
                      ? t("vault.processingPhoto")
                      : t("vault.choosePhoto")}
                  </span>
                </>
              )}
            </button>

            <p className="m-0 text-[calc(17px*var(--text-scale))] leading-[calc(24px*var(--text-scale))] text-ink-2">
              {t("vault.photoHelperPrefix")}
              <strong className="font-bold text-ink">
                {t("vault.photoHelperBold")}
              </strong>
              {t("vault.photoHelperSuffix")}
            </p>
          </div>

          {/* ¿Quiénes están? — pastillas negras + pastilla punteada "+ Sumar persona" */}
          <div className="flex flex-col gap-3">
            <span className="text-[calc(18px*var(--text-scale))] font-bold text-ink">
              {t("vault.fieldPeople")}
            </span>

            <div className="flex flex-wrap items-center gap-2.5">
              {peopleList.map((person) => (
                <span
                  key={person}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-4 py-2 text-[calc(17px*var(--text-scale))] font-semibold text-surface"
                >
                  <span>{person}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePerson(person)}
                    aria-label={t("vault.removePersonAria", { name: person })}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-transparent text-surface hover:opacity-75"
                  >
                    <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                </span>
              ))}

              {!addingPerson && (
                <button
                  type="button"
                  onClick={() => setAddingPerson(true)}
                  className="inline-flex min-h-14 cursor-pointer items-center rounded-full border-[1.5px] border-dashed border-ink bg-transparent px-5 py-2.5 text-[calc(18px*var(--text-scale))] font-semibold text-ink hover:bg-surface"
                >
                  {t("vault.addPersonPill")}
                </button>
              )}
            </div>

            {addingPerson && (
              <div className="flex items-center gap-2.5">
                <input
                  type="text"
                  autoFocus
                  value={personDraft}
                  onChange={(e) => setPersonDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddPerson();
                    }
                  }}
                  placeholder={t("vault.addPersonPlaceholder")}
                  aria-label={t("vault.fieldPeople")}
                  className="h-14 flex-1 rounded-[16px] border-[1.5px] border-ink bg-surface px-4 text-[calc(20px*var(--text-scale))] text-ink"
                />
                <SecondaryButton onClick={handleAddPerson}>
                  {t("vault.addPersonConfirm")}
                </SecondaryButton>
              </div>
            )}
          </div>

          {/* ¿Dónde fue? */}
          <label className="flex flex-col gap-2">
            <span className="text-[calc(18px*var(--text-scale))] font-bold text-ink">
              {t("vault.fieldPlace")}
            </span>
            <input
              type="text"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder={t("vault.fieldPlacePlaceholder")}
              className="h-14 w-full rounded-[16px] border-[1.5px] border-ink bg-surface px-4 text-[calc(20px*var(--text-scale))] text-ink"
            />
          </label>

          {/* ¿Cuándo, más o menos? — campo corto + checkbox "Año aproximado" */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="memory-year-input"
              className="text-[calc(18px*var(--text-scale))] font-bold text-ink"
            >
              {t("vault.fieldDate")}
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <input
                id="memory-year-input"
                type="number"
                inputMode="numeric"
                min={1900}
                max={2030}
                value={yearText}
                onChange={(e) => setYearText(e.target.value)}
                placeholder={t("vault.fieldYearPlaceholder")}
                className="h-14 w-32 rounded-[16px] border-[1.5px] border-ink bg-surface px-4 text-[calc(20px*var(--text-scale))] text-ink"
              />

              <label className="inline-flex min-h-14 cursor-pointer items-center gap-3 text-[calc(18px*var(--text-scale))] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={approxDate}
                  onChange={(e) => setApproxDate(e.target.checked)}
                  className="h-6 w-6 accent-ink"
                />
                <span>{t("vault.fieldApprox")}</span>
              </label>
            </div>
          </div>

          {/* ¿Algo para contar? — campo de texto + botón micrófono 56 px */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="memory-note-input"
              className="text-[calc(18px*var(--text-scale))] font-bold text-ink"
            >
              {t("vault.fieldNote")}
            </label>
            <div className="flex items-center gap-3">
              <input
                id="memory-note-input"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("vault.fieldNotePlaceholder")}
                className="h-14 flex-1 rounded-[16px] border-[1.5px] border-ink bg-surface px-4 text-[calc(20px*var(--text-scale))] text-ink"
              />
              <button
                type="button"
                onClick={handleToggleNoteMic}
                disabled={!speechSupported}
                aria-pressed={listeningNote}
                aria-label={t("session.speak")}
                className={`flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-surface transition-opacity duration-[var(--duration-fast)] disabled:cursor-not-allowed disabled:opacity-40 ${
                  listeningNote ? "ring-2 ring-highlight ring-offset-2" : ""
                }`}
              >
                {listeningNote ? (
                  <Square className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Mic className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="m-0 rounded-[var(--radius-card)] border border-danger bg-surface px-5 py-4 text-[var(--text-body-size)] font-medium text-danger"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex flex-col items-center gap-2 pt-2">
            <PrimaryButton type="submit" disabled={saving || processingPhoto}>
              {saving ? t("vault.saving") : t("vault.saveButton")}
            </PrimaryButton>

            <TertiaryAction
              disabled={saving || processingPhoto}
              onClick={() => void saveCurrentMemory(true)}
            >
              {t("vault.saveAndAddAnother")}
            </TertiaryAction>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function NewMemoryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60dvh] items-center justify-center">
          <OrbitalMotif state="preparing" size={110} />
        </div>
      }
    >
      <NewMemoryFormContent />
    </Suspense>
  );
}
