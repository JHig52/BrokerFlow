import { createAdminClient, createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import GCashAdminTable from "./GCashAdminTable";
import PageHeader from "@/components/ui/PageHeader";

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

  const count = data?.length ?? 0;

  return (
    <div className="min-h-screen" style={{ background: "var(--ds-bg-soft)" }}>
      <PageHeader
        eyebrow="Admin"
        title="GCash Verification"
      >
        <p className="text-sm mt-1" style={{ color: "var(--ds-text-subtle)" }}>
          {count} account{count !== 1 ? "s" : ""} awaiting manual verification
        </p>
      </PageHeader>
      <div className="max-w-2xl mx-auto px-4 py-5">
        <GCashAdminTable rows={data ?? []} />
      </div>
    </div>
  );
}
