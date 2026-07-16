import React from "react";

export interface SwitchProps {
  on: boolean;
  onToggle: () => void;
  label?: React.ReactNode;
}

export function Switch({ on, onToggle, label }: SwitchProps) {
  return (
    <label
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
        minHeight: "var(--touch-target-min)",
        cursor: "pointer",
        fontFamily: "var(--font-sans)",
      }}
    >
      <span
        role="switch"
        aria-checked={on}
        onClick={onToggle}
        style={{
          position: "relative",
          width: "40px",
          height: "22px",
          borderRadius: "var(--ds-radius-full)",
          background: on ? "var(--ds-brand)" : "var(--ds-bg-strong)",
          flexShrink: 0,
          transition: "background var(--duration-base) ease",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: "2px",
            left: on ? "20px" : "2px",
            width: "18px",
            height: "18px",
            borderRadius: "50%",
            background: "#fff",
            boxShadow: "var(--shadow-sm)",
            transition: "left var(--duration-base) ease",
          }}
        />
      </span>
      {label && <span style={{ fontSize: "14px", color: "var(--ds-text-body)" }}>{label}</span>}
    </label>
  );
}
