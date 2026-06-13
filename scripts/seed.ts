/**
 * Seeds a dev user and placeholder deals into Supabase.
 * Run once: npx tsx scripts/seed.ts
 * Outputs DEV_USER_ID — paste it into .env.local
 */
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey   = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function run() {
  // 1. Create or fetch dev user
  const DEV_EMAIL = "dev@brokerflow.local";
  let userId: string;

  const { data: existing } = await admin.auth.admin.listUsers();
  const found = existing?.users.find((u) => u.email === DEV_EMAIL);

  if (found) {
    userId = found.id;
    console.log(`✓ Dev user already exists: ${userId}`);
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: DEV_EMAIL,
      password: "brokerflow-dev-2026",
      email_confirm: true,
      user_metadata: { name: "Dev Agent" },
    });
    if (error || !data.user) {
      console.error("Failed to create dev user:", error);
      process.exit(1);
    }
    userId = data.user.id;
    console.log(`✓ Created dev user: ${userId}`);
  }

  // 2. Upsert profile row (trigger may not fire for admin-created users)
  const { error: profileError } = await admin
    .from("profiles")
    .upsert(
      { id: userId, full_name: "Dev Agent", phone: "+639000000000" },
      { onConflict: "id" }
    );
  if (profileError) console.warn("Profile upsert warning:", profileError.message);
  else console.log("✓ Dev profile upserted");

  // 3. Upsert an active subscription so dashboard layout lets dev user through
  const { error: subError } = await admin
    .from("subscriptions")
    .upsert(
      {
        user_id: userId,
        plan_id: "solo_monthly",
        status: "active",
        amount: 49900,
        activated_at: new Date().toISOString(),
        current_period_end: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        reference_number: `DEV-${userId.slice(0, 8)}`,
        // Always reset billing-state fields so re-seeding restores a clean slate
        paused_at: null,
        paused_months_used: 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "reference_number" }
    );
  if (subError) console.warn("Subscription upsert warning:", subError.message);
  else console.log("✓ Dev subscription active");

  // 3. Clear existing dev deals
  await admin.from("deals").delete().eq("user_id", userId);
  console.log("✓ Cleared existing dev deals");

  // 3. Insert placeholder deals
  const deals = [
    {
      user_id: userId, stage: "new_lead", buyer_name: "Maria Santos",
      project: "Shore Residences", developer: "SMDC", unit_type: "1 Bedroom",
      floor_level: "12th Floor", unit_no: "12B", unit_price: 480000000,
      financing_type: "bank_loan", reservation_fee: 2000000,
      buyer_phone: "+63 917 123 4567", buyer_alt_phone: "+63 998 765 4321",
      buyer_email: "maria.santos@gmail.com",
      buyer_address: "123 Mabini St, Pasig City, Metro Manila",
      buyer_occupation: "Registered Nurse, Makati Medical Center",
      notes: "Referred by Jun Reyes. Best time to call: evenings after 7pm.",
      checked_docs: ["valid_id_1", "tin"],
    },
    {
      user_id: userId, stage: "new_lead", buyer_name: "Jose Reyes",
      project: "Vermosa", developer: "Ayala Land", unit_type: "Lot",
      floor_level: "", unit_no: "Block 3 Lot 5", unit_price: 350000000,
      financing_type: "bank_loan", buyer_phone: "+63 917 888 0001",
      checked_docs: [],
    },
    {
      user_id: userId, stage: "new_lead", buyer_name: "Ana Lim",
      project: "Grass Residences", developer: "SMDC", unit_type: "Studio",
      floor_level: "8th Floor", unit_no: "8A", unit_price: 290000000,
      financing_type: "pagibig", buyer_phone: "+63 919 555 0002",
      checked_docs: [],
    },
    {
      user_id: userId, stage: "site_visit_scheduled", buyer_name: "Ramon Cruz",
      project: "Mezza II", developer: "SMDC", unit_type: "1 Bedroom",
      floor_level: "3rd Floor", unit_no: "3F", unit_price: 320000000,
      financing_type: "bank_loan", buyer_phone: "+63 917 444 0003",
      checked_docs: ["valid_id_1"],
    },
    {
      user_id: userId, stage: "site_visit_scheduled", buyer_name: "Luz Villanueva",
      project: "Woodlands", developer: "DMCI", unit_type: "Lot",
      floor_level: "", unit_no: "Lot 12", unit_price: 280000000,
      financing_type: "in_house", buyer_phone: "+63 918 222 0004",
      checked_docs: [],
    },
    {
      user_id: userId, stage: "site_visit_done", buyer_name: "Pedro Ocampo",
      project: "Alea Residences", developer: "Filinvest", unit_type: "2 Bedroom",
      floor_level: "21st Floor", unit_no: "21C", unit_price: 620000000,
      financing_type: "bank_loan", buyer_phone: "+63 917 333 0005",
      checked_docs: ["valid_id_1", "valid_id_2"],
    },
    {
      user_id: userId, stage: "site_visit_done", buyer_name: "Cora Mendoza",
      project: "Wind Residences", developer: "DMCI", unit_type: "1 Bedroom",
      floor_level: "9th Floor", unit_no: "9D", unit_price: 310000000,
      financing_type: "in_house", buyer_phone: "+63 920 111 0006",
      checked_docs: ["valid_id_1"],
    },
    {
      user_id: userId, stage: "reservation_fee_paid", buyer_name: "Tony Bautista",
      project: "Bloom Residences", developer: "Megaworld", unit_type: "Studio",
      floor_level: "14th Floor", unit_no: "14B", unit_price: 320000000,
      financing_type: "in_house", reservation_fee: 1500000,
      buyer_phone: "+63 912 888 7766", buyer_email: "tony.bautista@yahoo.com",
      buyer_address: "45 Dela Rosa St, Quezon City",
      buyer_occupation: "OFW — Saudi Arabia (Seafarer)",
      checked_docs: ["valid_id_1", "valid_id_2", "tin", "poi"],
    },
    {
      user_id: userId, stage: "reservation_fee_paid", buyer_name: "Nelia Castillo",
      project: "Suntrust Shanata", developer: "Suntrust", unit_type: "Lot",
      floor_level: "", unit_no: "Lot 7", unit_price: 180000000,
      financing_type: "pagibig", buyer_phone: "+63 921 777 0008",
      checked_docs: ["valid_id_1", "tin"],
    },
    {
      user_id: userId, stage: "cts_signed", buyer_name: "Ben Aguilar",
      project: "Tivoli Garden", developer: "Megaworld", unit_type: "1 Bedroom",
      floor_level: "6th Floor", unit_no: "6A", unit_price: 520000000,
      financing_type: "bank_loan", buyer_phone: "+63 917 666 0009",
      checked_docs: ["valid_id_1", "valid_id_2", "tin", "poi", "emp_cert"],
    },
    {
      user_id: userId, stage: "loan_financing", buyer_name: "Clara Dela Cruz",
      project: "The Trion Towers", developer: "Megaworld", unit_type: "2 Bedroom",
      floor_level: "2nd Floor", unit_no: "2C", unit_price: 950000000,
      financing_type: "bank_loan", reservation_fee: 5000000,
      buyer_phone: "+63 919 555 2233", buyer_email: "clara.delacruz@bpi.com.ph",
      buyer_address: "78 F. Torres St, Davao City",
      buyer_occupation: "Bank Manager, BPI Davao",
      notes: "BPI loan application submitted. Approval window: 45 days. Deadline: July 4.",
      checked_docs: ["valid_id_1", "valid_id_2", "tin", "poi", "emp_cert", "credit"],
    },
    {
      user_id: userId, stage: "loan_financing", buyer_name: "Ryan Flores",
      project: "Lancaster New City", developer: "Filinvest", unit_type: "Lot",
      floor_level: "", unit_no: "Lot 3", unit_price: 220000000,
      financing_type: "pagibig", buyer_phone: "+63 916 444 0011",
      checked_docs: ["valid_id_1", "valid_id_2", "tin", "poi"],
    },
    {
      user_id: userId, stage: "rfo", buyer_name: "Grace Navarro",
      project: "Jazz Residences", developer: "SMDC", unit_type: "1 Bedroom",
      floor_level: "18th Floor", unit_no: "18A", unit_price: 480000000,
      financing_type: "in_house", buyer_phone: "+63 918 333 0012",
      checked_docs: ["valid_id_1", "valid_id_2", "tin", "poi"],
    },
    {
      user_id: userId, stage: "turned_over", buyer_name: "Mark Tan",
      project: "Sail Residences", developer: "SMDC", unit_type: "Studio",
      floor_level: "5th Floor", unit_no: "5B", unit_price: 260000000,
      financing_type: "bank_loan", buyer_phone: "+63 917 222 0013",
      checked_docs: ["valid_id_1", "valid_id_2", "tin", "poi", "emp_cert", "credit"],
    },
  ];

  const { data: inserted, error: insertError } = await admin
    .from("deals")
    .insert(deals)
    .select("id, buyer_name");

  if (insertError) {
    console.error("Failed to insert deals:", insertError);
    process.exit(1);
  }

  console.log(`✓ Seeded ${inserted?.length} deals`);

  // 4. Write DEV_USER_ID to .env.local
  const envPath = path.resolve(process.cwd(), ".env.local");
  let envContent = fs.readFileSync(envPath, "utf-8");

  if (envContent.includes("DEV_USER_ID=")) {
    envContent = envContent.replace(/^DEV_USER_ID=.*/m, `DEV_USER_ID=${userId}`);
  } else {
    envContent += `\n# Dev\nDEV_USER_ID=${userId}\n`;
  }

  fs.writeFileSync(envPath, envContent);
  console.log(`✓ Wrote DEV_USER_ID=${userId} to .env.local`);
  console.log("\n🎉 Seed complete. Restart your dev server.");
}

run().catch(console.error);
