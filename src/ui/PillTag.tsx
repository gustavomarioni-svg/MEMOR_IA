import type { ReactNode } from "react";

interface PillTagProps {
  children: ReactNode;
  className?: string;
}

/**
 * Etiqueta píldora: fondo --ink, texto blanco 15/600, mayúsculas, tracking 0.08em.
 */
export function PillTag({ children, className = "" }: PillTagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-ink px-4 py-1.5 text-[var(--text-label-size)] font-semibold uppercase leading-[var(--text-label-leading)] tracking-[0.08em] text-surface ${className}`.trim()}
    >
      {children}
    </span>
  );
}

