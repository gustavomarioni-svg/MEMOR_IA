"use client";

import { useEffect, useState } from "react";
import { Check, Cloud, Cpu, KeyRound } from "lucide-react";
import { t } from "@/i18n";
import {
  detectWebGpu,
  getConfiguredLocalModelId,
  isLocalModelLoaded,
  preloadLocalModel,
  type LocalModelProgress,
} from "@/model";
import { getSettings, saveSettings, type AiMode } from "@/store";
import { Highlight, OrbitalMotif, PrimaryButton, SecondaryButton } from "@/ui";

interface AiModeSelectorProps {
  onSaved?: (mode: AiMode) => void;
}

export function AiModeSelector({ onSaved }: AiModeSelectorProps) {
  const [selectedMode, setSelectedMode] = useState<AiMode>("patrocinada");
  const [webgpuSupported, setWebgpuSupported] = useState<boolean | null>(null);
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [customApiKey, setCustomApiKey] = useState("");
  const [customModel, setCustomModel] = useState("");
  const [downloadProgress, setDownloadProgress] =
    useState<LocalModelProgress | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [localReady, setLocalReady] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const localModelId = getConfiguredLocalModelId();

  useEffect(() => {
    let mounted = true;
    async function init() {
      const [settings, gpu] = await Promise.all([
        getSettings(),
        detectWebGpu(),
      ]);
      if (!mounted) return;
      setWebgpuSupported(gpu.supported);
      setSelectedMode(settings.aiMode);
      setCustomBaseUrl(settings.customEndpoint?.baseUrl ?? "");
      setCustomApiKey(settings.customEndpoint?.apiKey ?? "");
      setCustomModel(settings.customEndpoint?.model ?? "");
      setLocalReady(isLocalModelLoaded());
    }
    void init();
    return () => {
      mounted = false;
    };
  }, []);

  async function handlePreloadLocal() {
    setDownloading(true);
    setSavedNotice(null);
    try {
      await preloadLocalModel((progress) => {
        setDownloadProgress(progress);
      });
      setLocalReady(true);
    } catch {
      setDownloadProgress(null);
    } finally {
      setDownloading(false);
    }
  }

  async function handleSave() {
    setSavedNotice(null);
    await saveSettings({
      aiMode: selectedMode,
      customEndpoint:
        selectedMode === "propia"
          ? {
              baseUrl: customBaseUrl.trim(),
              apiKey: customApiKey.trim(),
              model: customModel.trim(),
            }
          : undefined,
    });
    setSavedNotice(t("model.savedNotice"));
    onSaved?.(selectedMode);
  }

  const options: Array<{
    id: AiMode;
    title: string;
    privacy: string;
    extra?: string;
    Icon: typeof Cpu;
    disabled?: boolean;
  }> = [
    {
      id: "local",
      title: t("model.localTitle"),
      privacy: t("model.localPrivacy"),
      extra:
        webgpuSupported === false
          ? t("model.localUnavailable")
          : t("model.localDownloadNote"),
      Icon: Cpu,
      disabled: webgpuSupported === false,
    },
    {
      id: "patrocinada",
      title: t("model.sponsoredTitle"),
      privacy: t("model.sponsoredPrivacy"),
      extra: t("model.sponsoredLimitNote"),
      Icon: Cloud,
    },
    {
      id: "propia",
      title: t("model.customTitle"),
      privacy: t("model.customPrivacy"),
      Icon: KeyRound,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Estado de detección WebGPU */}
      <div
        role="status"
        aria-live="polite"
        className="rounded-[var(--radius-card)] border border-line bg-surface px-5 py-4"
      >
        {webgpuSupported === null ? (
          <div className="flex items-center gap-4">
            <OrbitalMotif state="preparing" size={44} />
            <span className="text-[var(--text-support-size)] text-ink-2">
              {t("model.detecting")}
            </span>
          </div>
        ) : (
          <p className="m-0 text-[var(--text-support-size)] leading-[var(--text-support-leading)] text-ink">
            {webgpuSupported ? (
              <Highlight className="font-semibold">
                {t("model.webgpuSupported")}
              </Highlight>
            ) : (
              t("model.webgpuUnsupported")
            )}
          </p>
        )}
      </div>

      {/* Tarjetas de los 3 proveedores */}
      <div className="flex flex-col gap-4" role="radiogroup" aria-label={t("settings.aiMode")}>
        {options.map(({ id, title, privacy, extra, Icon, disabled }) => {
          const isSelected = selectedMode === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => {
                setSelectedMode(id);
                setSavedNotice(null);
              }}
              className={`flex w-full cursor-pointer flex-col gap-3 rounded-[var(--radius-card)] border-[1.5px] p-5 text-left transition-colors duration-[var(--duration-fast)] disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected
                  ? "border-ink bg-surface"
                  : "border-line bg-paper hover:border-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Icon className="h-6 w-6 shrink-0 text-ink" strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-[var(--text-body-size)] font-semibold text-ink">
                    {title}
                  </span>
                </div>
                {isSelected && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-highlight-soft px-3 py-1 text-[var(--text-label-size)] font-semibold text-ink">
                    <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>{t("model.activeBadge")}</span>
                  </span>
                )}
              </div>

              <p className="m-0 text-[var(--text-support-size)] leading-[var(--text-support-leading)] text-ink">
                {privacy}
              </p>

              {extra && (
                <p className="m-0 text-[var(--text-support-size)] leading-[var(--text-support-leading)] text-ink-2">
                  {extra}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Detalle y descarga de modelo local */}
      {selectedMode === "local" && webgpuSupported && (
        <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <p className="m-0 text-[var(--text-support-size)] text-ink-2">
            {t("model.localModelLabel", { model: localModelId })}
          </p>

          {localReady ? (
            <p className="m-0 rounded-[var(--radius-card)] bg-highlight-soft px-4 py-3 text-[var(--text-support-size)] font-semibold text-ink">
              {t("model.localReady")}
            </p>
          ) : (
            <SecondaryButton
              onClick={() => void handlePreloadLocal()}
              disabled={downloading}
              fullWidth
            >
              {downloading && downloadProgress
                ? `${Math.round(downloadProgress.progress * 100)}%`
                : t("model.localDownloadButton")}
            </SecondaryButton>
          )}
        </div>
      )}

      {/* Formulario de proveedor propio */}
      {selectedMode === "propia" && (
        <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <label className="flex flex-col gap-2">
            <span className="text-[var(--text-support-size)] font-semibold text-ink">
              {t("model.customBaseUrl")}
            </span>
            <input
              type="url"
              value={customBaseUrl}
              onChange={(e) => setCustomBaseUrl(e.target.value)}
              placeholder={t("model.customBaseUrlPlaceholder")}
              className="min-h-14 w-full rounded-[var(--radius-card)] border border-line bg-paper px-4 py-3 text-[var(--text-body-size)] text-ink"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-[var(--text-support-size)] font-semibold text-ink">
              {t("model.customApiKey")}
            </span>
            <input
              type="password"
              value={customApiKey}
              onChange={(e) => setCustomApiKey(e.target.value)}
              placeholder={t("model.customApiKeyPlaceholder")}
              className="min-h-14 w-full rounded-[var(--radius-card)] border border-line bg-paper px-4 py-3 text-[var(--text-body-size)] text-ink"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-[var(--text-support-size)] font-semibold text-ink">
              {t("model.customModel")}
            </span>
            <input
              type="text"
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              placeholder={t("model.customModelPlaceholder")}
              className="min-h-14 w-full rounded-[var(--radius-card)] border border-line bg-paper px-4 py-3 text-[var(--text-body-size)] text-ink"
            />
          </label>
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

      <PrimaryButton onClick={() => void handleSave()}>
        {t("model.saveButton")}
      </PrimaryButton>
    </div>
  );
}

