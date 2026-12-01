interface OrbitalMotifProps {
  state?: "decorative" | "preparing" | "listening" | "thinking" | "breathing" | "check";
  size?: number;
  label?: string;
  className?: string;
}

/**
 * Motivo orbital (Actualización 02, sección 2.3):
 * Anillos concéntricos de trazo 1 px en --ink con opacidad decreciente hacia afuera,
 * anillo exterior punteado, punto orbital y anillo interior en --highlight (#00FF00).
 * Variantes: Inicio (150 px), Cierre con tilde (96 px), Pausa respirando (170 px).
 */
export function OrbitalMotif({
  state = "decorative",
  size = 150,
  label,
  className = "",
}: OrbitalMotifProps) {
  const isPreparing = state === "preparing";
  const isListening = state === "listening";
  const isBreathing = state === "breathing" || state === "thinking";
  const isCheck = state === "check";
  const showDot = state === "decorative" || state === "preparing";

  return (
    <div
      className={`inline-flex flex-col items-center gap-3 ${className}`.trim()}
      role={label ? "status" : undefined}
      aria-live={label ? "polite" : undefined}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 160 160"
        fill="none"
        aria-hidden="true"
        className="overflow-visible"
      >
        {/* Anillo exterior punteado */}
        <g
          className={
            isPreparing
              ? "animate-orbital-spin"
              : isListening
                ? "animate-orbital-pulse"
                : isBreathing
                  ? "animate-orbital-breathe"
                  : ""
          }
          style={{ transformOrigin: "80px 80px" }}
        >
          <circle
            cx="80"
            cy="80"
            r="72"
            stroke="var(--ink)"
            strokeWidth="1"
            strokeDasharray="2 7"
            opacity="0.35"
          />
        </g>

        {/* Segundo anillo con punto orbital */}
        <g
          className={
            isPreparing
              ? "animate-orbital-spin-reverse"
              : isBreathing
                ? "animate-orbital-breathe"
                : ""
          }
          style={{ transformOrigin: "80px 80px" }}
        >
          <circle
            cx="80"
            cy="80"
            r="54"
            stroke="var(--ink)"
            strokeWidth="1"
            opacity="0.55"
          />
          {showDot && <circle cx="134" cy="80" r="3.5" fill="var(--ink)" />}
        </g>

        {/* Tercer anillo */}
        {!isCheck && (
          <circle
            cx="80"
            cy="80"
            r="36"
            stroke="var(--ink)"
            strokeWidth="1.2"
            opacity="0.88"
          />
        )}

        {/* Anillo interior en --highlight (#00FF00) */}
        <circle
          cx="80"
          cy="80"
          r={isCheck ? "34" : "20"}
          stroke="var(--highlight)"
          strokeWidth={isCheck ? "2.4" : "2.2"}
        />

        {/* Tilde central para Cierre */}
        {isCheck && (
          <path
            d="M67 80.5L76.5 90L94 71"
            stroke="var(--ink)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>

      {label && (
        <span className="text-[var(--text-support-size)] leading-[var(--text-support-leading)] text-ink-2">
          {label}
        </span>
      )}
    </div>
  );
}
