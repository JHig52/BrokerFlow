"use client";

interface Props {
  dealName: string;
  checkoutUrl: string;
  onClose: () => void;
}

// Shown after a deal is marked as "Turned Over" on the per-deal plan.
// The agent can pay now or dismiss (payment is not strictly enforced client-side).
export default function PerDealPrompt({ dealName, checkoutUrl, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Card */}
      <div
        className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm px-6 pt-6"
        style={{
          animation: "slide-up 0.25s cubic-bezier(0.32, 0.72, 0, 1)",
          paddingBottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))",
        }}
      >
        <div className="text-center mb-5">
          <p className="text-3xl mb-2">🎉</p>
          <h2 className="text-lg font-bold text-gray-900">Deal Closed!</h2>
          <p className="text-sm text-gray-500 mt-1">
            <span className="font-medium text-gray-700">{dealName}</span> is now marked as Turned Over.
          </p>
        </div>

        <div className="bg-[var(--ds-brand-softer)] border border-[var(--ds-brand-medium)] rounded-2xl p-4 mb-5">
          <p className="text-sm font-semibold text-[var(--ds-brand)] mb-1">Per-Deal Charge — ₱199</p>
          <p className="text-xs text-[var(--ds-brand)] leading-relaxed">
            Your plan charges ₱199 for each closed deal. Pay now to keep your account in good standing.
          </p>
        </div>

        <button
          onClick={() => { window.location.href = checkoutUrl; }}
          className="w-full py-3.5 bg-[var(--ds-brand)] hover:bg-[var(--ds-brand-strong)] text-white font-semibold text-sm rounded-2xl transition-colors"
        >
          Pay ₱199 Now
        </button>

        <button
          onClick={onClose}
          className="w-full mt-2.5 py-3 text-sm text-gray-500 hover:text-gray-700 font-medium transition-colors"
        >
          Remind Me Later
        </button>
      </div>
    </div>
  );
}
