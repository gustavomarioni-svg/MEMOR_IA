import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AiModeSelector } from "@/components/AiModeSelector";
import { t } from "@/i18n";

export default function ModelSelectionPage() {
  return (
    <div className="flex flex-col gap-8 pb-16">
      <header className="flex flex-col gap-4 border-b border-line pb-6">
        <Link
          href="/"
          className="inline-flex min-h-14 w-fit items-center gap-2 text-[var(--text-support-size)] font-semibold text-ink no-underline hover:underline"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          <span>{t("ui.backHome")}</span>
        </Link>

        <h1 className="m-0 text-[var(--text-title-size)] font-semibold leading-[var(--text-title-leading)] text-ink">
          {t("model.pageTitle")}
        </h1>
        <p className="m-0 text-[var(--text-support-size)] leading-[var(--text-support-leading)] text-ink-2">
          {t("model.pageSubtitle")}
        </p>
      </header>

      <AiModeSelector />
    </div>
  );
}

