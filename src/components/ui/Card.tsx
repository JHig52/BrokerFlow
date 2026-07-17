import React from "react";

/**
 * The shared card shell (Phase 3 §5.4) — white fill, hairline border,
 * 12–16px radius. Flat at rest; `interactive` cards gain border/shadow
 * feedback on pointer-fine hover only (Phase 2 §5).
 */
export default function Card<T extends React.ElementType = "div">({
  as,
  interactive = false,
  padding = "md",
  radius = "base",
  className = "",
  style,
  children,
  ...rest
}: {
  as?: T;
  interactive?: boolean;
  padding?: "sm" | "md" | "none";
  radius?: "base" | "lg";
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "children" | "className" | "style">) {
  const Tag = (as ?? "div") as React.ElementType;
  const pad = padding === "sm" ? "p-4" : padding === "md" ? "p-5" : "";
  const hover = interactive
    ? "transition-all pointer-fine:hover:shadow-sm pointer-fine:hover:border-[var(--ds-brand-medium)] active:scale-[0.99]"
    : "";
  return (
    <Tag
      className={`${pad} ${hover} ${className}`}
      style={{
        background: "var(--ds-bg)",
        border: "1px solid var(--ds-border)",
        borderRadius: radius === "lg" ? "var(--ds-radius-lg)" : "var(--ds-radius-base)",
        ...style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
