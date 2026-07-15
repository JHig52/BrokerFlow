"use client";

import Sheet from "@/components/ui/Sheet";
import Card from "@/components/ui/Card";

interface Props {
  dealName: string;
  checkoutUrl: string;
  onClose: () => void;
}

// Shown after a deal is marked as "Turned Over" on the per-deal plan.
// The agent can pay now or dismiss (payment is not strictly enforced client-side).
export default function PerDealPrompt({ dealName, checkoutUrl, onClose }: Props) {
  return (
    <Sheet open onClose={onClose}>
      <div className="px-6 pt-2 pb-6">
        <div className="text-center mb-5">
          <h2 className="text-lg font-bold" style={{ color: "var(--ds-text-heading)" }}>Deal Closed!</h2>
          <p className="text-sm mt-1" style={{ color: "var(--ds-text-subtle)" }}>
            <span className="font-medium" style={{ color: "var(--ds-text-body)" }}>{dealName}</span> is now marked as Turned Over.
          </p>
        </div>

        <Card padding="sm" radius="lg" className="mb-5" style={{ background: "var(--ds-brand-softer)", borderColor: "var(--ds-brand-medium)" }}>
          <p className="text-sm font-semibold mb-1" style={{ color: "var(--ds-brand)" }}>Per-Deal Charge: ₱199</p>
          <p className="text-xs leading-relaxed" style={{ color: "var(--ds-brand)" }}>
            Your plan charges ₱199 for each closed deal. Pay now to keep your account in good standing.
          </p>
        </Card>

        <button
          onClick={() => { window.location.href = checkoutUrl; }}
          className="w-full py-3.5 text-white font-semibold text-sm rounded-2xl transition-colors"
          style={{ background: "var(--ds-brand)" }}
        >
          Pay ₱199 Now
        </button>

        <button
          onClick={onClose}
          className="w-full mt-2.5 py-3 text-sm font-medium transition-colors"
          style={{ color: "var(--ds-text-subtle)" }}
        >
          Remind Me Later
        </button>
      </div>
    </Sheet>
  );
}
