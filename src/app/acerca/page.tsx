import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { t } from "@/i18n";
import { BrandMark, Highlight } from "@/ui";

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-8 pb-20">
      <header className="flex flex-col gap-5 border-b border-line pb-6">
        <Link
          href="/"
          className="inline-flex min-h-14 w-fit items-center gap-2 text-[var(--text-support-size)] font-semibold text-ink no-underline hover:underline"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          <span>{t("ui.backHome")}</span>
        </Link>

        <BrandMark size="lg" />
        <h1 className="m-0 text-[var(--text-title-size)] font-semibold leading-[var(--text-title-leading)] text-ink">
          {t("about.title")}
        </h1>
      </header>

      <section className="flex flex-col gap-3 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("about.missionTitle")}
        </h2>
        <p className="m-0 text-[var(--text-body-size)] leading-[var(--text-body-leading)] text-ink">
          {t("about.missionBody")}
        </p>
      </section>

      <section className="flex flex-col gap-3 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("about.privacyTitle")}
        </h2>
        <p className="m-0 text-[var(--text-body-size)] leading-[var(--text-body-leading)] text-ink">
          <Highlight className="font-semibold">{t("about.privacyBody")}</Highlight>
        </p>
      </section>

      <section className="flex flex-col gap-3 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("about.disclaimerTitle")}
        </h2>
        <p className="m-0 text-[var(--text-body-size)] leading-[var(--text-body-leading)] text-ink">
          {t("about.disclaimer")}
        </p>
        <p className="m-0 text-[var(--text-support-size)] leading-[var(--text-support-leading)] text-ink-2">
          {t("about.clinicalNotice")}
        </p>
      </section>

      <section className="flex flex-col gap-4 border-b border-line pb-8">
        <h2 className="m-0 text-[var(--text-label-size)] font-semibold uppercase tracking-[0.08em] text-ink-2">
          {t("about.creditsTitle")}
        </h2>

        <dl className="m-0 flex flex-col gap-4">
          <div>
            <dt className="text-[var(--text-support-size)] font-semibold text-ink-2">
              {t("about.creatorsLabel")}
            </dt>
            <dd className="m-0 text-[var(--text-body-size)] text-ink">
              {t("about.creators")}
            </dd>
          </div>

          <div>
            <dt className="text-[var(--text-support-size)] font-semibold text-ink-2">
              {t("about.maintainersLabel")}
            </dt>
            <dd className="m-0 text-[var(--text-body-size)] text-ink">
              {t("about.maintainers")}
            </dd>
          </div>

          <div>
            <dt className="text-[var(--text-support-size)] font-semibold text-ink-2">
              {t("about.licenseLabel")}
            </dt>
            <dd className="m-0 text-[var(--text-body-size)] text-ink">
              {t("about.license")}
            </dd>
          </div>

          <div>
            <dt className="text-[var(--text-support-size)] font-semibold text-ink-2">
              {t("about.rightsLabel")}
            </dt>
            <dd className="m-0 text-[var(--text-body-size)] text-ink">
              {t("about.rights")}
            </dd>
          </div>

          <div>
            <dt className="text-[var(--text-support-size)] font-semibold text-ink-2">
              {t("about.websiteLabel")}
            </dt>
            <dd className="m-0 text-[var(--text-body-size)] text-ink">
              memoria.aichemist.solutions
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

