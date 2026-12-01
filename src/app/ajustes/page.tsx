"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Trash2, Upload } from "lucide-react";
import { AiModeSelector } from "@/components/AiModeSelector";
import { t } from "@/i18n";
import { isSpeechRecognitionSupported } from "@/lib/speech";
import {
  DEFAULT_SETTINGS,
  deleteAllLocalData,
  exportVaultBlob,
  getSettings,
  importVaultBlob,
  listAgentLogs,
  saveSettings,
  type AgentLogEntry,
  type Settings,
} from "@/store";
import { SecondaryButton } from "@/ui";

const TEXT_SCALES: Array<{ value: 1 | 1.15 | 1.3; labelKey: "ui.scaleNormal" | "ui.scaleLarge" | "ui.scaleMax" }> = [
  { value: 1, labelKey: "ui.scaleNormal" },
  { value: 1.15, labelKey: "ui.scaleLarge" },
  { value: 1.3, labelKey: "ui.scaleMax" },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [showVoicePrivacy, setShowVoicePrivacy] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [logs, setLogs] = useState<AgentLogEntry[]>([]);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
    void Promise.all([getSettings(), listAgentLogs(40)]).then(([s, entries]) => {
      setSettings(s);
      setContactName(s.trustedContact?.name ?? "");
      setContactPhone(s.trustedContact?.phone ?? "");
      setLogs(entries);
    });
  }, []);

  async function handleTextScaleChange(scale: 1 | 1.15 | 1.3) {
    document.documentElement.style.setProperty("--text-scale", String(scale));
    const updated = await saveSettings({ textScale: scale });
    setSettings(updated);
  }

  async function handleToggleVoiceOut() {
    const updated = await saveSettings({ voiceOut: !settings.voiceOut });
    setSettings(updated);
  }

  async function handleToggleVoiceIn() {
    if (settings.voiceIn) {
      const updated = await saveSettings({ voiceIn: false });
      setSettings(updated);
      setShowVoicePrivacy(false);
      return;
    }

    if (!settings.voicePrivacyAccepted) {
      setShowVoicePrivacy(true);
      return;
    }

    const updated = await saveSettings({ voiceIn: true });
    setSettings(updated);
  }

  async function handleAcceptVoicePrivacy() {
    const updated = await saveSettings({
      voiceIn: true,
      voicePrivacyAccepted: true,
    });
    setSettings(updated);
    setShowVoicePrivacy(false);
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = contactName.trim();
    const cleanPhone = contactPhone.trim();

    const updated = await saveSettings({
      displayName: settings.displayName.trim(),
      reminderTime: settings.reminderTime?.trim() || undefined,
      trustedContact:
        cleanName && cleanPhone
          ? { name: cleanName, phone: cleanPhone }
          : undefined,
    });
    setSettings(updated);
    setStatusMessage(t("settings.preferencesSaved"));
  }

  async function handleExport() {
    const blob = await exportVaultBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `memor-ia-baul-${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMessage(t("vault.exportSuccess"));
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const count = await importVaultBlob(file);
      setStatusMessage(t("vault.importSuccess", { count }));
    } catch {
      setStatusMessage(t("vault.importError"));
    }
  }

  async function handleDeleteAllConfirmed() {
    await deleteAllLocalData();
    setDeleteStep(0);
    setSettings(DEFAULT_SETTINGS);
    setContactName("");
    setContactPhone("");
    setLogs([]);
    document.documentElement.style.setProperty("--text-scale", "1");
    setStatusMessage(t("vault.deleteAllDone"));
  }

  return (
    <div className="flex flex-col gap-10 pb-20">
      <header className="flex flex-col gap-4 border-b border-line pb-6">
        <Link
          href="/"
          className="inline-flex min-h-14 w-fit items-center gap-2 text-[var(--text-support-size)] font-semibold text-ink no-underline hover:underline"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          <span>{t("ui.backHome")}</span>
        </Link>

        <h1 className="m-0 text-[var(--text-title-size)] font-semibold leading-[var(--text-title-leading)] text-ink">
          {t("settings.title")}
        </h1>
        <p className="m-0 text-[var(--text-support-size)] text-ink-2">
          {t("settings.subtitle")}
        </p>
      </header>

      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="m-0 rounded-[var(--radius-card)] bg-highlight-soft px-5 py-4 text-[var(--text-body-size)] font-medium text-ink"
        >
          {statusMessage}
        </p>
      )}

      {/* Tamaño de letra */}
      <section className="flex flex-col gap-4 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("settings.textSize")}
        </h2>
        <div className="flex flex-wrap gap-3" role="group" aria-label={t("settings.textSize")}>
          {TEXT_SCALES.map(({ value, labelKey }) => {
            const active = settings.textScale === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => void handleTextScaleChange(value)}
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
      </section>

      {/* Voz */}
      <section className="flex flex-col gap-4 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("settings.voice")}
        </h2>

        <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface px-5 py-4">
          <span className="text-[var(--text-body-size)] text-ink">
            {t("settings.voiceOutLabel")}
          </span>
          <input
            type="checkbox"
            checked={settings.voiceOut}
            onChange={() => void handleToggleVoiceOut()}
            className="h-6 w-6 shrink-0 accent-ink"
          />
        </label>

        {speechSupported ? (
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface px-5 py-4">
            <span className="text-[var(--text-body-size)] text-ink">
              {t("settings.voiceInLabel")}
            </span>
            <input
              type="checkbox"
              checked={settings.voiceIn}
              onChange={() => void handleToggleVoiceIn()}
              className="h-6 w-6 shrink-0 accent-ink"
            />
          </label>
        ) : (
          <p className="m-0 text-[var(--text-support-size)] text-ink-2">
            {t("settings.voiceUnsupported")}
          </p>
        )}

        {showVoicePrivacy && (
          <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-ink bg-surface p-5">
            <p className="m-0 text-[var(--text-body-size)] text-ink">
              {t("settings.voicePrivacyNotice")}
            </p>
            <div className="flex flex-wrap gap-3">
              <SecondaryButton onClick={() => void handleAcceptVoicePrivacy()}>
                {t("settings.voicePrivacyAccept")}
              </SecondaryButton>
              <SecondaryButton onClick={() => setShowVoicePrivacy(false)}>
                {t("settings.voicePrivacyCancel")}
              </SecondaryButton>
            </div>
          </div>
        )}
      </section>

      {/* Perfil, recordatorio y contacto de confianza */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="flex flex-col gap-6 border-b border-line pb-8"
      >
        <label className="flex flex-col gap-2">
          <span className="text-[var(--text-body-size)] font-semibold text-ink">
            {t("settings.nameLabel")}
          </span>
          <input
            type="text"
            value={settings.displayName}
            onChange={(e) =>
              setSettings((prev) => ({ ...prev, displayName: e.target.value }))
            }
            placeholder={t("onboarding.step3Placeholder")}
            className="min-h-14 w-full rounded-[var(--radius-card)] border border-line bg-surface px-5 py-3 text-[var(--text-body-size)] text-ink"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[var(--text-body-size)] font-semibold text-ink">
            {t("settings.reminderLabel")}
          </span>
          <input
            type="time"
            value={settings.reminderTime ?? ""}
            onChange={(e) =>
              setSettings((prev) => ({ ...prev, reminderTime: e.target.value }))
            }
            className="min-h-14 w-full rounded-[var(--radius-card)] border border-line bg-surface px-5 py-3 text-[var(--text-body-size)] text-ink"
          />
        </label>

        <div id="contacto" className="flex flex-col gap-3">
          <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
            {t("settings.trustedContact")}
          </h2>
          <p className="m-0 text-[var(--text-support-size)] text-ink-2">
            {t("settings.trustedContactHint")}
          </p>

          <label className="flex flex-col gap-2">
            <span className="text-[var(--text-support-size)] font-semibold text-ink">
              {t("settings.contactNameLabel")}
            </span>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder={t("settings.contactNamePlaceholder")}
              className="min-h-14 w-full rounded-[var(--radius-card)] border border-line bg-surface px-5 py-3 text-[var(--text-body-size)] text-ink"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-[var(--text-support-size)] font-semibold text-ink">
              {t("settings.contactPhoneLabel")}
            </span>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder={t("settings.contactPhonePlaceholder")}
              className="min-h-14 w-full rounded-[var(--radius-card)] border border-line bg-surface px-5 py-3 text-[var(--text-body-size)] text-ink"
            />
          </label>
        </div>

        <div>
          <SecondaryButton type="submit">
            {t("settings.savePreferences")}
          </SecondaryButton>
        </div>
      </form>

      {/* Modo de inteligencia artificial */}
      <section className="flex flex-col gap-4 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("settings.aiMode")}
        </h2>
        <AiModeSelector />
      </section>

      {/* Respaldo y borrar todo */}
      <section className="flex flex-col gap-5 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("vault.backupSection")}
        </h2>

        <div className="flex flex-wrap gap-3">
          <SecondaryButton onClick={() => void handleExport()}>
            <Download className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{t("settings.exportVault")}</span>
          </SecondaryButton>

          <SecondaryButton onClick={() => importRef.current?.click()}>
            <Upload className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{t("settings.importVault")}</span>
          </SecondaryButton>

          <input
            ref={importRef}
            type="file"
            accept=".zip,application/zip"
            onChange={(e) => void handleImport(e)}
            className="sr-only"
            aria-label={t("settings.importVault")}
          />
        </div>

        {deleteStep === 0 && (
          <div>
            <SecondaryButton variant="danger" onClick={() => setDeleteStep(1)}>
              <Trash2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              <span>{t("settings.deleteAll")}</span>
            </SecondaryButton>
          </div>
        )}

        {deleteStep === 1 && (
          <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-danger bg-surface p-5">
            <p className="m-0 text-[var(--text-body-size)] text-ink">
              {t("vault.deleteAllStep1")}
            </p>
            <div className="flex flex-wrap gap-3">
              <SecondaryButton variant="danger" onClick={() => setDeleteStep(2)}>
                {t("onboarding.next")}
              </SecondaryButton>
              <SecondaryButton onClick={() => setDeleteStep(0)}>
                {t("vault.deleteAllCancel")}
              </SecondaryButton>
            </div>
          </div>
        )}

        {deleteStep === 2 && (
          <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border-2 border-danger bg-surface p-5">
            <p className="m-0 text-[var(--text-body-size)] font-semibold text-danger">
              {t("vault.deleteAllStep2")}
            </p>
            <div className="flex flex-wrap gap-3">
              <SecondaryButton
                variant="danger"
                onClick={() => void handleDeleteAllConfirmed()}
              >
                {t("vault.deleteAllConfirm")}
              </SecondaryButton>
              <SecondaryButton onClick={() => setDeleteStep(0)}>
                {t("vault.deleteAllCancel")}
              </SecondaryButton>
            </div>
          </div>
        )}
      </section>

      {/* Registro local de auditoría: Qué hizo la app */}
      <section className="flex flex-col gap-4">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("settings.activityLog")}
        </h2>
        <p className="m-0 text-[var(--text-support-size)] text-ink-2">
          {t("settings.activityLogHint")}
        </p>

        {logs.length === 0 ? (
          <p className="m-0 text-[var(--text-support-size)] text-ink-2">
            {t("settings.activityLogEmpty")}
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {logs.map((entry, idx) => (
              <li
                key={entry.id ?? idx}
                className="rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3 text-[var(--text-support-size)] text-ink"
              >
                <div className="flex items-center justify-between gap-2 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.06em] text-ink-2">
                  <span>
                    {entry.agent} · {entry.action}
                  </span>
                  <span>{entry.at.slice(11, 19)}</span>
                </div>
                <p className="m-0 pt-1 text-ink">{entry.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

