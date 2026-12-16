import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { aktuellePerson, authKonfiguriert } from "@/lib/supabase-auth";
import { AuthSeite, Meldung } from "../bausteine";
import { LoginFormular } from "../formulare";
import { KEIN_ZUGANG } from "@/lib/zugang";

export const metadata: Metadata = { title: "Anmelden – Yarnit" };

// Wer schon angemeldet ist, wird vor dem Rendern weitergeleitet: es gibt keine sinnvolle statische Hülle.
export const instant = false;

const HINWEISE = {
  link: { typ: "fehler", text: "Der Link ist abgelaufen oder ungültig. Fordere einen neuen an." },
  anbieter: { typ: "fehler", text: "Die Anmeldung mit Apple / Google hat nicht geklappt. Versuch es nochmal." },
  geloescht: { typ: "erfolg", text: "Dein Konto ist gelöscht." },
  zugang: { typ: "fehler", text: KEIN_ZUGANG },
} as const;

export default async function LoginSeite({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!authKonfiguriert())
    return (
      <AuthSeite>
        <Meldung>Login ist noch nicht eingerichtet: SUPABASE_PUBLISHABLE_KEY fehlt in .env.local.</Meldung>
      </AuthSeite>
    );
  if (await aktuellePerson()) redirect("/");
  const p = await searchParams;
  const schluessel = p.geloescht ? "geloescht" : p.fehler === "link" || p.fehler === "anbieter" || p.fehler === "zugang" ? p.fehler : null;
  return (
    <AuthSeite>
      <LoginFormular hinweis={schluessel ? HINWEISE[schluessel] : undefined} />
    </AuthSeite>
  );
}
