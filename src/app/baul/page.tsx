"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Heart, Plus, Trash2, Upload } from "lucide-react";
import { t } from "@/i18n";
import {
  clearDemoMemories,
  deleteAllLocalData,
  deleteMemory,
  exportVaultBlob,
  importVaultBlob,
  listMemories,
  toggleFavoriteMemory,
  type Memory,
} from "@/store";
import {
  BottomNav,
  Highlight,
  OrbitalMotif,
  PrimaryButton,
  SecondaryButton,
  SignatureLine,
  TertiaryAction,
} from "@/ui";

interface MemoryWithUrl {
  memory: Memory;
  thumbUrl: string;
}

function getCardTitle(memory: Memory): string {
  if (memory.place && memory.date?.year) {
    return `${memory.place}, ${memory.date.year}`;
  }
  if (memory.place) return memory.place;
  if (memory.tags[0]) return memory.tags[0];
  return t("vault.noDataYet");
}

function getCardSubtitle(memory: Memory): string {
  if (memory.people.length > 0) return memory.people.join(", ");
  if (memory.note) return memory.note;
  return "";
}

export default function VaultPage() {
  const [items, setItems] = useState<MemoryWithUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [manageMode, setManageMode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const urlsRef = useRef<string[]>([]);

  const revokeAllUrls = useCallback(() => {
    for (const url of urlsRef.current) {
      URL.revokeObjectURL(url);
    }
    urlsRef.current = [];
  }, []);

  const loadMemories = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listMemories();
      revokeAllUrls();
      const mapped = rows.map((memory) => {
        const thumbUrl = URL.createObjectURL(memory.thumb);
        urlsRef.current.push(thumbUrl);
        return { memory, thumbUrl };
      });
      setItems(mapped);
    } finally {
      setLoading(false);
    }
  }, [revokeAllUrls]);

  useEffect(() => {
    void loadMemories();
    return () => {
      revokeAllUrls();
    };
  }, [loadMemories, revokeAllUrls]);

  async function handleToggleFavorite(id: string) {
    await toggleFavoriteMemory(id);
    await loadMemories();
  }

  async function handleDeleteOne(id: string) {
    await deleteMemory(id);
    await loadMemories();
  }

  async function handleClearDemo() {
    await clearDemoMemories();
    await loadMemories();
    setStatusMessage(t("vault.clearDemoDone"));
  }

  async function handleExport() {
    setStatusMessage(null);
    const blob = await exportVaultBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `memor-ia-baul-${stamp}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMessage(t("vault.exportSuccess"));
  }

  async function handleImportChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatusMessage(null);
    try {
      const count = await importVaultBlob(file);
      await loadMemories();
      setStatusMessage(t("vault.importSuccess", { count }));
    } catch {
      setStatusMessage(t("vault.importError"));
    }
  }

  async function handleDeleteAllConfirmed() {
    await deleteAllLocalData();
    setDeleteStep(0);
    setManageMode(false);
    await loadMemories();
    setStatusMessage(t("vault.deleteAllDone"));
  }

  const countText =
    items.length === 1
      ? t("vault.countSingle")
      : t("vault.countMany", { count: items.length });

  const hasDemoItems = items.some((item) => item.memory.isDemo);

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-6 pb-28">
      <div className="flex flex-col gap-6">
        {/* 3.6 Encabezado + línea verde */}
        <header className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <h1 className="m-0 text-[calc(34px*var(--text-scale))] font-light leading-[calc(40px*var(--text-scale))] text-ink">
              {t("vault.title")}
            </h1>
            {!loading && (
              <span className="text-[calc(17px*var(--text-scale))] font-semibold text-ink-2">
                {countText}
              </span>
            )}
          </div>
          <SignatureLine />
        </header>

        {manageMode && (
          <p
            role="status"
            className="m-0 rounded-[var(--radius-card)] border border-ink bg-surface px-5 py-4 text-[var(--text-support-size)] font-medium text-ink"
          >
            {t("vault.manageModeBanner")}
          </p>
        )}

        {statusMessage && (
          <p
            role="status"
            aria-live="polite"
            className="m-0 rounded-[var(--radius-card)] bg-highlight-soft px-5 py-4 text-[var(--text-body-size)] font-medium text-ink"
          >
            {statusMessage}
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <OrbitalMotif state="preparing" size={110} />
          </div>
        ) : items.length === 0 ? (
          <section className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface px-6 py-8">
            <p className="m-0 text-[var(--text-prompt-size)] font-semibold leading-[var(--text-prompt-leading)] text-ink">
              {t("vault.emptyMessage")}
            </p>
            <p className="m-0 text-[var(--text-support-size)] text-ink-2">
              <Highlight className="font-semibold">
                {t("home.privacyLine")}
              </Highlight>
            </p>
          </section>
        ) : (
          /* Grilla de 2 columnas (separación 20 x 16 px) */
          <section
            aria-label={t("vault.title")}
            className="grid grid-cols-2 gap-x-4 gap-y-5"
          >
            {items.map(({ memory, thumbUrl }) => {
              const title = getCardTitle(memory);
              const subtitle = getCardSubtitle(memory);

              return (
                <article key={memory.id} className="flex flex-col gap-2">
                  <div className="relative h-[148px] w-full overflow-hidden rounded-[20px] border border-line bg-paper">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbUrl}
                      alt={title}
                      className="block h-full w-full object-cover"
                    />

                    {/* Botón favorito: corazón magenta en círculo blanco 30px */}
                    <button
                      type="button"
                      onClick={() => void handleToggleFavorite(memory.id)}
                      aria-pressed={memory.favorite}
                      aria-label={
                        memory.favorite
                          ? t("vault.removeFavorite")
                          : t("vault.markFavorite")
                      }
                      className={`absolute right-2.5 top-2.5 flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full bg-surface shadow-xs transition-opacity duration-[var(--duration-fast)] ${
                        memory.favorite ? "opacity-100" : "opacity-80 hover:opacity-100"
                      }`}
                    >
                      <Heart
                        className="h-4 w-4 text-action"
                        strokeWidth={1.75}
                        fill={memory.favorite ? "var(--action)" : "none"}
                        aria-hidden="true"
                      />
                    </button>

                    {memory.isDemo && (
                      <span className="absolute bottom-2 left-2 rounded-full bg-ink/80 px-2.5 py-0.5 text-[12px] font-semibold text-surface">
                        {t("vault.demoBadge")}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-0.5 px-0.5">
                    <h2 className="m-0 line-clamp-1 text-[calc(17px*var(--text-scale))] font-bold leading-snug text-ink">
                      {title}
                    </h2>
                    {subtitle && (
                      <p className="m-0 line-clamp-2 text-[calc(16px*var(--text-scale))] leading-snug text-ink-2">
                        {subtitle}
                      </p>
                    )}
                  </div>

                  {manageMode && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteOne(memory.id)}
                      className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[14px] font-semibold text-ink-2 hover:border-ink hover:text-ink"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>{t("vault.deleteMemory")}</span>
                    </button>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* Acción principal + controles de familiar */}
      <section className="flex flex-col items-center gap-3 pt-4">
        <Link href="/baul/nuevo" className="w-full no-underline">
          <PrimaryButton>
            <Plus className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            <span>{t("vault.addButton")}</span>
          </PrimaryButton>
        </Link>

        {hasDemoItems && (
          <TertiaryAction onClick={() => void handleClearDemo()}>
            {t("vault.clearDemoButton")}
          </TertiaryAction>
        )}

        <TertiaryAction
          aria-pressed={manageMode}
          onClick={() => {
            setManageMode((prev) => !prev);
            setDeleteStep(0);
          }}
        >
          {manageMode ? t("vault.manageModeClose") : t("vault.manageModeOpen")}
        </TertiaryAction>

        {manageMode && (
          <div className="mt-2 flex w-full flex-col gap-5 border-t border-line pt-6">
            <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
              {t("vault.backupSection")}
            </h2>

            <div className="flex flex-wrap gap-3">
              <SecondaryButton
                onClick={() => void handleExport()}
                disabled={items.length === 0}
              >
                <Download className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                <span>{t("settings.exportVault")}</span>
              </SecondaryButton>

              <SecondaryButton onClick={() => importInputRef.current?.click()}>
                <Upload className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                <span>{t("settings.importVault")}</span>
              </SecondaryButton>

              <input
                ref={importInputRef}
                type="file"
                accept=".zip,application/zip"
                onChange={(e) => void handleImportChange(e)}
                className="sr-only"
                aria-label={t("settings.importVault")}
              />
            </div>

            <div className="flex flex-col gap-4 border-t border-line pt-6">
              {deleteStep === 0 && (
                <div>
                  <SecondaryButton
                    variant="danger"
                    onClick={() => setDeleteStep(1)}
                  >
                    <Trash2
                      className="h-5 w-5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>{t("settings.deleteAll")}</span>
                  </SecondaryButton>
                </div>
              )}

              {deleteStep === 1 && (
                <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-danger bg-surface p-5">
                  <p className="m-0 text-[var(--text-body-size)] font-medium text-ink">
                    {t("vault.deleteAllStep1")}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <SecondaryButton
                      variant="danger"
                      onClick={() => setDeleteStep(2)}
                    >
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
            </div>
          </div>
        )}
      </section>

      <BottomNav activeHref="/baul" />
    </div>
  );
}
