// One-time backfill: link every existing deal with contact_id = null to a
// real Contact record (match by phone, else create from buyer_* fields).
// Run once after migration 021 is applied. Safe to re-run — it only
// touches deals where contact_id is still null.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1)]; })
);

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("63")) return digits;
  if (digits.startsWith("0")) return "63" + digits.slice(1);
  return "63" + digits;
}

function findMatchingContact(phone, contacts) {
  if (!phone) return null;
  const target = normalizePhone(phone);
  const match = contacts.find((c) => c.phone && normalizePhone(c.phone) === target);
  return match?.id ?? null;
}

const { data: deals, error: dealsError } = await admin
  .from("deals")
  .select("id, user_id, buyer_name, buyer_phone, buyer_email, buyer_occupation, buyer_address")
  .is("contact_id", null);

if (dealsError) { console.error(dealsError); process.exit(1); }
console.log(`Backfilling ${deals.length} deals...`);

const contactsByUser = new Map();

for (const deal of deals) {
  if (!contactsByUser.has(deal.user_id)) {
    const { data } = await admin.from("contacts").select("id, phone").eq("user_id", deal.user_id);
    contactsByUser.set(deal.user_id, data ?? []);
  }
  const contacts = contactsByUser.get(deal.user_id);

  let contactId = findMatchingContact(deal.buyer_phone, contacts);
  if (!contactId) {
    const { data: newContact, error } = await admin
      .from("contacts")
      .insert({
        user_id: deal.user_id,
        full_name: deal.buyer_name,
        phone: deal.buyer_phone,
        email: deal.buyer_email,
        occupation: deal.buyer_occupation,
        address: deal.buyer_address,
      })
      .select("id")
      .single();
    if (error) { console.error(`Failed to create contact for deal ${deal.id}:`, error); continue; }
    contactId = newContact.id;
    contacts.push({ id: contactId, phone: deal.buyer_phone });
  }

  const { error: updateError } = await admin.from("deals").update({ contact_id: contactId }).eq("id", deal.id);
  if (updateError) console.error(`Failed to link deal ${deal.id}:`, updateError);
}

console.log("Backfill complete.");
