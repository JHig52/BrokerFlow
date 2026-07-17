"use client";

import { useState } from "react";
import Link from "next/link";
import GCashModal from "@/components/billing/GCashModal";
import Card from "@/components/ui/Card";

export interface BillingProfile {
  is_unlocked: boolean;
  payment_verified: boolean;
  subscription_status: string;
  subscription_id: string | null;
  gcash_reference_number: string | null;
}

interface Props {
  profile: BillingProfile;
  freeBetaMode?: boolean;
}

const LS_CHECKOUT_URL = process.env.NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL ?? "/checkout";

function statusLabel(profile: BillingProfile): { label: string; bg: string; text: string; description: string } {
  if (profile.subscription_status === "gcash_pending") {
    return {
      label: "Pending Verification",
      bg: "var(--ds-warning-bg)",
      text: "var(--ds-warning)",
      description: profile.payment_verified
        ? "Payment verified."
        : "GCash payment received. Our team will verify within 24 hours.",
    };
  }
  if (!profile.is_unlocked) {
    return { label: "Locked", bg: "var(--ds-bg-soft)", text: "var(--ds-text-subtle)", description: "Subscribe to unlock your account." };
  }
  if (profile.subscription_status === "active") {
    return { label: "Active", bg: "var(--ds-success-bg)", text: "var(--ds-success)", description: "Your subscription is active." };
  }
  return { label: "Inactive", bg: "var(--ds-danger-bg)", text: "var(--ds-danger)", description: "Subscription is inactive." };
}

export default function BillingView({ profile, freeBetaMode = false }: Props) {
  const [gcashOpen, setGcashOpen] = useState(false);
  const [localProfile, setLocalProfile] = useState(profile);
  const status = statusLabel(localProfile);

  if (freeBetaMode) {
    return (
      <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
        <div className="sticky top-0 z-20" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
          <div className="max-w-3xl mx-auto px-4 pt-4 pb-4">
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/settings"
                className="p-1 -ml-1 transition-colors"
                style={{ color: "var(--ds-text-subtle)" }}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                </svg>
              </Link>
              <div>
                <h1 className="text-xl font-bold" style={{ color: "var(--ds-text-heading)" }}>Billing</h1>
                <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>Manage your BrokerFlow subscription</p>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-5">
          <Card padding="md" radius="lg">
            <span
              className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full mb-3"
              style={{
                color: "var(--ds-info)",
                background: "var(--ds-info-bg)",
                border: "1px solid var(--ds-info-border)",
              }}
            >
              Beta · Free
            </span>
            <h2 className="text-xl font-bold" style={{ color: "var(--ds-text-heading)" }}>Free access — no billing right now</h2>
            <p className="text-sm mt-1" style={{ color: "var(--ds-text-subtle)" }}>
              BrokerFlow is free while in beta. There&apos;s nothing to manage here — pricing comes later.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  function handleGCashUnlocked() {
    setGcashOpen(false);
    setLocalProfile((p) => ({
      ...p,
      is_unlocked: true,
      payment_verified: false,
      subscription_status: "gcash_pending",
    }));
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      {/* Header */}
      <div className="sticky top-0 z-20" style={{ background: "var(--ds-bg)", borderBottom: "1px solid var(--ds-border)" }}>
        <div className="max-w-3xl mx-auto px-4 pt-4 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/settings"
              className="p-1 -ml-1 transition-colors"
              style={{ color: "var(--ds-text-subtle)" }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </Link>
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--ds-text-heading)" }}>Billing</h1>
              <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>Manage your BrokerFlow subscription</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">

        {/* Status card */}
        <Card padding="md" radius="lg">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--ds-text-subtle)" }}>Account Status</p>
              <h2 className="text-xl font-bold" style={{ color: "var(--ds-text-heading)" }}>BrokerFlow Pro</h2>
              <p className="text-sm mt-1" style={{ color: "var(--ds-text-subtle)" }}>{status.description}</p>
            </div>
            <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: status.bg, color: status.text }}>
              {status.label}
            </span>
          </div>

          {localProfile.gcash_reference_number && (
            <div className="mt-4 pt-4 flex justify-between text-sm" style={{ borderTop: "1px solid var(--ds-border)" }}>
              <span style={{ color: "var(--ds-text-subtle)" }}>GCash Reference</span>
              <span className="font-mono text-xs px-2 py-0.5 rounded" style={{ color: "var(--ds-text-body)", background: "var(--ds-bg-soft)" }}>
                {localProfile.gcash_reference_number}
              </span>
            </div>
          )}

          {localProfile.subscription_id && (
            <div className="mt-4 pt-4 flex justify-between text-sm" style={{ borderTop: "1px solid var(--ds-border)" }}>
              <span style={{ color: "var(--ds-text-subtle)" }}>Subscription ID</span>
              <span className="font-mono text-xs truncate max-w-[180px]" style={{ color: "var(--ds-text-subtle)" }}>
                {localProfile.subscription_id}
              </span>
            </div>
          )}
        </Card>

        {/* Actions */}
        <Card padding="none" radius="lg" className="overflow-hidden">

          {!localProfile.is_unlocked && (
            <>
              <a
                href={LS_CHECKOUT_URL}
                className="flex items-center justify-between px-5 py-4 transition-colors"
                style={{ borderBottom: "1px solid var(--ds-border)" }}
              >
                <div>
                  <p className="text-sm font-semibold" style={{ color: "var(--ds-brand)" }}>Subscribe (Card / PayPal)</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>GCash Virtual Cards accepted · ₱499/month</p>
                </div>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-brand-medium)" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </a>
              <button
                onClick={() => setGcashOpen(true)}
                className="w-full flex items-center justify-between px-5 py-4 transition-colors text-left"
              >
                <div>
                  <p className="text-sm font-semibold" style={{ color: "var(--ds-text-heading)" }}>Pay via GCash Transfer</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--ds-text-subtle)" }}>Manual transfer · audited within 24 hours</p>
                </div>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-text-subtle)" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            </>
          )}

          {localProfile.is_unlocked && localProfile.subscription_status === "active" && (
            <div className="px-5 py-4">
              <p className="text-xs" style={{ color: "var(--ds-text-subtle)" }}>
                Your subscription is managed by Lemon Squeezy. To cancel, contact{" "}
                <a href="mailto:support@brokerflow.ph" className="underline" style={{ color: "var(--ds-brand)" }}>
                  support@brokerflow.ph
                </a>
                .
              </p>
            </div>
          )}

          {localProfile.is_unlocked && localProfile.subscription_status === "gcash_pending" && !localProfile.payment_verified && (
            <div className="px-5 py-4 flex items-start gap-3">
              <div className="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--ds-warning-bg)" }}>
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--ds-warning)" }} />
              </div>
              <p className="text-sm" style={{ color: "var(--ds-text-body)" }}>
                Your GCash transfer is being audited. Your account is unlocked while we verify.
                This usually takes less than 24 hours.
              </p>
            </div>
          )}
        </Card>

        {/* Pricing note for locked accounts */}
        {!localProfile.is_unlocked && (
          <p className="text-xs text-center px-4" style={{ color: "var(--ds-text-subtle)" }}>
            ₱499/month · Cancel anytime · All major payment methods accepted
          </p>
        )}
      </div>

      {gcashOpen && (
        <GCashModal onClose={() => setGcashOpen(false)} onUnlocked={handleGCashUnlocked} />
      )}
    </div>
  );
}
