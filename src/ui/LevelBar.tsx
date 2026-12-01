import { t } from "@/i18n";

interface LevelBarProps {
  /** Nivel actual entre 1 y 10 */
  level: number;
  /** Muestra etiqueta compacta "NIVEL {n}" a la izquierda (Inicio) o extremos "Nivel 1" / "Nivel 10" */
  compact?: boolean;
  className?: string;
}

const LEVEL_COLORS = [
  "var(--level-1)",
  "var(--level-2)",
  "var(--level-3)",
  "var(--level-4)",
  "var(--level-5)",
  "var(--level-6)",
  "var(--level-7)",
  "var(--level-8)",
  "var(--level-9)",
  "var(--level-10)",
] as const;

/**
 * Barra de nivel (Actualización 02, sección 2.1):
 * 10 segmentos de 6 px de alto, separación 4 px; activos en escala ámbar, inactivos en --line.
 */
export function LevelBar({
  level,
  compact = true,
  className = "",
}: LevelBarProps) {
  const clamped = Math.min(10, Math.max(1, Math.round(level)));

  if (compact) {
    return (
      <div
        className={`flex items-center gap-4 ${className}`.trim()}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={1}
        aria-valuemax={10}
        aria-label={t("ui.levelProgressAria", { current: clamped, max: 10 })}
      >
        <span className="shrink-0 text-[calc(14px*var(--text-scale))] font-semibold uppercase tracking-[0.08em] text-ink">
          {t("home.levelLabel", { level: clamped })}
        </span>
        <div className="grid flex-1 grid-cols-10 gap-1" aria-hidden="true">
          {LEVEL_COLORS.map((colorVar, index) => {
            const active = index < clamped;
            return (
              <span
                key={colorVar}
                className="h-1.5 rounded-full transition-colors duration-[var(--duration-fast)]"
                style={{
                  backgroundColor: active ? colorVar : "var(--line)",
                }}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col gap-2.5 ${className}`.trim()}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={1}
      aria-valuemax={10}
      aria-label={t("ui.levelProgressAria", { current: clamped, max: 10 })}
    >
      <div className="grid grid-cols-10 gap-1" aria-hidden="true">
        {LEVEL_COLORS.map((colorVar, index) => {
          const active = index < clamped;
          return (
            <span
              key={colorVar}
              className="h-1.5 rounded-full transition-colors duration-[var(--duration-fast)]"
              style={{
                backgroundColor: active ? colorVar : "var(--line)",
              }}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[var(--text-label-size)] font-semibold uppercase leading-[var(--text-label-leading)] tracking-[0.08em] text-ink-2">
        <span>{t("home.levelMin")}</span>
        <span>{t("home.levelMax")}</span>
      </div>
    </div>
  );
}
