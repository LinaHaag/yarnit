import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { aktuellePerson, anbieterVon, hatPasswort as mitPasswort } from "@/lib/supabase-auth";
import { Zeile } from "@/app/ui/bausteine";
import { AuthSeite } from "../bausteine";
import { AbmeldenKnopf } from "./konto-teile";

export const metadata: Metadata = { title: "Konto – Yarnit" };

const ANBIETER: Record<string, string> = { email: "E-Mail", apple: "Apple", google: "Google" };

export default async function KontoSeite() {
  const person = await aktuellePerson();
  if (!person) redirect("/login");
  const name = String(person.user_metadata?.name ?? person.user_metadata?.full_name ?? "").trim() || "Ohne Namen";
  const initialen = name.split(/\s+/).map((t) => t[0]).join("").slice(0, 2).toUpperCase();
  const anbieter = anbieterVon(person);
  const hatPasswort = mitPasswort(person);
  return (
    <AuthSeite titel="Konto" zurueck="/profil" tabBar>
      <div className="flex items-center gap-3.5 py-2">
        <span className="flex size-14 items-center justify-center rounded-full bg-grau-100 text-lg font-semibold">{initialen}</span>
        <div className="min-w-0">
          <p className="text-lg font-semibold">{name}</p>
          <p className="truncate text-sm text-text-sekundaer">{person.email}</p>
        </div>
      </div>
      <section aria-labelledby="konto-titel">
        <h2 id="konto-titel" className="text-xs font-semibold tracking-wide text-text-hinweis">KONTO</h2>
        <Zeile label="Name" wert={name} />
        <Zeile label="E-Mail" wert={person.email} />
        {hatPasswort && <Zeile label="Passwort ändern" href="/konto/passwort" />}
        <Zeile label="Verbunden mit" wert={anbieter.map((a) => ANBIETER[a] ?? a).join(", ")} />
      </section>
      <div className="mt-auto flex flex-col gap-2 pt-6">
        <AbmeldenKnopf />
        <Link href="/konto/loeschen" className="flex min-h-12 items-center justify-center text-base font-semibold">
          Konto löschen
        </Link>
      </div>
    </AuthSeite>
  );
}
