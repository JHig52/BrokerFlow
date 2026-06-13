/**
 * Unlocks a tester account by phone number OR email.
 * Sets is_unlocked=true, subscription_status='active', payment_verified=true.
 *
 * Usage:
 *   npx tsx scripts/unlock-tester.ts friend@gmail.com
 *   npx tsx scripts/unlock-tester.ts friend@gmail.com +639171234567
 *   npx tsx scripts/unlock-tester.ts +639171234567
 */
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey  = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const phones = process.argv.slice(2);
if (phones.length === 0) {
  console.error("Usage: npx tsx scripts/unlock-tester.ts +639171234567 [+639189876543 ...]");
  process.exit(1);
}

async function unlock(identifier: string) {
  const isEmail = identifier.includes("@");
  const normalized = isEmail ? identifier.toLowerCase() : (identifier.startsWith("+") ? identifier : `+${identifier}`);

  // 1. Find user in auth by email or phone
  const { data: { users }, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw listErr;

  const user = isEmail
    ? users.find((u) => u.email?.toLowerCase() === normalized)
    : users.find((u) => u.phone === normalized);

  if (!user) {
    console.warn(`  ✗  ${normalized} — no auth user found (have they signed in at least once?)`);
    return;
  }

  // 2. Upsert profile row (in case trigger didn't fire)
  await admin.from("profiles").upsert(
    { id: user.id },
    { onConflict: "id", ignoreDuplicates: true }
  );

  // 3. Unlock
  const { error } = await admin.from("profiles").update({
    is_unlocked:         true,
    subscription_status: "active",
    payment_verified:    true,
  }).eq("id", user.id);

  if (error) {
    console.error(`  ✗  ${normalized} (${user.id}) — ${error.message}`);
  } else {
    console.log(`  ✓  ${normalized} (${user.id}) — unlocked`);
  }
}

(async () => {
  console.log(`\nUnlocking ${phones.length} tester(s)...\n`);
  for (const phone of phones) {
    await unlock(phone);
  }
  console.log("\nDone.\n");
  console.log("Note: the user must have signed in at least once before this script can find them.");
})();
