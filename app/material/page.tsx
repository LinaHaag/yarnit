import type { Metadata } from "next";
import Link from "next/link";
import { Farbpunkte, Icon, IconKnopf, Leer, SeitenTitel, buttonClass, eingabeClass } from "@/app/ui/bausteine";
import { Umschalter } from "@/app/ui/interaktiv";
import { Seite } from "@/app/ui/seite";
import { bildLinks, meineGarne, meineProjekte, meineSammlungen, meinZubehoer, sitzung } from "@/lib/daten";
import { gramm, gramsTotal, gruppiereGarne, zahl } from "@/lib/rechnen";
import { farbeAusName, farbfamilie, farbfamilieAusWort } from "@/lib/garnfarbe";
import { NeueSammlung } from "./teile";
import { Gruppentitel, SorteKarte } from "./karten";

export const metadata: Metadata = { title: "Material – Yarnit" };
export const instant = false;

/** 04 Material, Reiter «Garn» (Version 7): Kennzahlen, Sammlungen, Garne nach Nadelstärke gruppiert. */
export default async function MaterialSeite({ searchParams }: PageProps<"/material">) {
  const { db } = await sitzung();
  const { q, suche } = await searchParams;
  const suchtext = typeof q === "string" ? q.trim().toLowerCase() : "";
  const [alle, zubehoer, sammlungen, projekte] = await Promise.all([meineGarne(db), meinZubehoer(db), meineSammlungen(db), meineProjekte(db)]);
  // Suche über Marke, Name, Farbe und auch über den Farbton: «blau» findet «Light Blue» (Usability-Test P2-04).
  const familie = suchtext ? farbfamilieAusWort(suchtext) : null;
  const garne = suchtext
    ? alle.filter(
        (g) =>
          [g.brand, g.name, g.colorName, g.colorCode].some((t) => t?.toLowerCase().includes(suchtext)) ||
          (familie != null && farbfamilie(g.colorHex ?? farbeAusName(g.colorName)) === familie),
      )
    : alle;
  // Die Zahlen über der Liste gelten für die Treffer, nicht für alles.
  const gezeigt = garne;
  const gruppen = gruppiereGarne(garne);
  const knaeuel = alle.reduce((n, g) => n + g.skeins, 0);
  const gewicht = alle.reduce((n, g) => n + gramsTotal(g), 0);
  const zubehoerAnzahl = zubehoer.reduce((n, w) => n + w.count, 0);
  const verwendet = new Set(projekte.filter((p) => p.status === "laufend").flatMap((p) => p.yarns.map((y) => y.stashYarnId).filter(Boolean)));
  const farbenVon = (ids: (string | null)[]) => alle.filter((g) => ids.includes(g.id)).map((g) => g.colorHex);
  const sucheOffen = suche === "1" || Boolean(suchtext);
  const fotos = await bildLinks(db, garne.map((g) => g.photoPath));

  return (
    <Seite>
      <SeitenTitel titel="Material" rechts={<IconKnopf icon="search" label="Garn suchen" href={sucheOffen ? "/material" : "/material?suche=1"} umrandet />} />
      <Umschalter
        teile={[
          { label: "Garn", href: "/material", aktiv: true },
          { label: "Zubehör", href: "/material/zubehoer", aktiv: false },
        ]}
      />

      {sucheOffen && (
        <form action="/material" className="px-5 pt-3" role="search">
          <label className="sr-only" htmlFor="garn-suche">Garn suchen</label>
          <input id="garn-suche" name="q" defaultValue={typeof q === "string" ? q : ""} placeholder="Marke, Name oder Farbe" className={eingabeClass()} autoFocus />
        </form>
      )}

      {alle.length === 0 ? (
        <Leer icon="garn" titel="Noch kein Garn" text="Scanne die Banderole deiner Wolle oder erfasse ein Garn von Hand. Dann siehst du hier deinen Vorrat.">
          <Link href="/scan" className={buttonClass("primaer")}>Garn scannen</Link>
          <Link href="/scan?ohne=1" className={buttonClass("sekundaer")}>Selbst erfassen</Link>
        </Leer>
      ) : (
        <div className="flex flex-col gap-6 px-5 pt-4 pb-24">
          <dl className="grid grid-cols-4 rounded-lg bg-white px-2 py-4 text-center">
            <Kennzahl wert={zahl(knaeuel, 1)} label="Knäuel" />
            <Kennzahl wert={gramm(gewicht)} label="Garn" />
            <Kennzahl wert={String(alle.length)} label="Farben" />
            <Kennzahl wert={String(zubehoerAnzahl)} label="Zubehör" />
          </dl>

          {!suchtext && (
            <section aria-labelledby="sammlungen-titel" className="flex flex-col gap-3">
              <h2 id="sammlungen-titel" className="font-display text-[19px] leading-6 font-semibold">Deine Sammlungen</h2>
              <div className="grid grid-cols-2 gap-3">
                <SammlungKachel href="/material/sammlung/favoriten" name="Favoriten" anzahl={alle.filter((g) => g.favorite).length} unter="von dir markiert" farben={alle.filter((g) => g.favorite).map((g) => g.colorHex)} symbol="herz" />
                <SammlungKachel href="/material/sammlung/projekte" name="In Projekt verwendet" anzahl={verwendet.size} unter="gerade verstrickt" farben={farbenVon([...verwendet] as string[])} symbol="projekte" />
                {sammlungen.map((s) => (
                  <SammlungKachel key={s.id} href={`/material/sammlung/${s.id}`} name={s.name} anzahl={s.yarnIds.length} unter="eigene Sammlung" farben={farbenVon(s.yarnIds)} symbol="garn" />
                ))}
                <NeueSammlung />
              </div>
            </section>
          )}

          <section aria-labelledby="garne-titel" className="flex flex-col gap-3">
            <div>
              <h2 id="garne-titel" className="font-display text-[19px] leading-6 font-semibold">{suchtext ? `Treffer für «${q}»` : "Meine Garne"}</h2>
              <p className="flex flex-wrap gap-2 pt-2 text-xs font-medium text-sand-800">
                <span className="rounded-sm bg-white px-2 py-1">{new Set(gezeigt.map((g) => `${g.brand}|${g.name}`.toLowerCase())).size} Sorten</span>
                <span className="rounded-sm bg-white px-2 py-1">{gezeigt.length} Farben</span>
                <span className="rounded-sm bg-white px-2 py-1">{zahl(gezeigt.reduce((n, g) => n + g.skeins, 0), 1)} Knäuel</span>
              </p>
            </div>
            {gruppen.length === 0 && <p className="text-sm text-sand-800">Kein Garn gefunden für «{q}». Versuche Marke, Name oder eine Farbe wie «blau».</p>}
            {gruppen.map(({ gruppe, sorten }) => (
              <div key={gruppe.id} className="flex flex-col gap-2">
                <Gruppentitel id={gruppe.id} name={gruppe.name} anzahl={sorten.length} nadel={gruppe.nadel} />
                {sorten.map((s) => (
                  <SorteKarte key={s.key} name={s.name} brand={s.brand} farben={s.farben} fotos={fotos} />
                ))}
              </div>
            ))}
          </section>
        </div>
      )}

      {alle.length > 0 && (
        <div className="pointer-events-none sticky bottom-28 z-10 -mt-16 flex justify-end px-5 niedrig:static niedrig:mt-0 niedrig:pb-3">
          <Link href="/scan" className={buttonClass("primaer", "pointer-events-auto gap-3 pl-2 shadow-tabbar")}>
            <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-gelb-300 text-ink">
              <Icon name="scan" size={18} />
            </span>
            Scannen
          </Link>
        </div>
      )}
    </Seite>
  );
}

function Kennzahl({ wert, label }: { wert: string; label: string }) {
  return (
    <div className="flex flex-col">
      <dd className="font-display text-[19px] leading-6 font-semibold">{wert}</dd>
      <dt className="pt-0.5 text-xs text-sand-800">{label}</dt>
    </div>
  );
}

const SYMBOL_FARBE = { herz: "bg-pink-300", projekte: "bg-blau-300", garn: "bg-gelb-300" } as const;

function SammlungKachel({ href, name, anzahl, unter, farben, symbol }: { href: string; name: string; anzahl: number; unter: string; farben: (string | null)[]; symbol: keyof typeof SYMBOL_FARBE }) {
  return (
    <Link href={href} className="flex min-h-36 flex-col gap-2 rounded-lg bg-white p-3 hover:bg-sand-100">
      <span className="flex items-center justify-between gap-2">
        <Farbpunkte farben={farben.length ? farben : [null, null, null]} size={24} einzeln max={3} />
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${SYMBOL_FARBE[symbol]}`} aria-hidden>
          <Icon name={symbol} size={16} />
        </span>
      </span>
      <span className="pt-1 text-sm font-semibold">{name}</span>
      <span className="flex flex-col items-start gap-1.5 text-xs font-medium text-sand-800">
        <span className="rounded-sm bg-creme-50 px-2 py-1">{anzahl} {anzahl === 1 ? "Farbe" : "Farben"}</span>
        <span className="rounded-sm bg-creme-50 px-2 py-1">{unter}</span>
      </span>
    </Link>
  );
}
