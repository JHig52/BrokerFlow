import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = flat brand fill (main CTAs). secondary = white/outline. ghost = text-only. danger = destructive actions. */
  variant?: "primary" | "secondary" | "ghost" | "danger";
  /** sm and md are both touch-target-safe (44px); sm reads tighter via padding, not height. */
  size?: "sm" | "md";
  icon?: React.ReactNode;
}

const base: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  border: "1px solid transparent",
  borderRadius: "var(--ds-radius-default)",
  fontFamily: "var(--font-sans)",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
  textDecoration: "none",
  transition: "all var(--duration-base) ease",
};

const sizes: Record<NonNullable<ButtonProps["size"]>, React.CSSProperties> = {
  sm: { padding: "6px 14px", fontSize: "13px", minHeight: "44px" },
  md: { padding: "10px 24px", fontSize: "14px", minHeight: "44px" },
};

function variantStyle(variant: NonNullable<ButtonProps["variant"]>): React.CSSProperties {
  switch (variant) {
    case "primary":
      return {
        background: "var(--ds-brand)",
        color: "#fff",
        boxShadow: "var(--shadow-xs)",
      };
    case "secondary":
      return {
        background: "var(--ds-bg)",
        color: "var(--ds-text-heading)",
        borderColor: "var(--ds-border-medium)",
        boxShadow: "var(--shadow-xs)",
      };
    case "ghost":
      return {
        background: "transparent",
        color: "var(--ds-text-body)",
      };
    case "danger":
      return {
        background: "var(--ds-danger-bg)",
        color: "var(--ds-danger-text)",
        borderColor: "var(--ds-danger-border)",
      };
  }
}

const hoverShadowClass: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "pointer-fine:hover:shadow-[var(--shadow-md)]",
  secondary: "pointer-fine:hover:shadow-[var(--shadow-sm)]",
  ghost: "",
  danger: "pointer-fine:hover:shadow-[var(--shadow-sm)]",
};

export function Button({
  variant = "primary",
  size = "md",
  disabled,
  children,
  icon,
  style,
  className,
  ...rest
}: ButtonProps) {
  const disabledStyle: React.CSSProperties = disabled
    ? { opacity: 0.5, cursor: "not-allowed", boxShadow: "none" }
    : {};
  return (
    <button
      disabled={disabled}
      className={[hoverShadowClass[variant], className].filter(Boolean).join(" ") || undefined}
      style={{ ...base, ...sizes[size], ...variantStyle(variant), ...disabledStyle, ...style }}
      onMouseDown={(e) => { if (!disabled) e.currentTarget.style.transform = "scale(0.97)"; }}
      onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
