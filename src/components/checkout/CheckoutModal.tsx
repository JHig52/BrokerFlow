"use client";

import { useState } from "react";
import Image from "next/image";
import { type Plan, formatPhp } from "@/types/plans";
import { XIcon } from "@/components/ui/Icons";

interface Props {
  plan: Plan;
}

const PAYMENT_METHODS = [
  {
    id: "gcash",
    label: "GCash",
    logo: "/icons/payments/gcash.png",
    logoW: 84, logoH: 20,
    desc: "GCash wallet",
  },
  {
    id: "paymaya",
    label: "Maya",
    logo: "/icons/payments/maya.png",
    logoW: 69, logoH: 20,
    desc: "PayMaya / Maya",
  },
  {
    id: "grab_pay",
    label: "GrabPay",
    logo: "/icons/payments/grabpay.png",
    logoW: 66, logoH: 20,
    desc: "Pay with Grab",
  },
  {
    id: "qrph",
    label: "QR Ph",
    logo: "/icons/payments/qrph.svg",
    logoW: 84, logoH: 20,
    desc: "Scan any bank QR",
  },
  {
    id: "card",
    label: "Card",
    // Visa wordmark + Mastercard circles side by side
    logoPair: [
      { src: "/icons/payments/visa.png",       w: 43, h: 14 },
      { src: "/icons/payments/mastercard.png", w: 28, h: 22 },
    ],
    desc: "Visa / Mastercard",
  },
  {
    id: "billease",
    label: "BillEase",
    logo: "/icons/payments/billease.svg",
    logoW: 90, logoH: 20,
    desc: "Buy now, pay later",
  },
] as const;

type MethodId = (typeof PAYMENT_METHODS)[number]["id"];

export default function CheckoutModal({ plan }: Props) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<MethodId | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handlePay() {
    if (!method) return;
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/checkout/create-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, paymentMethod: method }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Payment failed");

      // Redirect to PayMongo-hosted checkout — covers GCash, Maya, cards, etc.
      window.location.href = data.checkoutUrl;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-white px-6 py-2.5 rounded-xl font-semibold text-sm min-h-[44px] pointer-fine:hover:opacity-90 transition-colors"
        style={{ background: "var(--ds-brand)" }}
      >
        Proceed to Payment →
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />

          {/* Sheet */}
          <div className="relative w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-6 shadow-xl" style={{ background: "var(--ds-bg)" }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold" style={{ color: "var(--ds-text-heading)" }}>{plan.name} Plan</h2>
                <p className="text-sm" style={{ color: "var(--ds-text-subtle)" }}>
                  {formatPhp(plan.price)}/
                  {plan.interval === "per_deal" ? "deal closed" : plan.interval}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg min-w-[44px] min-h-[44px] flex items-center justify-center pointer-fine:hover:bg-[var(--ds-bg-soft)] transition-colors"
                aria-label="Close"
                style={{ color: "var(--ds-text-subtle)" }}
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm font-medium mb-3" style={{ color: "var(--ds-text-body)" }}>Choose payment method</p>

            <div className="grid grid-cols-2 gap-2 mb-5">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`flex flex-col justify-between gap-2 p-3 rounded-xl border-2 text-left transition-all min-h-[44px] ${
                    method === m.id
                      ? "border-[var(--ds-brand)] bg-[var(--ds-brand-softer)]"
                      : "pointer-fine:hover:border-[var(--ds-brand-medium)]"
                  }`}
                  style={method !== m.id ? { borderColor: "var(--ds-border)" } : undefined}
                >
                  {/* Logo row */}
                  <div className="h-6 flex items-center">
                    {"logoPair" in m ? (
                      <div className="flex items-center gap-1.5">
                        {m.logoPair.map((img) => (
                          <Image
                            key={img.src}
                            src={img.src}
                            alt=""
                            width={img.w}
                            height={img.h}
                            className="object-contain"
                          />
                        ))}
                      </div>
                    ) : (
                      <Image
                        src={m.logo}
                        alt={m.label}
                        width={m.logoW}
                        height={m.logoH}
                        className="object-contain"
                      />
                    )}
                  </div>
                  {/* Label + desc */}
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "var(--ds-text-heading)" }}>{m.label}</p>
                    <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>{m.desc}</p>
                  </div>
                </button>
              ))}
            </div>

            {error && (
              <p className="text-sm rounded-lg px-3 py-2 mb-4" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{error}</p>
            )}

            <button
              onClick={handlePay}
              disabled={!method || loading}
              className="w-full text-white rounded-xl py-3 font-semibold text-sm min-h-[44px] pointer-fine:hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              style={{ background: "var(--ds-brand)" }}
            >
              {loading
                ? "Redirecting to payment…"
                : method
                ? `Pay with ${PAYMENT_METHODS.find((m) => m.id === method)?.label}`
                : "Select a payment method"}
            </button>

            <p className="mt-3 text-center text-xs" style={{ color: "var(--ds-text-subtle)" }}>
              Secured by PayMongo · No card stored on our servers
            </p>
          </div>
        </div>
      )}
    </>
  );
}
