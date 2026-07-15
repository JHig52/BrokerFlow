"use client";

import { usePathname, useRouter } from "next/navigation";

// Global mobile FAB. It NAVIGATES to the pipeline (it does not add anything) —
// aria-label "Go to pipeline". Hidden on routes with no add-item context
// (settings/broker/deal-detail) and on pipeline, which renders its own FAB.
// F-08: visibility switches at the shell breakpoint `lg`, not `md`.
// F-09: flat brand fill — no gradients inside the CRM.
export default function FAB() {
  const pathname = usePathname();
  const router   = useRouter();

  if (
    pathname.startsWith("/dashboard/pipeline") ||
    pathname.startsWith("/dashboard/settings") ||
    pathname.startsWith("/dashboard/broker") ||
    pathname.startsWith("/dashboard/deals/")
  ) return null;

  return (
    <button
      onClick={() => router.push("/dashboard/pipeline")}
      className="fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full text-white shadow-lg flex items-center justify-center active:scale-95 transition-all lg:hidden"
      style={{ background: "var(--ds-brand)" }}
      aria-label="Go to pipeline"
    >
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
      </svg>
    </button>
  );
}
