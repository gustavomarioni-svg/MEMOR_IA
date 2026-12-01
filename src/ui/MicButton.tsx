import { Mic, Square } from "lucide-react";
import { t } from "@/i18n";

interface MicButtonProps {
  listening: boolean;
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  hideCaption?: boolean;
}

/**
 * Botón de micrófono (Actualización 02, sección 2.1):
 * Círculo de 88 px en --ink dentro de un anillo de 112 px con borde de 1 px --highlight.
 */
export function MicButton({
  listening,
  onClick,
  disabled = false,
  label,
  hideCaption = false,
}: MicButtonProps) {
  const caption =
    label ??
    (listening ? t("ui.sampleStopSpeak") : t("ui.sampleTapToSpeak"));

  return (
    <div className="inline-flex flex-col items-center gap-3">
      <div className="relative flex h-[112px] w-[112px] items-center justify-center">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-full border border-highlight ${
            listening ? "animate-orbital-pulse border-2" : ""
          }`}
        />

        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-pressed={listening}
          aria-label={caption}
          className="relative z-10 flex h-[88px] w-[88px] cursor-pointer items-center justify-center rounded-full bg-ink text-surface transition-transform duration-[var(--duration-fast)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {listening ? (
            <Square className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Mic className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </div>

      {!hideCaption && (
        <span className="text-[calc(18px*var(--text-scale))] font-semibold leading-tight text-ink">
          {caption}
        </span>
      )}
    </div>
  );
}
