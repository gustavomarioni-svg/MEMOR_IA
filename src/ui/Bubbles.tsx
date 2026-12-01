import type { ReactNode } from "react";
import { Volume2 } from "lucide-react";
import { t } from "@/i18n";

interface CompanionBubbleProps {
  text?: string;
  children?: ReactNode;
  onListen?: () => void;
  speaking?: boolean;
  className?: string;
}

/**
 * Burbuja del Compañero (Actualización 02, sección 2.1):
 * Fondo #EFEEEA (--surface-2), radio 16px 16px 16px 4px,
 * texto 22/30 px / 600, margen derecho 20 px, botón "Escuchar" limpio.
 */
export function CompanionBubble({
  text,
  children,
  onListen,
  speaking = false,
  className = "",
}: CompanionBubbleProps) {
  return (
    <div
      className={`animate-memor-enter mr-5 flex flex-col items-start gap-3 rounded-[16px_16px_16px_4px] bg-surface-2 px-5 py-4 text-ink ${className}`.trim()}
      aria-live="polite"
    >
      <p className="m-0 text-[calc(22px*var(--text-scale))] font-semibold leading-[calc(30px*var(--text-scale))] text-ink">
        {children ?? text}
      </p>

      {onListen && (
        <button
          type="button"
          onClick={onListen}
          aria-pressed={speaking}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-transparent px-1 py-1 text-[calc(17px*var(--text-scale))] font-medium text-ink transition-opacity duration-[var(--duration-fast)] hover:opacity-75"
        >
          <Volume2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          <span>{t("session.listen")}</span>
        </button>
      )}
    </div>
  );
}

interface PersonBubbleProps {
  text: string;
  className?: string;
}

/**
 * Burbuja de la persona (Actualización 02, sección 2.1):
 * Fondo blanco, borde 1 px --line, radio 16px 16px 4px 16px,
 * texto 20/28 px, alineada a la derecha.
 */
export function PersonBubble({ text, className = "" }: PersonBubbleProps) {
  return (
    <div
      className={`animate-memor-enter ml-auto max-w-[85%] rounded-[16px_16px_4px_16px] border border-line bg-surface px-5 py-4 text-[calc(20px*var(--text-scale))] leading-[calc(28px*var(--text-scale))] text-ink ${className}`.trim()}
    >
      <p className="m-0">{text}</p>
    </div>
  );
}
