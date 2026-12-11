import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { aktuellePerson, anbieterVon, hatPasswort as mitPasswort } from "@/lib/supabase-auth";
import { AuthSeite } from "../bausteine";
import { AbmeldenKnopf } from "./konto-teile";

export const metadata: Metadata = { title: "Konto – Yarnit" };

const ANBIETER: Record<string, string> = { email: "E-Mail", apple: "Apple", google: "Google" };

function Zeile({ label, wert, href }: { label: string; wert?: ReactNode; href?: string }) {
  const inhalt = (
    <>
      <span className="flex-1 text-base text-text-primaer">{label}</span>
      {wert && <span className="truncate text-sm text-text-hinweis">{wert}</span>}
      {href && <span aria-hidden className="text-text-hinweis">›</span>}
    </>
  );
  const klasse = "flex min-h-13 items-center gap-2 border-b border-line py-3.5";
  return href ? <Link href={href} className={klasse}>{inhalt}</Link> : <div className={klasse}>{inhalt}</div>;
}

export default async function KontoSeite() {
  const person = await aktuellePerson();
  if (!person) redirect("/login");
  const name = String(person.user_metadata?.name ?? person.user_metadata?.full_name ?? "").trim() || "Ohne Namen";
  const initialen = name.split(/\s+/).map((t) => t[0]).join("").slice(0, 2).toUpperCase();
  const anbieter = anbieterVon(person);
  const hatPasswort = mitPasswort(person);
  return (
    <AuthSeite titel="Konto" zurueck="/">
      <div className="flex items-center gap-3.5 py-2">
        <span className="flex size-16 items-center justify-center rounded-full bg-tuerkis-weich text-xl font-semibold text-text-primaer">{initialen}</span>
        <div className="min-w-0">
          <p className="text-xl font-semibold text-text-primaer">{name}</p>
          <p className="truncate text-sm text-text-sekundaer">{person.email}</p>
        </div>
      </div>
      <section>
        <h2 className="text-xs font-semibold tracking-wide text-text-hinweis">KONTO</h2>
        <Zeile label="Name" wert={name} />
        <Zeile label="E-Mail" wert={person.email} />
        {hatPasswort && <Zeile label="Passwort ändern" href="/konto/passwort" />}
        <Zeile label="Angemeldet mit" wert={anbieter.map((a) => ANBIETER[a] ?? a).join(", ")} />
      </section>
      <div className="mt-auto flex flex-col gap-2 pt-6">
        <AbmeldenKnopf />
        <Link href="/konto/loeschen" className="py-3 text-center text-base font-semibold text-text-sekundaer">
          Konto löschen
        </Link>
      </div>
    </AuthSeite>
  );
}
