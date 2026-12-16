import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type User } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { AUTH_COOKIE_OPTIONS } from "./auth-cookies";
import { darfRein } from "./zugang";

/**
 * Login über Supabase Auth. Alles läuft auf dem Server (Server Actions), die Sitzung liegt in Cookies.
 * Braucht SUPABASE_URL und SUPABASE_PUBLISHABLE_KEY (Publishable Key, nicht der Secret Key).
 */

const URL = process.env.SUPABASE_URL;
const PUBLISHABLE = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

export function authKonfiguriert(): boolean {
  return Boolean(URL && PUBLISHABLE);
}

/** Supabase-Client mit der Sitzung der angemeldeten Person (aus den Cookies). */
export async function authClient() {
  if (!authKonfiguriert()) throw new Error("SUPABASE_URL und SUPABASE_PUBLISHABLE_KEY fehlen in .env.local");
  const store = await cookies();
  // Der Client liest die Sitzung schon beim Erstellen mit Date.now(): darf nicht im Prerender laufen.
  await io();
  return createServerClient(URL!, PUBLISHABLE!, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (liste) => {
        try {
          for (const { name, value, options } of liste) store.set(name, value, options);
        } catch {
          // In Server Components darf man keine Cookies setzen; proxy.ts frischt die Sitzung auf.
        }
      },
    },
  });
}

/** Angemeldete Person oder null. Wer nicht auf der Zugangsliste steht (lib/zugang.ts), gilt als nicht angemeldet. */
export async function aktuellePerson() {
  if (!authKonfiguriert()) return null;
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  if (data.user && !darfRein(data.user.email)) return null;
  return data.user;
}

/** Anmeldearten einer Person (email, apple, google). */
export function anbieterVon(person: User): string[] {
  const liste = person.app_metadata?.providers as string[] | undefined;
  return liste?.length ? liste : [String(person.app_metadata?.provider ?? "email")];
}

/** Hat die Person ein Passwort (oder nur Apple / Google)? */
export function hatPasswort(person: User): boolean {
  return Boolean(person.email) && anbieterVon(person).includes("email");
}

/** Nur für «Konto löschen»: Admin-Client mit Secret Key. */
export function adminClient() {
  if (!URL || !SECRET) throw new Error("SUPABASE_SECRET_KEY fehlt");
  return createClient(URL, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Adresse der App (für Links in Mails und die Rückkehr von Apple / Google). */
export async function appUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Für API-Routen: angemeldete Person oder eine 401-Antwort. */
export async function apiPerson(): Promise<{ person: User; antwort?: never } | { person?: never; antwort: Response }> {
  const person = authKonfiguriert() ? await aktuellePerson() : null;
  if (!person) return { antwort: Response.json({ error: "Bitte melde dich an." }, { status: 401 }) };
  return { person };
}
