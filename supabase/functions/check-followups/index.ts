/**
 * Supabase Edge Function: check-followups
 *
 * Runs daily at 00:00 UTC (08:00 Manila time, UTC+8).
 * Finds deals that haven't moved stages in 3+ days and sends
 * Expo push notifications to the agent's device.
 *
 * Deploy:  supabase functions deploy check-followups
 * Schedule via Supabase dashboard → Edge Functions → check-followups → Schedule
 *   Cron expression: 0 0 * * *
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

interface Deal {
  id: string;
  buyer_name: string;
  user_id: string;
  stage: string;
  last_stage_change: string;
  snoozed_until: string | null;
}

interface Profile {
  id: string;
  expo_push_token: string | null;
}

Deno.serve(async (_req: Request) => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const cutoff = new Date(Date.now() - THREE_DAYS_MS).toISOString();
  const now    = new Date().toISOString();

  // Deals that haven't moved in 3+ days and aren't snoozed
  const { data: deals, error: dealsErr } = await supabase
    .from("deals")
    .select("id, buyer_name, user_id, stage, last_stage_change, snoozed_until")
    .neq("stage", "turned_over")
    .lt("last_stage_change", cutoff)
    .or(`snoozed_until.is.null,snoozed_until.lt.${now}`);

  if (dealsErr) {
    console.error("Failed to query deals:", dealsErr.message);
    return new Response(`Error: ${dealsErr.message}`, { status: 500 });
  }

  if (!deals?.length) {
    return new Response("No deals need follow-up today.", { status: 200 });
  }

  // Group deals by user_id
  const byUser = (deals as Deal[]).reduce<Record<string, Deal[]>>((acc, deal) => {
    (acc[deal.user_id] ??= []).push(deal);
    return acc;
  }, {});

  // Fetch push tokens for those users
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, expo_push_token")
    .in("id", Object.keys(byUser));

  const messages: object[] = [];

  for (const profile of (profiles ?? []) as Profile[]) {
    if (!profile.expo_push_token) continue;

    const userDeals = byUser[profile.id];
    const count = userDeals.length;
    const first = userDeals[0];

    const daysStale = Math.floor(
      (Date.now() - new Date(first.last_stage_change).getTime()) / 86400000,
    );

    messages.push({
      to: profile.expo_push_token,
      title:
        count === 1
          ? `Follow up: ${first.buyer_name}`
          : `${count} deals need attention`,
      body:
        count === 1
          ? `${first.buyer_name} hasn't moved in ${daysStale} days`
          : userDeals
              .slice(0, 3)
              .map((d) => d.buyer_name)
              .join(", ") + (count > 3 ? ` +${count - 3} more` : ""),
      sound: "default",
      data: {
        screen: count === 1 ? "DealDetail" : "FollowUps",
        dealId: count === 1 ? first.id : undefined,
      },
    });
  }

  if (messages.length) {
    const pushRes = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(messages),
    });

    if (!pushRes.ok) {
      console.error("Expo push failed:", await pushRes.text());
    }
  }

  return new Response(
    `Notified ${messages.length} agents about ${deals.length} deals.`,
    { status: 200 },
  );
});
