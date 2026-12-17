import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self' https://www.patreon.com",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProduction
    ? [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
      ]
    : []),
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/play/windbell": ["./src/games/windbell/Windbell.html"],
    "/play/arcade/[game]": ["./src/games/arcade/*.html"],
  },
  cacheComponents: true,
  poweredByHeader: false,
  experimental: {
    // Don't keep dynamic pages in the browser after leaving them. Each visit fetches fresh data for the signed-in member.
    staleTimes: { dynamic: 0 },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/play/windbell",
        headers: [
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=()" },
          { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY.replace(
            "connect-src 'self'",
            "connect-src 'self' https://0.peerjs.com wss://0.peerjs.com"
          ) },
        ],
      },
    ];
  },
};

export default nextConfig;