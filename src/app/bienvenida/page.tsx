"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Trash2, User } from "lucide-react";
import { t } from "@/i18n";
import { saveSettings, seedDemoVault } from "@/store";
import {
  BrandMark,
  Highlight,
  PrimaryButton,
  SecondaryButton,
  SignatureLine,
  TertiaryAction,
} from "@/ui";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [setupRole, setSetupRole] = useState<"familiar" | "persona">("familiar");
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [showPrivacyDetail, setShowPrivacyDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const isFamiliar = setupRole === "familiar";

  async function handleTryDemo() {
    setLoadingDemo(true);
    try {
      await seedDemoVault(name.trim() || "María");
      router.push("/");
    } finally {
      setLoadingDemo(false);
    }
  }

  async function handleFinish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const cleanContactName = contactName.trim();
      const cleanContactPhone = contactPhone.trim();

      await saveSettings({
        displayName: name.trim(),
        onboardingCompleted: true,
        trustedContact:
          cleanContactName && cleanContactPhone
            ? { name: cleanContactName, phone: cleanContactPhone }
            : undefined,
      });
      router.push(`/baul/nuevo?setup=1&by=${setupRole}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col justify-between gap-8 pb-8">
      <header className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <BrandMark size="lg" className="!text-[calc(26px*var(--text-scale))]" />
          <span className="text-[calc(14px*var(--text-scale))] font-semibold uppercase tracking-[0.08em] text-ink-2">
            {t("onboarding.stepCounter", { current: step })}
          </span>
        </div>
        <SignatureLine />
      </header>

      {step === 1 && (
        <section className="flex flex-1 flex-col justify-between gap-6">
          <div className="flex flex-col gap-6">
            <h1 className="m-0 text-[calc(34px*var(--text-scale))] font-light leading-[calc(44px*var(--text-scale))] text-ink">
              {t("onboarding.step1Title")}
            </h1>
            <p className="m-0 text-[var(--text-body-size)] leading-[var(--text-body-leading)] text-ink-2">
              {t("onboarding.step1Body")}
            </p>

            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="mb-2 text-[var(--text-support-size)] font-semibold text-ink">
                {t("onboarding.whoQuestion")}
              </legend>
              <div className="flex flex-col gap-3" role="radiogroup">
                {(
                  [
                    {
                      id: "familiar" as const,
                      labelKey: "onboarding.whoFamiliar" as const,
                    },
                    {
                      id: "persona" as const,
                      labelKey: "onboarding.whoPersona" as const,
                    },
                  ] as const
                ).map(({ id, labelKey }) => {
                  const active = setupRole === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSetupRole(id)}
                      className={`min-h-14 w-full cursor-pointer rounded-full border-[1.5px] px-6 py-3 text-left text-[var(--text-body-size)] font-semibold transition-colors duration-[var(--duration-fast)] ${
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
            </fieldset>
          </div>

          <div className="flex flex-col items-center gap-3">
            <PrimaryButton onClick={() => setStep(2)}>
              {t("onboarding.next")}
            </PrimaryButton>
            <TertiaryAction
              onClick={() => void handleTryDemo()}
              disabled={loadingDemo}
            >
              {loadingDemo
                ? t("onboarding.loadingDemo")
                : t("onboarding.tryDemo")}
            </TertiaryAction>
          </div>
        </section>
      )}

      {/* 3.5 Bienvenida paso 2 de 3 (exacto al diseño visual) */}
      {step === 2 && (
        <section className="flex flex-1 flex-col justify-between gap-6">
          <div className="flex flex-col gap-8">
            <h1 className="m-0 text-[calc(34px*var(--text-scale))] font-light leading-[calc(44px*var(--text-scale))] text-ink">
              {t("onboarding.step2Prefix")}
              <Highlight className="font-bold">
                {t("onboarding.step2Highlight")}
              </Highlight>
              {t("onboarding.step2Suffix")}
            </h1>

            <ul className="m-0 flex list-none flex-col border-y border-line p-0">
              <li className="flex items-center gap-4 border-b border-line py-5">
                <Lock
                  className="h-[30px] w-[30px] shrink-0 text-ink"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-[calc(20px*var(--text-scale))] leading-snug text-ink">
                  {t("onboarding.step2Row1")}
                </span>
              </li>
              <li className="flex items-center gap-4 border-b border-line py-5">
                <User
                  className="h-[30px] w-[30px] shrink-0 text-ink"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-[calc(20px*var(--text-scale))] leading-snug text-ink">
                  {t("onboarding.step2Row2")}
                </span>
              </li>
              <li className="flex items-center gap-4 py-5">
                <Trash2
                  className="h-[30px] w-[30px] shrink-0 text-ink"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="text-[calc(20px*var(--text-scale))] leading-snug text-ink">
                  {t("onboarding.step2Row3")}
                </span>
              </li>
            </ul>

            {showPrivacyDetail && (
              <p className="m-0 rounded-[var(--radius-card)] border border-line bg-surface px-5 py-4 text-[var(--text-support-size)] text-ink-2">
                {t("onboarding.privacyDetail")}
              </p>
            )}
          </div>

          <div className="flex flex-col items-center gap-2">
            <PrimaryButton onClick={() => setStep(3)}>
              {t("onboarding.continue")}
            </PrimaryButton>
            <TertiaryAction
              onClick={() => setShowPrivacyDetail((prev) => !prev)}
            >
              {t("onboarding.howPrivacyWorks")}
            </TertiaryAction>
          </div>
        </section>
      )}

      {step === 3 && (
        <form
          onSubmit={(e) => void handleFinish(e)}
          className="flex flex-1 flex-col justify-between gap-6"
        >
          <div className="flex flex-col gap-6">
            <h1 className="m-0 text-[calc(34px*var(--text-scale))] font-light leading-[calc(44px*var(--text-scale))] text-ink">
              {isFamiliar
                ? t("onboarding.step3TitleFamiliar")
                : t("onboarding.step3Title")}
            </h1>

            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("onboarding.step3Placeholder")}
              aria-label={
                isFamiliar
                  ? t("onboarding.step3TitleFamiliar")
                  : t("onboarding.step3Title")
              }
              className="min-h-14 w-full rounded-[var(--radius-card)] border-[1.5px] border-ink bg-surface px-5 py-3 text-[calc(20px*var(--text-scale))] text-ink"
            />

            {isFamiliar && (
              <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-5">
                <span className="text-[var(--text-body-size)] font-semibold text-ink">
                  {t("onboarding.step3ContactTitle")}
                </span>
                <p className="m-0 text-[var(--text-support-size)] text-ink-2">
                  {t("onboarding.step3ContactHint")}
                </p>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder={t("settings.contactNamePlaceholder")}
                  aria-label={t("settings.contactNameLabel")}
                  className="min-h-14 w-full rounded-[var(--radius-card)] border-[1.5px] border-ink bg-surface px-4 py-3 text-[var(--text-body-size)] text-ink"
                />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder={t("settings.contactPhonePlaceholder")}
                  aria-label={t("settings.contactPhoneLabel")}
                  className="min-h-14 w-full rounded-[var(--radius-card)] border-[1.5px] border-ink bg-surface px-4 py-3 text-[var(--text-body-size)] text-ink"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <PrimaryButton type="submit" disabled={saving}>
              {t("onboarding.finish")}
            </PrimaryButton>
            <SecondaryButton
              fullWidth
              onClick={() => setStep(2)}
              disabled={saving}
            >
              {t("onboarding.back")}
            </SecondaryButton>
          </div>
        </form>
      )}
    </div>
  );
}
