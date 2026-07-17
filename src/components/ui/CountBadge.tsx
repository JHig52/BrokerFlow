import React from "react";

/**
 * The shared count pill used in nav badges and progress headers.
 * `tone="danger"` is the red follow-up badge; `tone="warning"` the amber one.
 */
export default function CountBadge({
  count,
  tone = "danger",
  max = 99,
}: {
  count: number;
  tone?: "danger" | "warning" | "brand" | "neutral";
  max?: number;
}) {
  if (count <= 0) return null;
  const bg =
    tone === "danger"
      ? "var(--ds-danger)"
      : tone === "warning"
      ? "var(--ds-warning)"
      : tone === "brand"
      ? "var(--ds-brand)"
      : "var(--ds-text-subtle)";
  return (
    <span
      className="inline-flex shrink-0 min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full text-white text-[10px] font-bold leading-none tnums"
      style={{ background: bg }}
    >
      {count > max ? `${max}+` : count}
    </span>
  );
}
