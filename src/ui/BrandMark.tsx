import { t } from "@/i18n";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses: Record<NonNullable<BrandMarkProps["size"]>, string> = {
  sm: "text-[var(--text-label-size)] leading-[var(--text-label-leading)]",
  md: "text-[var(--text-body-size)] leading-[var(--text-body-leading)]",
  lg: "text-[var(--text-title-size)] leading-[var(--text-title-leading)]",
};

export function BrandMark({ size = "sm", className = "" }: BrandMarkProps) {
  return (
    <span className={`memor-brand ${sizeClasses[size]} ${className}`.trim()}>
      <span className="memor-brand-light">{t("app.brandPrefix")}</span>
      <span className="memor-brand-bold">{t("app.brandSuffix")}</span>
    </span>
  );
}

