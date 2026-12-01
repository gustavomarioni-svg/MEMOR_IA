interface SignatureLineProps {
  className?: string;
}

/**
 * Línea de firma: 1 px en --highlight (#00FF00) bajo el encabezado de Inicio, Baúl y Bienvenida.
 */
export function SignatureLine({ className = "" }: SignatureLineProps) {
  return (
    <div
      aria-hidden="true"
      className={`h-px w-full bg-highlight ${className}`.trim()}
    />
  );
}
