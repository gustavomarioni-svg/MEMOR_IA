import type { Metadata, Viewport } from "next";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { TextScaleSync } from "@/components/TextScaleSync";
import { t } from "@/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: t("app.name"),
  description: t("app.tagline"),
  applicationName: t("app.name"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: t("app.name"),
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F6F2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR">
      <body>
        <a href="#contenido-principal" className="skip-link">
          {t("app.skipToContent")}
        </a>
        <ServiceWorkerRegistrar />
        <TextScaleSync />
        <main
          id="contenido-principal"
          className="mx-auto min-h-dvh w-full max-w-[var(--content-max-width)] px-[var(--page-gutter)] py-10"
        >
          {children}
        </main>
      </body>
    </html>
  );
}

