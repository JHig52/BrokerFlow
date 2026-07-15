"use client";

import Sheet from "@/components/ui/Sheet";

interface Props {
  onClose: () => void;
}

export default function SoftUpgradeModal({ onClose }: Props) {
  return (
    <Sheet open onClose={onClose}>
        <div className="px-6 pt-6 pb-2">
          {/* Icon */}
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: "var(--ds-brand-softer)" }}>
            <svg className="w-6 h-6 text-[var(--ds-brand)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
          </div>

          {/* Title */}
          <h2 className="text-lg font-bold text-gray-900 leading-snug">
            Unlock the full picture
          </h2>

          {/* Body */}
          <p className="text-sm text-gray-500 mt-2.5 leading-relaxed">
            Solo gives you document tracking, commission calculations, and
            follow-up reminders: everything you need to close faster.{" "}
            <span className="font-semibold text-gray-700">499 pesos a month</span>,
            cancel anytime.
          </p>
        </div>

        {/* Actions */}
        <div
          className="px-6 pt-4 flex flex-col gap-3"
          style={{ paddingBottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))" }}
        >
          <a
            href="/checkout"
            className="w-full text-white text-sm font-semibold py-3 rounded-xl text-center transition-all active:scale-[0.98]" style={{ background: "var(--ds-brand)" }}
          >
            Try Solo free for 30 days
          </a>
          <button
            onClick={onClose}
            className="w-full text-sm font-medium text-gray-400 hover:text-gray-600 py-2 transition-colors"
          >
            Not yet
          </button>
        </div>
    </Sheet>
  );
}
