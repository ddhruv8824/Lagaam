import type { NextConfig } from "next";

/**
 * LAGAAM is served under a sub-path so it can live at
 * https://ddhruvvv.tech/Lagaam (portfolio multi-zone). Set BASE_PATH="" to
 * serve from the domain root instead.
 */
const basePath = process.env.BASE_PATH ?? "/Lagaam";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
];

function trustedHosts(): string[] {
  const hosts = (process.env.TRUSTED_ORIGINS ?? "").split(",").map((h) => h.trim()).filter(Boolean);
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      hosts.push(new URL(process.env.NEXT_PUBLIC_SITE_URL).host);
    } catch {}
  }
  return [...new Set(hosts)];
}

const nextConfig: NextConfig = {
  basePath: basePath || undefined,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  poweredByHeader: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
      // Allow admin forms when the app is served through the portfolio domain rewrite.
      allowedOrigins: trustedHosts(),
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    if (!basePath) return [];
    return [{ source: "/", destination: basePath, permanent: false, basePath: false }];
  },
};

export default nextConfig;
