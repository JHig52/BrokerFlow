import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BottomNav from "@/components/layout/BottomNav";
import SideNav from "@/components/layout/SideNav";
import FAB from "@/components/layout/FAB";
import BetaBadge from "@/components/layout/BetaBadge";
import DashboardDataProvider from "@/components/providers/DashboardDataProvider";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isDev = process.env.NODE_ENV === "development" && !!process.env.DEV_USER_ID;

  if (!isDev) {
    // Auth check — unauthenticated users always go to login
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/auth/otp");
    // Authenticated users always reach the dashboard.
    // Free tier: no subscription required. Feature limits are enforced
    // inside each page/component rather than at the layout gate.
  }

  return (
    <DashboardDataProvider>
      <div className="min-h-screen lg:flex">
        {/* Desktop sidebar — hidden on mobile, fixed on lg+ */}
        <SideNav />

        {/* Content area — shifts right on desktop to clear the sidebar */}
        <div className="flex-1 min-w-0 pb-16 lg:pb-0 lg:pl-56">
          <BetaBadge />
          {children}
          <FAB />
          <BottomNav />
        </div>
      </div>
    </DashboardDataProvider>
  );
}
