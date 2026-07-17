/**
 * Sanitize a post-login `next` destination.
 * Only internal absolute paths (single leading slash) are allowed, so a crafted
 * `?next=//evil.com` or `?next=https://evil.com` can't turn the login flow into
 * an open redirect. Falls back to the pipeline on anything suspicious.
 */
export function safeNext(
  next: string | null | undefined,
  fallback = "/dashboard/pipeline",
): string {
  if (!next) return fallback;
  if (!next.startsWith("/")) return fallback;   // must be a local path
  if (next.startsWith("//")) return fallback;   // protocol-relative URL
  if (next.startsWith("/\\")) return fallback;  // backslash trick
  return next;
}
