import { Check } from "lucide-react";

export type QuizOptionState = "idle" | "selected" | "correct" | "muted";

interface QuizOptionProps {
  label: string;
  state?: QuizOptionState;
  onClick?: () => void;
  disabled?: boolean;
}

/**
 * Opción de quiz (Actualización 02, sección 2.1):
 * Píldora de 64 px, borde 1.5 px --ink, texto 22 px / 600.
 * Elegida y correcta: fondo --ink, texto blanco, tilde en --highlight (#00FF00).
 * Ante error: la opción elegida no se pinta de rojo ni se marca.
 */
export function QuizOption({
  label,
  state = "idle",
  onClick,
  disabled = false,
}: QuizOptionProps) {
  const stateClasses: Record<QuizOptionState, string> = {
    idle: "border-ink bg-surface text-ink hover:bg-surface-2",
    selected: "border-ink bg-surface text-ink",
    correct: "border-ink bg-ink text-surface",
    muted: "border-ink bg-surface text-ink opacity-75",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={state === "selected" || state === "correct"}
      className={`flex min-h-16 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border-[1.5px] px-5 py-3 text-center text-[calc(22px*var(--text-scale))] font-semibold leading-tight transition-colors duration-[var(--duration-fast)] disabled:cursor-default ${stateClasses[state]}`}
    >
      <span>{label}</span>
      {state === "correct" && (
        <Check
          className="h-6 w-6 shrink-0 text-highlight"
          strokeWidth={2.5}
          aria-hidden="true"
        />
      )}
    </button>
  );
}
