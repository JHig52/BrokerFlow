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
    return [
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
