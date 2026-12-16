import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_OPTIONS } from "./lib/auth-cookies";
import { darfRein } from "./lib/zugang";

/** Seiten, die man ohne Anmeldung sieht. Alles andere braucht ein Konto. */
const OEFFENTLICH = ["/login", "/registrieren", "/passwort-vergessen", "/auth/callback"];
const istOeffentlich = (pfad: string) => OEFFENTLICH.some((p) => pfad === p || pfad.startsWith(`${p}/`));

/**
 * Frischt die Supabase-Sitzung auf und schützt die ganze App: ohne Anmeldung → /login
 * (API-Routen prüfen die Anmeldung selbst und antworten mit 401).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (liste) => {
        for (const { name, value } of liste) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of liste) response.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  // Nicht auf der Zugangsliste (z. B. über Apple/Google angemeldet) zählt wie nicht angemeldet.
  const drin = Boolean(data.user) && darfRein(data.user?.email);
  if (!drin && !istOeffentlich(request.nextUrl.pathname)) {
    const ziel = request.nextUrl.clone();
    ziel.pathname = "/login";
    ziel.search = data.user ? "?fehler=zugang" : "";
    return NextResponse.redirect(ziel);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|design/|vendor/|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|wasm|traineddata)$).*)"],
};
