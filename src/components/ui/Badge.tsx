import React from "react";

export interface BadgeProps {
  tone?: "neutral" | "brand" | "gold" | "success" | "warning" | "danger" | "info";
  children?: React.ReactNode;
  dot?: boolean;
  style?: React.CSSProperties;
}

const tones: Record<NonNullable<BadgeProps["tone"]>, { background: string; color: string }> = {
  neutral: { background: "var(--ds-bg-medium)", color: "var(--ds-text-subtle)" },
  brand:   { background: "var(--ds-brand-softer)", color: "var(--ds-brand)" },
  gold:    { background: "var(--ds-gold-bg)", color: "var(--ds-gold-text)" },
  success: { background: "var(--ds-success-bg)", color: "var(--ds-success-text)" },
  warning: { background: "var(--ds-warning-bg)", color: "var(--ds-warning-text)" },
  danger:  { background: "var(--ds-danger-bg)", color: "var(--ds-danger-text)" },
  info:    { background: "var(--ds-info-bg)", color: "var(--ds-info-text)" },
};

export function Badge({ tone = "neutral", children, dot, style }: BadgeProps) {
  const t = tones[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        fontSize: "11px",
        fontWeight: 600,
        fontFamily: "var(--font-sans)",
        padding: "2px 8px",
        borderRadius: "var(--ds-radius-full)",
        background: t.background,
        color: t.color,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {dot && (
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: "currentColor", flexShrink: 0 }} />
      )}
      {children}
    </span>
  );
}
