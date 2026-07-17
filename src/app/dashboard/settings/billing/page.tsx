import { createAdminClient, createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import BillingView, { type BillingProfile } from "@/components/billing/BillingView";

async function getBillingProfile(userId: string): Promise<BillingProfile> {
  // Dev bypass — show as fully unlocked so the billing page is usable in dev
  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    return {
      is_unlocked:            true,
      payment_verified:       true,
      subscription_status:    "active",
      subscription_id:        null,
      gcash_reference_number: null,
    };
  }

  const admin = await createAdminClient();

  // Try full query including migration-009 columns
  let { data, error } = await admin
    .from("profiles")
    .select("is_unlocked, payment_verified, subscription_status, subscription_id, gcash_reference_number")
    .eq("id", userId)
    .single();

  // Migration 009 not applied — fall back to just is_unlocked
  if (error?.message?.includes("does not exist")) {
    const { data: fallback } = await admin
      .from("profiles")
      .select("is_unlocked")
      .eq("id", userId)
      .single();
    data = fallback as typeof data;
    error = null;
  }

  return {
    is_unlocked:             data?.is_unlocked            ?? false,
    payment_verified:        data?.payment_verified        ?? false,
    subscription_status:     data?.subscription_status     ?? "inactive",
    subscription_id:         data?.subscription_id         ?? null,
    gcash_reference_number:  data?.gcash_reference_number  ?? null,
  };
}

export default async function BillingPage() {
  let userId: string;

  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    userId = process.env.DEV_USER_ID;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/auth/otp");
    userId = user.id;
  }

  const profile = await getBillingProfile(userId);
  const freeBetaMode = process.env.NEXT_PUBLIC_FREE_BETA_MODE === "true";
  return <BillingView profile={profile} freeBetaMode={freeBetaMode} />;
}
