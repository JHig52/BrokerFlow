"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[BrokerFlow] Dashboard error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="rounded-2xl p-8 max-w-sm w-full text-center" style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)" }}>
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "var(--ds-danger-bg)" }}>
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--ds-danger)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <h2 className="text-base font-bold mb-1" style={{ color: "var(--ds-text-heading)" }}>Something went wrong</h2>
        <p className="text-sm mb-6" style={{ color: "var(--ds-text-subtle)" }}>
          This page ran into a problem. You can try again or go back to your pipeline.
        </p>
        <div className="flex gap-3">
          <button
            onClick={reset}
            className="flex-1 py-3 text-sm font-semibold rounded-xl min-h-[44px] pointer-fine:hover:bg-[var(--ds-bg-soft)] transition-colors"
            style={{ border: "1px solid var(--ds-border)", color: "var(--ds-text-body)" }}
          >
            Try again
          </button>
          <Link
            href="/dashboard/pipeline"
            className="flex-1 py-3 text-white text-sm font-semibold rounded-xl transition-colors text-center min-h-[44px] flex items-center justify-center pointer-fine:hover:opacity-90"
            style={{ background: "var(--ds-brand)" }}
          >
            Go to Pipeline
          </Link>
        </div>
      </div>
    </div>
  );
}
