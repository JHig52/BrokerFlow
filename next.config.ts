import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,

  images: {
    formats: ["image/avif", "image/webp"],
  },

  turbopack: {
    // Silence the workspace-root detection warning
    root: __dirname,
  },

  async headers() {
    // CSP is set per-request in proxy.ts (middleware); only non-CSP security
    // headers are set here as a static baseline.
    //
    // NOTE: this comment previously claimed the CSP used a nonce. It does not.
    // There is no nonce anywhere in the codebase. The live policy is
    // `script-src 'self' 'unsafe-inline' 'unsafe-eval'`, which permits inline
    // and eval'd script and therefore provides essentially no XSS protection —
    // the CSP's real value here is `frame-ancestors 'none'` and restricting
    // connect-src, not script control.
    //
    // Adding a nonce is not a comment change: it means generating one per
    // request in proxy.ts, forwarding it so Next.js stamps its own inline
    // bootstrap scripts, and only then dropping 'unsafe-inline'. 'unsafe-eval'
    // additionally needs checking against the dev/Turbopack runtime. Until that
    // work is done and verified in a browser, this comment describes what
    // actually ships rather than what was intended.
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-XSS-Protection", value: "1; mode=block" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // Long-lived cache for public/ assets (payment icons, SVGs)
        source: "/icons/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/(.*\\.svg|.*\\.png|.*\\.webp|.*\\.avif|.*\\.ico)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
