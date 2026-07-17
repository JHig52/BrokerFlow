// Every signInWithOtp call must route through /auth/callback so the code
// exchange sets session cookies before the user lands anywhere — pointing
// it at a bare path (or omitting it) leaves Supabase to fall back to the
// project's Site URL, which drops the session and strands the user on the
// marketing landing page instead of signing them in.
export function buildEmailRedirectTo(origin: string, next: string): string {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}
