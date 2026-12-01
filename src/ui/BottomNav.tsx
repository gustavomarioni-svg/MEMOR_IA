"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, Briefcase, Home } from "lucide-react";
import { t } from "@/i18n";

interface BottomNavProps {
  activeHref?: string;
  inline?: boolean;
}

const NAV_ITEMS = [
  { href: "/", labelKey: "nav.home" as const, Icon: Home },
  { href: "/baul", labelKey: "nav.vault" as const, Icon: Briefcase },
  { href: "/progreso", labelKey: "nav.progress" as const, Icon: BarChart2 },
];

/**
 * Navegación inferior (Actualización 02, sección 2.1):
 * Alto 76 px, borde superior 1 px --line, 3 ítems con ícono de 24 px y texto de 15 px;
 * activo en 700, inactivos en --ink-2.
 */
export function BottomNav({ activeHref, inline = false }: BottomNavProps) {
  const pathname = usePathname();
  const current = activeHref ?? pathname;

  return (
    <nav
      aria-label={t("ui.sectionNav")}
      className={
        inline
          ? "w-full rounded-[var(--radius-card)] border border-line bg-paper px-2"
          : "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur-xs"
      }
    >
      <ul className="mx-auto grid h-[76px] max-w-[var(--content-max-width)] list-none grid-cols-3 items-center gap-2 p-0 px-3">
        {NAV_ITEMS.map(({ href, labelKey, Icon }) => {
          const isActive =
            href === "/" ? current === "/" : current.startsWith(href);

          return (
            <li key={href} className="h-full">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-full min-h-14 flex-col items-center justify-center gap-1 text-[calc(15px*var(--text-scale))] leading-tight no-underline transition-colors duration-[var(--duration-fast)] ${
                  isActive
                    ? "font-bold text-ink"
                    : "font-medium text-ink-2 hover:text-ink"
                }`}
              >
                <Icon className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                <span>{t(labelKey)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
