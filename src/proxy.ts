import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'nonce-${nonce}' 'unsafe-inline'`,
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.lemonsqueezy.com",
    "frame-ancestors 'none'",
  ].join("; ");
}

function applySecurityHeaders(res: NextResponse, nonce: string): void {
  res.headers.set("x-nonce", nonce);
  res.headers.set("Content-Security-Policy", buildCsp(nonce));
}

function generateNonce(): string {
  // 16 raw random bytes → base64 (128 bits of entropy)
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64");
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = generateNonce();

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
    applySecurityHeaders(res, nonce);
    return res;
  }

  // API routes handle their own auth — no session check needed here
  if (pathname.startsWith("/api/")) {
    const res = NextResponse.next({ request });
    applySecurityHeaders(res, nonce);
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
  const isDevBypass = process.env.NODE_ENV === "development" && !!process.env.DEV_USER_ID;

  if (!user && isProtected && !isDevBypass) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/otp";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Already authed users hitting auth pages → dashboard
  if (user && pathname.startsWith("/auth")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  applySecurityHeaders(supabaseResponse, nonce);
  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
