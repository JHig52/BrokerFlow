// Philippine mobile numbers get typed as 09XX..., 9XX..., +639XX..., or
// 639XX... interchangeably — normalize to a bare 63-prefixed digit string
// so any of those forms match the same contact.
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("63")) return digits;
  if (digits.startsWith("0")) return "63" + digits.slice(1);
  return "63" + digits;
}

// `phone` is nullable from the DB and optional in the client's ContactSuggestion
// shape, so both callers — POST /api/deals and AddDealModal's duplicate check —
// can pass their own row type without a cast.
export function findMatchingContact(
  phone: string | null | undefined,
  contacts: { id: string; phone?: string | null }[]
): string | null {
  if (!phone) return null;
  const target = normalizePhone(phone);
  const match = contacts.find((c) => c.phone && normalizePhone(c.phone) === target);
  return match?.id ?? null;
}
