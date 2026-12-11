import type { NextConfig } from "next";

/**
 * Sicherheits-Header für alle Seiten.
 * Die CSP sperrt nur, was nichts kaputt macht (Einbetten, <base>, Plugins). Eine strenge Script-Policy
 * braucht Nonces und wird erst gesetzt, wenn wir sie mit Scanner (Tesseract, WebAssembly) getestet haben.
 */
const SICHERHEITS_HEADER = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kamera nur für Yarnit selbst (Scanner), Mikrofon und Standort gar nicht.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SICHERHEITS_HEADER }];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
