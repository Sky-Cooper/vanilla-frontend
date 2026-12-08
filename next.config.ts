import type { NextConfig } from "next";

const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85],
    deviceSizes: [420, 640, 768, 1024, 1280, 1600, 1920],
    localPatterns: [{ pathname: "/brand/**" }, { pathname: "/media/**", search: "" }],
    dangerouslyAllowLocalIP: true,
  },
  async rewrites() {
    return [
      { source: "/api/:path*/", destination: `${BACKEND}/api/:path*/` },
      { source: "/api/:path*", destination: `${BACKEND}/api/:path*` },
      { source: "/media/:path*", destination: `${BACKEND}/media/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  poweredByHeader: false,
  // Django's REST routes end with "/": keep it when proxying /api/* (otherwise POSTs get a 308 to a slash-less URL).
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
