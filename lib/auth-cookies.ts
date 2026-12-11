/**
 * Einstellungen für die Anmelde-Cookies von Supabase.
 * HttpOnly: JavaScript im Browser kann die Tokens nicht lesen (wir brauchen sie nur auf dem Server).
 * Secure: nur über HTTPS (ausser lokal auf http://localhost).
 */
export const AUTH_COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
} as const;
