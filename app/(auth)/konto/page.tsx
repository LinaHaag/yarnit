import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { aktuellePerson, anbieterVon, hatPasswort as mitPasswort } from "@/lib/supabase-auth";
import { Zeile } from "@/app/ui/bausteine";
import { AuthSeite } from "../bausteine";
import { AbmeldenKnopf } from "./konto-teile";

export const metadata: Metadata = { title: "Konto – Yarnit" };
export const instant = false;

const ANBIETER: Record<string, string> = { email: "E-Mail", apple: "Apple", google: "Google" };

export default async function KontoSeite() {
  const person = await aktuellePerson();
  if (!person) redirect("/login");
  const name = String(person.user_metadata?.name ?? person.user_metadata?.full_name ?? "").trim() || "Ohne Namen";
  const anbieter = anbieterVon(person);
  const hatPasswort = mitPasswort(person);
  return (
    <AuthSeite titel="Konto & Einstellungen" zurueck="/profil" tabBar>
      <section aria-labelledby="konto-titel" className="flex flex-col gap-2">
        <h2 id="konto-titel" className="text-[15px] font-semibold">Konto</h2>
        <div className="overflow-hidden rounded-lg bg-white py-1">
          <Zeile label="Name" wert={name} />
          <Zeile label="E-Mail" wert={person.email} />
          {hatPasswort && <Zeile label="Passwort ändern" href="/konto/passwort" />}
          <Zeile label="Verbunden mit" wert={anbieter.map((a) => ANBIETER[a] ?? a).join(", ")} />
        </div>
      </section>
      <div className="flex flex-col gap-2 pt-4">
        <AbmeldenKnopf />
        <Link href="/konto/loeschen" className="flex min-h-12 items-center justify-center text-[15px] font-semibold text-ziegel-700 hover:underline">
          Konto löschen
        </Link>
      </div>
    </AuthSeite>
  );
}
