import React from "react";

/**
 * The shared loading-skeleton block — tokenized replacement for the ad hoc
 * `animate-pulse` divs in the per-route loading.tsx files.
 */
export default function Skeleton({
  height = 80,
  radius = "base",
  className = "",
}: {
  height?: number | string;
  radius?: "base" | "lg" | "full";
  className?: string;
}) {
  const r =
    radius === "full" ? "var(--ds-radius-full)" : radius === "lg" ? "var(--ds-radius-lg)" : "var(--ds-radius-base)";
  return (
    <div
      aria-hidden
      className={`animate-pulse ${className}`}
      style={{
        height,
        borderRadius: r,
        background: "var(--ds-bg-medium)",
        border: "1px solid var(--ds-border)",
      }}
    />
  );
}
