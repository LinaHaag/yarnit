import type { Metadata } from "next";
import Link from "next/link";
import { Icon, Leer, ProfilKnopf, SeitenTitel, buttonClass } from "@/app/ui/bausteine";
import { Umschalter } from "@/app/ui/interaktiv";
import { Seite } from "@/app/ui/seite";
import { allePatterns, bildLinks, meineGarne, meineLikes, meineOrdner, meinZubehoer, sitzung, vorname } from "@/lib/daten";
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
 * 05 Patterns: «Meine Patterns» (hochgeladene und gemerkte, mit Ordnern; Standard) und «Entdecken» (Beispiel-Patterns,
 * Quellen sind Platzhalter, `?tab=entdecken`). Filter über Chips und das Filter-Sheet, alles in der Adresse.
 */
export default async function PatternsSeite({ searchParams }: PageProps<"/patterns">) {
  const sp = await searchParams;
  // «Meine Patterns» ist Standard (Entscheid 16.12.2026), «Entdecken» über ?tab=entdecken.
  const meine = sp.tab !== "entdecken";
  const filter = filterAus(sp);
  const { db, person } = await sitzung();
  const [patterns, likes, ordner, garne, zubehoer] = await Promise.all([allePatterns(db), meineLikes(db), meineOrdner(db), meineGarne(db), meinZubehoer(db)]);

  const basis = patterns.filter((p) => (meine ? !p.katalog || likes.has(p.id) : p.katalog));
  const infos = basis.map((p) => ({ ...p, gemerkt: likes.has(p.id), allesDa: verfuegbarkeit(p, garne, zubehoer).allesDa })) satisfies PatternInfo[];
  const liste = filtere(infos, filter);
  const bilder = await bildLinks(db, liste.map((p) => p.imagePath));
  const tab = meine ? undefined : "entdecken";
  const nurGemerkt = filter.herkunft?.length === 1 && filter.herkunft[0] === "gemerkt";
  const chip = nurGemerkt ? "gemerkt" : filter.technik?.length === 1 ? filter.technik[0] : "alle";
  const chipAdresse = (id: string) =>
    filterAdresse("/patterns", {
      ...filter,
      tab,
      technik: id === "haekeln" || id === "stricken" ? [id] : undefined,
      herkunft: id === "gemerkt" ? ["gemerkt"] : nurGemerkt ? undefined : filter.herkunft,
    });

  return (
    <Seite>
      <SeitenTitel titel="Patterns" rechts={<ProfilKnopf name={vorname(person)} />} />
      <Umschalter
        teile={[
          { label: "Meine Patterns", href: "/patterns", aktiv: meine },
          { label: "Entdecken", href: "/patterns?tab=entdecken", aktiv: !meine },
        ]}
      />

      {meine && basis.length === 0 && ordner.length === 0 ? (
        <Leer icon="more" titel="Noch keine eigenen Patterns" text="Lade ein Pattern hoch oder merk dir eins in «Entdecken».">
          <Link href="/patterns/neu" className={buttonClass("primaer")}>Pattern hochladen</Link>
          <Link href="/patterns?tab=entdecken" className={buttonClass("sekundaer")}>Patterns entdecken</Link>
        </Leer>
      ) : (
        <div className="flex flex-col gap-4 px-5 pt-4 pb-8">
          {meine && (
            <section aria-labelledby="ordner-titel" className="flex flex-col gap-2">
              <h2 id="ordner-titel" className="font-display text-[19px] leading-6 font-semibold">Meine Ordner</h2>
              <div className="grid grid-cols-2 gap-3">
                {ordner.map((o) => {
                  const da = o.patternIds.filter((id) => infos.find((p) => p.id === id)?.allesDa).length;
                  return (
                    <Link key={o.id} href={`/patterns/ordner/${o.id}`} className="flex min-h-32 flex-col gap-2 rounded-lg bg-white p-3 hover:bg-sand-100">
                      <span className="flex size-8 items-center justify-center rounded-full bg-blau-300" aria-hidden>
                        <Icon name="ordner" size={16} />
                      </span>
                      <span className="truncate pt-1 text-sm font-semibold">{o.name}</span>
                      <span className="flex flex-col items-start gap-1.5 text-xs font-medium text-sand-800">
                        <span className="rounded-sm bg-creme-50 px-2 py-1">{o.patternIds.length} {o.patternIds.length === 1 ? "Pattern" : "Patterns"}</span>
                        {da > 0 && <span className="rounded-sm bg-creme-50 px-2 py-1">{da} alles da</span>}
                      </span>
                    </Link>
                  );
                })}
                <NeuerOrdner />
              </div>
              <h2 className="font-display pt-3 text-[19px] leading-6 font-semibold">Meine Patterns</h2>
            </section>
          )}

          <nav aria-label="Schnellfilter" className="ohne-scrollbalken -mx-5 flex gap-2 overflow-x-auto px-5">
            {CHIPS.map((c) => (
              <Link
                key={c.id}
                href={chipAdresse(c.id)}
                aria-current={chip === c.id ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-full px-4 text-[13px] ${chip === c.id ? "bg-gelb-300 font-semibold text-ink" : "bg-white font-medium hover:bg-sand-100"}`}
              >
                {c.label}
              </Link>
            ))}
          </nav>

          <div className="flex gap-2">
            <form action="/patterns" role="search" className="relative flex-1">
              {!meine && <input type="hidden" name="tab" value="entdecken" />}
              <label htmlFor="pattern-suche" className="sr-only">{meine ? "Meine Patterns suchen" : "Patterns suchen"}</label>
              <input id="pattern-suche" name="q" defaultValue={filter.q ?? ""} placeholder={meine ? "Meine Patterns suchen" : "Gratis-Patterns suchen"} className="min-h-12 w-full rounded-full bg-white pr-4 pl-11 text-[15px] outline-none placeholder:text-sand-700 focus:ring-2 focus:ring-ink" />
              <Icon name="search" size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2" />
            </form>
            <FilterSheet basis="/patterns" tab={tab} filter={filter} liste={infos} />
          </div>
          <p className="flex flex-wrap gap-2 text-xs font-medium text-sand-800">
            <span className="rounded-sm bg-white px-2 py-1">
              {liste.length} {meine ? (liste.length === 1 ? "Pattern" : "Patterns") : liste.length === 1 ? "Beispiel-Pattern" : "Beispiel-Patterns"}
            </span>
            {!meine && <span className="rounded-sm bg-white px-2 py-1">Quellen sind Platzhalter</span>}
          </p>

          {liste.length === 0 ? (
            <p className="py-6 text-center text-sm text-sand-800">Keine Patterns für diese Filter.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3">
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
