import type { SupabaseClient } from "@supabase/supabase-js";

export type AuditEventType =
  | "gcash_submitted"
  | "beta_redeemed"
  | "subscription_updated"
  | "unlock_granted"
  | "unlock_revoked";

interface AuditEventParams {
  userId: string | null;
  eventType: AuditEventType;
  payload?: Record<string, unknown>;
  ip?: string;
}

/**
 * Fire-and-forget audit log insert using the admin (service-role) client.
 * Never throws — a failed audit write must not break the caller.
 */
export async function logAuditEvent(
  adminClient: SupabaseClient,
  params: AuditEventParams,
): Promise<void> {
  const { error } = await adminClient.from("audit_events").insert({
    user_id:    params.userId,
    event_type: params.eventType,
    payload:    params.payload ?? null,
    ip:         params.ip ?? null,
  });
  if (error) console.error("[audit] failed to write event", params.eventType, error.message);
}
