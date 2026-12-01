import type { ButtonHTMLAttributes, ReactNode } from "react";

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  fullWidth?: boolean;
}

/**
 * Botón principal: píldora (radio 32), alto 64 px, fondo --action (#FD007A),
 * texto 21 px / 700 blanco. Usar una sola vez por pantalla.
 */
export function PrimaryButton({
  children,
  fullWidth = true,
  className = "",
  type = "button",
  disabled,
  ...props
}: PrimaryButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex min-h-16 cursor-pointer items-center justify-center gap-3 rounded-full bg-action px-8 py-4 text-[calc(21px*var(--text-scale))] font-bold leading-tight text-action-ink transition-opacity duration-[var(--duration-fast)] hover:opacity-90 active:opacity-85 disabled:cursor-not-allowed disabled:opacity-45 ${
        fullWidth ? "w-full" : ""
      } ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

interface SecondaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "default" | "danger";
  fullWidth?: boolean;
}

/**
 * Botón secundario: píldora, alto 56–64 px, borde 1.5 px --ink, texto 20 px / 600.
 */
export function SecondaryButton({
  children,
  variant = "default",
  fullWidth = false,
  className = "",
  type = "button",
  disabled,
  ...props
}: SecondaryButtonProps) {
  const variantClasses =
    variant === "danger"
      ? "border-danger text-danger hover:bg-danger hover:text-surface"
      : "border-ink text-ink hover:bg-ink hover:text-surface";

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex min-h-14 cursor-pointer items-center justify-center gap-3 rounded-full border-[1.5px] bg-transparent px-7 py-3.5 text-[calc(20px*var(--text-scale))] font-semibold leading-tight transition-colors duration-[var(--duration-fast)] disabled:cursor-not-allowed disabled:opacity-45 ${variantClasses} ${
        fullWidth ? "w-full" : ""
      } ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

interface TertiaryActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

/**
 * Acción terciaria: texto 18 px / 600 subrayado (offset 4 px), área táctil de 56 px.
 */
export function TertiaryAction({
  children,
  className = "",
  type = "button",
  ...props
}: TertiaryActionProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-14 cursor-pointer items-center justify-center bg-transparent px-3 text-[calc(18px*var(--text-scale))] font-semibold text-ink underline decoration-[1.5px] underline-offset-4 transition-opacity duration-[var(--duration-fast)] hover:opacity-75 ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
