import type { Metadata } from "next";
import Link from "next/link";
import { Leer, ProfilKnopf, SeitenTitel, buttonClass } from "@/app/ui/bausteine";
import { Umschalter } from "@/app/ui/interaktiv";
import { Seite } from "@/app/ui/seite";
import { allePatterns, bildLinks, meineGarne, meineLikes, meineOrdner, meinZubehoer, sitzung } from "@/lib/daten";
import { filterAdresse, filterAus, filtere, type PatternInfo } from "@/lib/pattern-filter";
import { verfuegbarkeit } from "@/lib/rechnen";
import { PatternKachel } from "./karte";
import { FilterSheet, NeuerOrdner } from "./teile";

export const metadata: Metadata = { title: "Patterns – Yarnit" };
export const instant = false;

const CHIPS = [
  { id: "alle", label: "Alle" },
  { id: "haekeln", label: "Häkeln" },
  { id: "stricken", label: "Stricken" },
  { id: "gemerkt", label: "Gemerkt" },
] as const;

/**
 * 05 Patterns: «Entdecken» (Beispiel-Patterns, Quellen sind Platzhalter) und «Meine Patterns» (hochgeladene und gemerkte)
 * mit Ordnern. Filter über Chips und das Filter-Sheet, alles in der Adresse.
 */
export default async function PatternsSeite({ searchParams }: PageProps<"/patterns">) {
  const sp = await searchParams;
  const meine = sp.tab === "meine";
  const filter = filterAus(sp);
  const { db } = await sitzung();
  const [patterns, likes, ordner, garne, zubehoer] = await Promise.all([allePatterns(db), meineLikes(db), meineOrdner(db), meineGarne(db), meinZubehoer(db)]);

  const basis = patterns.filter((p) => (meine ? !p.katalog || likes.has(p.id) : p.katalog));
  const infos = basis.map((p) => ({ ...p, gemerkt: likes.has(p.id), allesDa: verfuegbarkeit(p, garne, zubehoer).allesDa })) satisfies PatternInfo[];
  const liste = filtere(infos, filter);
  const bilder = await bildLinks(db, liste.map((p) => p.imagePath));
  const tab = meine ? "meine" : undefined;
  const chip = filter.herkunft === "gemerkt" ? "gemerkt" : (filter.technik ?? "alle");
  const chipAdresse = (id: string) =>
    filterAdresse("/patterns", {
      ...filter,
      tab,
      technik: id === "haekeln" || id === "stricken" ? id : undefined,
      herkunft: id === "gemerkt" ? "gemerkt" : filter.herkunft === "gemerkt" ? undefined : filter.herkunft,
    });

  return (
    <Seite>
      <SeitenTitel titel="Patterns" rechts={<ProfilKnopf />} />
      <Umschalter
        teile={[
          { label: "Entdecken", href: "/patterns", aktiv: !meine },
          { label: "Meine Patterns", href: "/patterns?tab=meine", aktiv: meine },
        ]}
      />

      {meine && basis.length === 0 && ordner.length === 0 ? (
        <Leer icon="more" titel="Noch keine eigenen Patterns" text="Lade ein Pattern hoch oder merk dir eins in «Entdecken».">
          <Link href="/patterns/neu" className={buttonClass("primaer")}>Pattern hochladen</Link>
          <Link href="/patterns" className={buttonClass("sekundaer")}>Patterns entdecken</Link>
        </Leer>
      ) : (
        <div className="flex flex-col gap-4 px-4 pt-3 pb-8">
          {meine && (
            <section aria-labelledby="ordner-titel" className="flex flex-col gap-2">
              <h2 id="ordner-titel" className="font-semibold">Meine Ordner</h2>
              <div className="grid grid-cols-2 gap-2">
                {ordner.map((o) => {
                  const da = o.patternIds.filter((id) => infos.find((p) => p.id === id)?.allesDa).length;
                  return (
                    <Link key={o.id} href={`/patterns/ordner/${o.id}`} className="bg-white flex min-h-16 flex-col justify-center gap-1 rounded-lg px-3 py-2">
                      <span className="truncate text-sm font-semibold">{o.name}</span>
                      <span className="flex flex-wrap gap-1 text-xs">
                        <span className="rounded-sm bg-grau-100 px-1.5 py-0.5">{o.patternIds.length} {o.patternIds.length === 1 ? "Pattern" : "Patterns"}</span>
                        {da > 0 && <span className="rounded-sm bg-grau-100 px-1.5 py-0.5">{da} alles da</span>}
                      </span>
                    </Link>
                  );
                })}
                <NeuerOrdner />
              </div>
              <h2 className="pt-2 font-semibold">Meine Patterns</h2>
            </section>
          )}

          <nav aria-label="Schnellfilter" className="ohne-scrollbalken -mx-4 flex gap-2 overflow-x-auto px-4">
            {CHIPS.map((c) => (
              <Link
                key={c.id}
                href={chipAdresse(c.id)}
                aria-current={chip === c.id ? "page" : undefined}
                className={`flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-sm ${chip === c.id ? "bg-gelb-300 font-semibold text-ink" : "bg-white ring-1 ring-sand-100 ring-inset"}`}
              >
                {c.label}
              </Link>
            ))}
          </nav>

          <div className="flex gap-2">
            <form action="/patterns" role="search" className="flex-1">
              {meine && <input type="hidden" name="tab" value="meine" />}
              <label htmlFor="pattern-suche" className="sr-only">{meine ? "Meine Patterns suchen" : "Patterns suchen"}</label>
              <input id="pattern-suche" name="q" defaultValue={filter.q ?? ""} placeholder={meine ? "Meine Patterns suchen" : "Gratis-Patterns suchen"} className="min-h-11 w-full rounded-md bg-grau-100 px-3 text-base outline-none" />
            </form>
            <FilterSheet basis="/patterns" tab={tab} filter={filter} liste={infos} />
          </div>
          <p className="text-xs text-text-hinweis">
            {liste.length} {meine ? (liste.length === 1 ? "Pattern" : "Patterns") : liste.length === 1 ? "Beispiel-Pattern" : "Beispiel-Patterns"}
            {!meine && " – Quellen sind Platzhalter"}
          </p>

          {liste.length === 0 ? (
            <p className="py-6 text-center text-sm text-text-sekundaer">Keine Patterns für diese Filter.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-5">
              {liste.map((p) => (
                <PatternKachel key={p.id} p={p} bild={p.imagePath ? (bilder[p.imagePath] ?? null) : null} gemerkt={p.gemerkt} allesDa={p.allesDa} />
              ))}
            </ul>
          )}
          {meine && (
            <Link href="/patterns/neu" className={buttonClass("primaer", "w-full")}>
              Hochladen
            </Link>
          )}
        </div>
      )}
    </Seite>
  );
}
