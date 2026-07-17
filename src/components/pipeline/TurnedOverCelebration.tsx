"use client";

import Sheet from "@/components/ui/Sheet";
import Card from "@/components/ui/Card";

interface DevPreset { developer: string; devRate: number; cwtRate: number; }

function loadPresets(): DevPreset[] {
  try { return JSON.parse(localStorage.getItem("bf_dev_presets") ?? "[]"); } catch { return []; }
}

function estimateCommission(unitPricePhp: number, developer?: string): { gross: number; net: number; devRate: number } {
  const presets = loadPresets();
  const match = developer
    ? presets.find((p) => p.developer.toLowerCase() === (developer ?? "").toLowerCase())
    : undefined;
  const devRate = match?.devRate ?? 5;
  const cwtRate = match?.cwtRate ?? 10;
  const gross = unitPricePhp * (devRate / 100);
  const net = gross * (1 - cwtRate / 100);
  return { gross, net, devRate };
}

function fmt(n: number) {
  return "₱" + Math.round(n).toLocaleString("en-PH");
}

interface Props {
  dealName: string;
  unitPrice?: number;
  developer?: string;
  onClose: () => void;
}

export default function TurnedOverCelebration({ dealName, unitPrice, developer, onClose }: Props) {
  const estimate = unitPrice && unitPrice > 0 ? estimateCommission(unitPrice, developer) : null;

  return (
    <Sheet open onClose={onClose}>
      <div className="px-6 pt-2 pb-6">
        <div className="text-center mb-5">
          <h2 className="text-lg font-bold" style={{ color: "var(--ds-text-heading)" }}>Deal Closed!</h2>
          <p className="text-sm mt-1" style={{ color: "var(--ds-text-subtle)" }}>
            <span className="font-medium" style={{ color: "var(--ds-text-body)" }}>{dealName}</span> is now Turned Over.
          </p>
        </div>

        {estimate && (
          <Card padding="sm" radius="lg" className="mb-5" style={{ background: "var(--ds-success-bg)", borderColor: "var(--ds-success-border)" }}>
            <p className="uppercase mb-3" style={{ font: "var(--text-eyebrow)", letterSpacing: "var(--tracking-widest)", color: "var(--ds-success-text)" }}>
              Estimated Commission ({estimate.devRate}% rate)
            </p>
            <div className="flex items-baseline justify-between">
              <span className="text-xs" style={{ color: "var(--ds-success-text)" }}>Gross</span>
              <span className="text-sm font-bold" style={{ color: "var(--ds-success-text)" }}>{fmt(estimate.gross)}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xs" style={{ color: "var(--ds-success-text)" }}>After 10% CWT</span>
              <span className="text-sm font-semibold" style={{ color: "var(--ds-success-text)" }}>~{fmt(estimate.net)}</span>
            </div>
            <p className="text-[11px] mt-2 leading-snug" style={{ color: "var(--ds-success-text)" }}>
              Open the Commission tab in this deal for your exact take-home with VAT and co-broker split.
            </p>
          </Card>
        )}

        <button
          onClick={onClose}
          className="w-full py-3.5 text-white font-semibold text-sm rounded-xl transition-colors"
          style={{ background: "var(--ds-success)" }}
        >
          Nice!
        </button>
      </div>
    </Sheet>
  );
}
