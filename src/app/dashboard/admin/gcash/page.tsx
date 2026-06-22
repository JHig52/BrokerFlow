import { createAdminClient, createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import GCashAdminTable from "./GCashAdminTable";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);

export default async function GCashAdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const email = user?.email ?? user?.user_metadata?.email ?? "";
  if (!email || !ADMIN_EMAILS.includes(email)) redirect("/dashboard");

  const admin = await createAdminClient();

  const { data, error } = await admin
    .from("profiles")
    .select("id, gcash_reference_number, subscription_status, created_at, updated_at, full_name, phone")
    .eq("subscription_status", "gcash_pending")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">GCash Pending Verification</h1>
        <p className="text-sm text-gray-500 mt-1">
          {data?.length ?? 0} account{(data?.length ?? 0) !== 1 ? "s" : ""} awaiting manual verification
        </p>
      </div>
      <GCashAdminTable rows={data ?? []} />
    </div>
  );
}
