import React from "react";

export interface PillProps {
  active?: boolean;
  children?: React.ReactNode;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export function Pill({ active, children, onClick, style }: PillProps) {
  return (
    <button
      onClick={onClick}
      style={{
        flexShrink: 0,
        fontSize: "12px",
        fontWeight: 500,
        fontFamily: "var(--font-sans)",
        padding: "6px 12px",
        borderRadius: "var(--ds-radius-full)",
        border: `1px solid ${active ? "var(--ds-brand)" : "var(--ds-border)"}`,
        background: active ? "var(--ds-brand)" : "transparent",
        color: active ? "#fff" : "var(--ds-text-body)",
        cursor: "pointer",
        whiteSpace: "nowrap",
        transition:
          "transform var(--duration-fast) ease, background var(--duration-base) ease, border-color var(--duration-base) ease, color var(--duration-base) ease",
        ...style,
      }}
      onMouseDown={(e) => { e.currentTarget.style.transform = "scale(0.95)"; }}
      onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
    >
      {children}
    </button>
  );
}
