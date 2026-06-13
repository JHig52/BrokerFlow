/**
 * Runs migration 002 via Supabase admin REST API.
 * Run once: npx tsx scripts/migrate.ts
 */
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey   = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing env vars");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function run() {
  // Run each DDL statement individually (Supabase REST doesn't support multi-statement)
  const statements = [
    `alter table public.deals add column if not exists buyer_phone text`,
    `alter table public.deals add column if not exists buyer_alt_phone text`,
    `alter table public.deals add column if not exists buyer_email text`,
    `alter table public.deals add column if not exists buyer_address text`,
    `alter table public.deals add column if not exists buyer_occupation text`,
    `alter table public.deals add column if not exists unit_no text`,
    `alter table public.deals add column if not exists reservation_fee bigint`,
    `alter table public.deals add column if not exists checked_docs text[] not null default '{}'`,
    `create table if not exists public.deal_activity (
      id uuid primary key default gen_random_uuid(),
      deal_id uuid not null references public.deals(id) on delete cascade,
      user_id uuid not null,
      type text not null,
      text text not null,
      by_name text,
      created_at timestamptz not null default now()
    )`,
    `alter table public.deal_activity enable row level security`,
    `do $$ begin
       if not exists (
         select 1 from pg_policies where tablename='deal_activity' and policyname='Users manage own deal activity'
       ) then
         create policy "Users manage own deal activity"
           on public.deal_activity for all using (user_id = auth.uid());
       end if;
     end $$`,
    `create index if not exists deal_activity_deal_id_created_at_idx on public.deal_activity (deal_id, created_at desc)`,
  ];

  for (const sql of statements) {
    const { error } = await admin.rpc("execute_sql", { query: sql }).single();
    if (error && !error.message?.includes("already exists") && !error.message?.includes("duplicate")) {
      // Try the pgmeta endpoint instead
      const res = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": serviceKey,
          "Authorization": `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({ query: sql }),
      });
      if (!res.ok) {
        const text = await res.text();
        // Ignore "already exists" errors
        if (!text.includes("already exists") && !text.includes("duplicate")) {
          console.error(`✗ Failed: ${sql.slice(0, 60)}...`);
          console.error(text);
          process.exit(1);
        }
      }
    }
    console.log(`✓ ${sql.slice(0, 60).replace(/\n/g, " ")}...`);
  }

  console.log("\n✅ Migration 002 complete.");
}

run().catch(console.error);
