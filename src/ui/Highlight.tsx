import type { ReactNode } from "react";

interface HighlightProps {
  children: ReactNode;
  className?: string;
}

/**
 * Franja --highlight (#00FF00) detrás de texto negro (--ink).
 * Regla de diseño: el verde nunca es color de texto ni de botón; máximo uno por pantalla.
 */
export function Highlight({ children, className = "" }: HighlightProps) {
  return <span className={`memor-highlight ${className}`.trim()}>{children}</span>;
}

