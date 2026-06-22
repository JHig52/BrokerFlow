"use client";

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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm px-6 pt-6"
        style={{
          animation: "slide-up 0.25s cubic-bezier(0.32, 0.72, 0, 1)",
          paddingBottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))",
        }}
      >
        <div className="text-center mb-5">
          <p className="text-4xl mb-2">🎉</p>
          <h2 className="text-lg font-bold text-gray-900">Deal Closed!</h2>
          <p className="text-sm text-gray-500 mt-1">
            <span className="font-medium text-gray-700">{dealName}</span> is now Turned Over.
          </p>
        </div>

        {estimate && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-5">
            <p className="text-xs font-semibold text-green-800 uppercase tracking-wide mb-2">
              Estimated Commission ({estimate.devRate}% rate)
            </p>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-green-700">Gross</span>
              <span className="text-sm font-bold text-green-800">{fmt(estimate.gross)}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xs text-green-600">After 10% CWT</span>
              <span className="text-sm font-semibold text-green-700">~{fmt(estimate.net)}</span>
            </div>
            <p className="text-[11px] text-green-600 mt-2 leading-snug">
              Open the Commission tab in this deal for your exact take-home with VAT and co-broker split.
            </p>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white font-semibold text-sm rounded-2xl transition-colors"
        >
          Nice!
        </button>
      </div>
    </div>
  );
}
