import React from "react";
import type { StageId } from "@/types/deals";
import { STAGES } from "@/types/deals";

/**
 * F-04 — the one sanctioned way to render a pipeline-stage color.
 * The dot is always paired with a label or count (never a bare dot): pass
 * `label` (default true) or wrap it next to your own count.
 * Colors come from the `--stage-<id>` CSS vars (globals.css), whose values are
 * contrast-tested in src/lib/design-tokens.ts.
 */

export function stageDotColor(stage: StageId): string {
  return `var(--stage-${stage})`;
}

const STAGE_LABELS: Record<StageId, string> = Object.fromEntries(
  STAGES.map((s) => [s.id, s.label])
) as Record<StageId, string>;

export default function StageDot({
  stage,
  label = true,
  labelText,
  size = 8,
}: {
  stage: StageId;
  /** Render the stage label next to the dot (F-04: dots are never unlabeled). */
  label?: boolean;
  /** Override the default stage label (e.g. a shortened form or a count). */
  labelText?: string;
  size?: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      <span
        aria-hidden
        className="shrink-0 rounded-full"
        style={{ width: size, height: size, background: stageDotColor(stage) }}
      />
      {label && (
        <span className="truncate text-xs font-semibold" style={{ color: "var(--ds-text-body)" }}>
          {labelText ?? STAGE_LABELS[stage]}
        </span>
      )}
    </span>
  );
}
