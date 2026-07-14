"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function WelcomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleContinue() {
    setLoading(true);
    await fetch("/api/auth/welcome-seen", { method: "POST" }).catch(() => {});
    router.push("/dashboard/pipeline");
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-6 py-16">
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

        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 leading-none">
          You&apos;re in.
        </h1>

        <p className="text-sm text-gray-500 leading-relaxed">
          BrokerFlow is free during beta — no card, no GCash. Pricing comes later.
        </p>

        <button
          onClick={handleContinue}
          disabled={loading}
          className="w-full py-4 bg-gray-900 hover:bg-gray-800 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold text-center rounded-xl transition-all cursor-pointer"
        >
          Enter your pipeline →
        </button>
      </div>
    </div>
  );
}
