"use client";

import { useEffect } from "react";

const PAYMENT_LIVE = Boolean(process.env.NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL);

interface Props {
  onClose: () => void;
}

export default function FreeLimitModal({ onClose }: Props) {
  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="modal-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      {/* Sheet */}
      <div className="modal-sheet sm:modal-dialog relative w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden" style={{ background: "var(--ds-bg)" }}>
        {/* Handle (mobile) */}
        <div className="flex justify-center pt-3 pb-0 sm:hidden">
          <div className="w-10 h-1 rounded-full" style={{ background: "var(--ds-border-medium)" }} />
        </div>

        <div className="px-6 pt-6 pb-2">
          {/* Icon */}
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: "var(--ds-warning-bg)" }}>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="var(--ds-warning-text)" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zm0 9.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zm9.75-9.75A2.25 2.25 0 0115.75 3.75H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zm0 9.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
            </svg>
          </div>

          {/* Title */}
          <h2 className="text-lg font-bold leading-snug" style={{ color: "var(--ds-text-heading)" }}>
            You&apos;ve hit 5 active deals.
          </h2>

          {/* Body */}
          <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--ds-text-subtle)" }}>
            The free tier caps at 5, but if you&apos;re already here,
            you&apos;re exactly who this is built for.
            {PAYMENT_LIVE
              ? <> Upgrade to Pro for <span className="font-semibold" style={{ color: "var(--ds-text-body)" }}>₱499/month</span> and track unlimited deals with document checklists, commission calculator, and follow-up reminders.</>
              : <> You&apos;re in the beta. Message me to get your limit removed, no payment needed yet.</>
            }
          </p>
        </div>

        {/* Actions */}
        <div
          className="px-6 pb-6 pt-4 flex flex-col gap-3"
          style={{ paddingBottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))" }}
        >
          <a
            href="/checkout"
            className="w-full active:scale-[0.98] text-white text-sm font-semibold py-3 rounded-xl text-center transition-all"
            style={{ background: "var(--ds-brand)" }}
          >
            {PAYMENT_LIVE ? "Upgrade Now" : "Get Full Access"}
          </a>
          <button
            onClick={onClose}
            className="w-full text-sm font-medium py-2 transition-colors"
            style={{ color: "var(--ds-text-subtle)" }}
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
