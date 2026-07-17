"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext } from "@/lib/redirect";

function WelcomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const [loading, setLoading] = useState(false);

  async function handleContinue() {
    setLoading(true);
    await fetch("/api/auth/welcome-seen", { method: "POST" }).catch(() => {});
    router.push(next);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-16" style={{ background: "var(--ds-bg)" }}>
      <div className="w-full max-w-sm space-y-8 text-center">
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

        <h1 className="text-4xl font-extrabold tracking-tight leading-none" style={{ color: "var(--ds-text-heading)" }}>
          You&apos;re in.
        </h1>

        <p className="text-sm leading-relaxed" style={{ color: "var(--ds-text-subtle)" }}>
          BrokerFlow is free during beta — no card, no GCash. Pricing comes later.
        </p>

        <button
          onClick={handleContinue}
          disabled={loading}
          className="w-full py-4 min-h-[44px] pointer-fine:hover:opacity-90 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold text-center rounded-xl transition-all cursor-pointer"
          style={{ background: "var(--ds-text-heading)" }}
        >
          Enter your pipeline →
        </button>
      </div>
    </div>
  );
}

export default function WelcomePage() {
  return (
    <Suspense>
      <WelcomeContent />
    </Suspense>
  );
}
