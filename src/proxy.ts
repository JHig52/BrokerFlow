import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isDevBypassActive } from "@/lib/auth-env";

// No nonce is used. `'unsafe-inline' 'unsafe-eval'` in script-src means this
// policy does NOT meaningfully constrain script execution — treat frame-ancestors
// and connect-src as the parts doing real work here. See the note in
// next.config.ts for what adding a nonce would involve.
function buildCsp(): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.lemonsqueezy.com",
    "frame-ancestors 'none'",
  ].join("; ");
}

function applySecurityHeaders(res: NextResponse): void {
  res.headers.set("Content-Security-Policy", buildCsp());
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // --- Origin guard ---
  // Reject API requests from foreign origins. Exemption: /api/webhooks/ receives
  // server-to-server calls that carry no Origin header, so the guard only fires
  // when an Origin header IS present and doesn't match.
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/webhooks/")) {
    const origin = request.headers.get("origin");
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
    if (origin && appUrl) {
      const allowed = [appUrl, "http://localhost:3000", "http://localhost:3001"];
      if (!allowed.includes(origin)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Skip auth enforcement when Supabase isn't configured (local dev without credentials)
  if (!supabaseUrl || supabaseUrl.startsWith("your_") || !supabaseKey || supabaseKey.startsWith("your_")) {
    const res = NextResponse.next({ request });
    applySecurityHeaders(res);
    return res;
  }

  // API routes handle their own auth — no session check needed here
  if (pathname.startsWith("/api/")) {
    const res = NextResponse.next({ request });
    applySecurityHeaders(res);
    return res;
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protected routes
  const protectedPaths = ["/dashboard", "/checkout"];
  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
  if (!user && isProtected && !isDevBypassActive()) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/otp";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Already authed users hitting auth pages → dashboard.
  // /auth/welcome is exempt: the OTP flow pushes here immediately after
  // verifyOtp() sets the session cookies, so the middleware would otherwise
  // bounce the user to /dashboard before the welcome screen ever renders.
  const AUTH_EXEMPT = ["/auth/welcome", "/auth/callback"];
  if (user && pathname.startsWith("/auth") && !AUTH_EXEMPT.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  applySecurityHeaders(supabaseResponse);
  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
