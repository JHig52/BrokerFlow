// Soft-deleted (deleted_at) and archived (archived_at) deals must never appear
// in an "active pipeline" query — every query that lists a user's live deals
// should apply this so deletes/archives can't silently reappear on refetch.
export function applyActiveDealsFilter<T extends { is(column: string, value: null): T }>(
  query: T
): T {
  return query.is("deleted_at", null).is("archived_at", null);
}
