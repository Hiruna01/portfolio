import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// Scripts and styles may only come from this site. Inline scripts are allowed because Next.js
// uses them to start the page; nothing the admin saves is ever rendered as HTML or script.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  // Project pages can show videos: files from https addresses, and YouTube (privacy mode) or Vimeo players.
  "media-src 'self' https:",
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // The chat launcher lives in the bottom-right corner, so Next's development badge moves to the left.
  devIndicators: { position: "bottom-left" },
  partialPrefetching: true,
  // The local development database ships its own WebAssembly files and must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    // Room for image uploads from the admin (the upload itself is capped at 4 MB).
    serverActions: { bodySizeLimit: "5mb" },
  },
  // The site is one page now. The old browse pages send visitors to their part of it.
  async redirects() {
    return [
      { source: "/about", destination: "/", permanent: false },
      { source: "/projects", destination: "/#projects", permanent: false },
      { source: "/articles", destination: "/#writing", permanent: false },
      { source: "/content", destination: "/#content", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
