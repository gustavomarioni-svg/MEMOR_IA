import { t } from "@/i18n";

interface WeeklyStreakProps {
  /** Siete valores booleanos de lunes a domingo */
  week: boolean[];
  /** Índice del día actual (0 = Lunes .. 6 = Domingo) */
  todayIndex?: number;
  /** En Cierre, agrega contorno de 1.5 px a 3 px de separación alrededor del día de hoy cumplido */
  highlightTodayRing?: boolean;
  className?: string;
}

const DAY_KEYS = [
  "days.mon",
  "days.tue",
  "days.wed",
  "days.thu",
  "days.fri",
  "days.sat",
  "days.sun",
] as const;

/**
 * Racha semanal (Actualización 02, sección 2.1):
 * Círculos de 38 px. Cumplido: --action letra blanca 700.
 * Hoy pendiente: borde 1.5 px --ink. Futuro: borde 1 px #C9C6BE.
 */
export function WeeklyStreak({
  week,
  todayIndex,
  highlightTodayRing = false,
  className = "",
}: WeeklyStreakProps) {
  const resolvedToday =
    todayIndex ?? (new Date().getDay() + 6) % 7;

  return (
    <div
      className={`flex items-center justify-between gap-2 ${className}`.trim()}
      role="list"
    >
      {DAY_KEYS.map((dayKey, index) => {
        const done = Boolean(week[index]);
        const isToday = index === resolvedToday;
        const letter = t(dayKey);
        const ariaLabel = done
          ? t("ui.streakCompleted", { day: letter })
          : t("ui.streakPending", { day: letter });

        let styleClass =
          "border border-[var(--line-future)] bg-transparent font-medium text-ink-2";

        if (done) {
          styleClass = "bg-action font-bold text-action-ink";
          if (isToday && highlightTodayRing) {
            styleClass += " outline-[1.5px] outline-ink outline-offset-[3px] outline";
          }
        } else if (isToday) {
          styleClass =
            "border-[1.5px] border-ink bg-transparent font-semibold text-ink";
        }

        return (
          <div
            key={`${dayKey}-${index}`}
            role="listitem"
            aria-label={ariaLabel}
            className={`flex h-[38px] w-[38px] items-center justify-center rounded-full text-[calc(15px*var(--text-scale))] leading-none ${styleClass}`}
          >
            <span aria-hidden="true">{letter}</span>
          </div>
        );
      })}
    </div>
  );
}
