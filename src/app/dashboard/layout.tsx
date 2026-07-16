import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavShell from "@/components/layout/NavShell";
import FAB from "@/components/layout/FAB";
import BetaBadge from "@/components/layout/BetaBadge";
import DashboardDataProvider from "@/components/providers/DashboardDataProvider";
import ToastProvider from "@/components/ui/ToastProvider";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isDev = process.env.NODE_ENV === "development" && !!process.env.DEV_USER_ID;

  if (!isDev) {
    // Auth check — unauthenticated users always go to login
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/auth/otp");
    // Authenticated users always reach the dashboard — no subscription
    // check, no feature gate. The product is 100% free during beta
    // (see NEXT_PUBLIC_FREE_BETA_MODE in CLAUDE.md).
  }

  return (
    <DashboardDataProvider>
      <ToastProvider>
        <div className="min-h-screen lg:flex">
          {/* Unified nav shell: sidebar ≥lg, bottom tab bar <lg, single FollowUpDrawer mount */}
          <NavShell />

          {/* Content area — shifts right on desktop to clear the sidebar */}
          <div className="flex-1 min-w-0 pb-16 lg:pb-0 lg:pl-56">
            <BetaBadge />
            {children}
            <FAB />
          </div>
        </div>
      </ToastProvider>
    </DashboardDataProvider>
  );
}
