"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GCashModal from "@/components/billing/GCashModal";

const LS_CHECKOUT_URL = process.env.NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL ?? "";
const SUPPORT_WHATSAPP = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "";
const FREE_BETA_MODE = process.env.NEXT_PUBLIC_FREE_BETA_MODE === "true";

const FEATURES = [
  "Unlimited deals on your pipeline",
  "Document checklist per deal",
  "Commission calculator",
  "Developer inventory feed",
  "Follow-up reminders",
];

export default function CheckoutPage() {
  const router = useRouter();
  const [gcashOpen, setGcashOpen] = useState(false);
  const paymentLive = Boolean(LS_CHECKOUT_URL);

  function handleUnlocked() {
    setGcashOpen(false);
    router.push("/dashboard");
  }

  if (FREE_BETA_MODE) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <header className="border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <span className="text-sm font-bold tracking-tight text-gray-900">BrokerFlow</span>
        </header>
        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="w-full max-w-sm space-y-6 text-center">
            <span
              className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full"
              style={{
                color: "var(--ds-info)",
                background: "var(--ds-info-bg)",
                border: "1px solid var(--ds-info-border)",
              }}
            >
              Beta · Free
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 leading-tight">
              You already have full access.
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              This is a free beta — no card, no GCash needed. Pricing comes later.
            </p>
            <a
              href="/dashboard"
              className="inline-block w-full py-4 bg-gray-900 hover:bg-gray-800 active:scale-[0.98] text-white text-sm font-bold text-center rounded-xl transition-all"
            >
              Back to dashboard
            </a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <span className="text-sm font-bold tracking-tight text-gray-900">BrokerFlow</span>
        <a href="/dashboard" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
          Back to dashboard
        </a>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm space-y-10">

          {/* Heading */}
          <div className="space-y-3">
            {paymentLive ? (
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">BrokerFlow Pro</p>
            ) : (
              <span className="inline-block text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full">
                Beta trial
              </span>
            )}
            <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 leading-none">
              Unlock your<br />pipeline.
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              {paymentLive
                ? "Track every deal, never miss a follow-up, and close more with one tool built for real estate agents."
                : "You're in the early access trial. Full access is free for now. Just message me to get unlocked."}
            </p>
          </div>

          {/* Price */}
          <div className="space-y-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-5xl font-extrabold tracking-tight text-gray-900">₱499</span>
              <span className="text-sm text-gray-400 font-medium">/month</span>
            </div>
            <p className="text-xs text-gray-400">
              {paymentLive ? "Billed monthly. Cancel anytime." : "Launching soon, free during beta."}
            </p>
          </div>

          {/* Feature list */}
          <ul className="space-y-2.5">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-2.5 text-sm text-gray-700">
                <div className="w-4 h-4 rounded-full bg-gray-900 flex items-center justify-center shrink-0">
                  <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                {feature}
              </li>
            ))}
          </ul>

          {/* CTA — switches based on payment config */}
          <div className="space-y-3">
            {paymentLive ? (
              <>
                <a
                  href={LS_CHECKOUT_URL}
                  className="block w-full py-4 bg-gray-900 hover:bg-gray-800 active:scale-[0.98] text-white text-sm font-bold text-center rounded-xl transition-all"
                >
                  Subscribe to Unlock (Card / PayPal)
                </a>
                <p className="text-xs text-gray-400 text-center">GCash Virtual Cards accepted</p>
                <div className="pt-2 text-center">
                  <button
                    onClick={() => setGcashOpen(true)}
                    className="text-xs text-gray-500 hover:text-gray-800 underline underline-offset-2 transition-colors"
                  >
                    Prefer to pay via direct GCash transfer? Click here.
                  </button>
                </div>
              </>
            ) : (
              <>
                {SUPPORT_WHATSAPP ? (
                  <a
                    href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-4 bg-[#25D366] hover:bg-[#1ebe5d] active:scale-[0.98] text-white text-sm font-bold text-center rounded-xl transition-all"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                      <path d="M12 0C5.373 0 0 5.373 0 12c0 2.115.554 4.099 1.523 5.824L0 24l6.341-1.498A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.847 0-3.574-.5-5.064-1.372L3 22l1.405-4.827A9.954 9.954 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                    </svg>
                    Message me on WhatsApp
                  </a>
                ) : (
                  <div className="w-full py-4 bg-gray-50 border border-gray-200 rounded-xl text-center">
                    <p className="text-sm font-semibold text-gray-700">Payments launching soon</p>
                    <p className="text-xs text-gray-400 mt-1">You&apos;re in the beta — message me directly to get unlocked.</p>
                  </div>
                )}
                <p className="text-xs text-gray-400 text-center">Free access during the trial period.</p>
              </>
            )}
          </div>

        </div>
      </main>

      {gcashOpen && (
        <GCashModal onClose={() => setGcashOpen(false)} onUnlocked={handleUnlocked} />
      )}
    </div>
  );
}
