"use client";

import { usePathname, useRouter } from "next/navigation";

// Global FAB shown on all dashboard pages *except* pipeline (which has its own).
// On pipeline the board already renders a fixed FAB internally.
export default function FAB() {
  const pathname = usePathname();
  const router   = useRouter();

  // Pipeline has its own FAB; settings/deals/broker have no add-item context
  if (
    pathname.startsWith("/dashboard/pipeline") ||
    pathname.startsWith("/dashboard/settings") ||
    pathname.startsWith("/dashboard/broker") ||
    pathname.startsWith("/dashboard/deals/")
  ) return null;

  return (
    <button
      onClick={() => router.push("/dashboard/pipeline")}
      className="fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full bg-blue-600 text-white shadow-lg flex items-center justify-center hover:bg-blue-700 active:scale-95 transition-all md:hidden"
      aria-label="Go to pipeline"
    >
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
      </svg>
    </button>
  );
}
