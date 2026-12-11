import type { Metadata } from "next";
import Link from "next/link";
import { Farbpunkte, Icon, IconKnopf, Leer, SeitenTitel, buttonClass, eingabeClass } from "@/app/ui/bausteine";
import { Umschalter } from "@/app/ui/interaktiv";
import { Seite } from "@/app/ui/seite";
import { meineGarne, meineProjekte, meineSammlungen, meinZubehoer, sitzung } from "@/lib/daten";
import { gramm, gramsTotal, gruppiereGarne, zahl } from "@/lib/rechnen";
import { NeueSammlung } from "./teile";
import { SorteKarte } from "./karten";

export const metadata: Metadata = { title: "Material – Yarnit" };
export const instant = false;

/** 04 Material, Reiter «Garn» (Version 7): Kennzahlen, Sammlungen, Garne nach Nadelstärke gruppiert. */
export default async function MaterialSeite({ searchParams }: PageProps<"/material">) {
  const { db } = await sitzung();
  const { q, suche } = await searchParams;
  const suchtext = typeof q === "string" ? q.trim().toLowerCase() : "";
  const [alle, zubehoer, sammlungen, projekte] = await Promise.all([meineGarne(db), meinZubehoer(db), meineSammlungen(db), meineProjekte(db)]);
  const garne = suchtext
    ? alle.filter((g) => [g.brand, g.name, g.colorName, g.colorCode].some((t) => t?.toLowerCase().includes(suchtext)))
    : alle;
  const gruppen = gruppiereGarne(garne);
  const knaeuel = alle.reduce((n, g) => n + g.skeins, 0);
  const gewicht = alle.reduce((n, g) => n + gramsTotal(g), 0);
  const sorten = new Set(alle.map((g) => `${g.brand}|${g.name}`.toLowerCase())).size;
  const zubehoerAnzahl = zubehoer.reduce((n, w) => n + w.count, 0);
  const verwendet = new Set(projekte.filter((p) => p.status === "laufend").flatMap((p) => p.yarns.map((y) => y.stashYarnId).filter(Boolean)));
  const farbenVon = (ids: (string | null)[]) => alle.filter((g) => ids.includes(g.id)).map((g) => g.colorHex);
  const sucheOffen = suche === "1" || Boolean(suchtext);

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
        <form action="/material" className="px-4 pt-3" role="search">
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
        <div className="flex flex-col gap-5 px-4 pt-4 pb-24">
          <dl className="grid grid-cols-4 divide-x divide-grau-200 rounded-l border border-grau-200 py-3 text-center">
            <Kennzahl wert={zahl(knaeuel, 1)} label="Knäuel" />
            <Kennzahl wert={gramm(gewicht)} label="Garn" />
            <Kennzahl wert={String(alle.length)} label="Farben" />
            <Kennzahl wert={String(zubehoerAnzahl)} label="Zubehör" />
          </dl>

          {!suchtext && (
            <section aria-labelledby="sammlungen-titel" className="flex flex-col gap-3">
              <h2 id="sammlungen-titel" className="text-lg font-semibold">Deine Sammlungen</h2>
              <div className="grid grid-cols-2 gap-3">
                <SammlungKachel href="/material/sammlung/favoriten" name="Favoriten" anzahl={alle.filter((g) => g.favorite).length} unter="von dir markiert" farben={alle.filter((g) => g.favorite).map((g) => g.colorHex)} herz />
                <SammlungKachel href="/material/sammlung/projekte" name="In Projekt verwendet" anzahl={verwendet.size} unter="gerade verstrickt" farben={farbenVon([...verwendet] as string[])} />
                {sammlungen.map((s) => (
                  <SammlungKachel key={s.id} href={`/material/sammlung/${s.id}`} name={s.name} anzahl={s.yarnIds.length} unter="eigene Sammlung" farben={farbenVon(s.yarnIds)} />
                ))}
                <NeueSammlung />
              </div>
            </section>
          )}

          <section aria-labelledby="garne-titel" className="flex flex-col gap-3">
            <div>
              <h2 id="garne-titel" className="text-lg font-semibold">{suchtext ? `Treffer für «${q}»` : "Meine Garne"}</h2>
              <p className="flex gap-1.5 pt-1 text-xs text-text-sekundaer">
                <span className="rounded-s bg-grau-100 px-2 py-0.5">{sorten} Sorten</span>
                <span className="rounded-s bg-grau-100 px-2 py-0.5">{alle.length} Farben – {zahl(knaeuel, 1)} Knäuel</span>
              </p>
            </div>
            {gruppen.length === 0 && <p className="text-sm text-text-sekundaer">Kein Garn gefunden.</p>}
            {gruppen.map(({ gruppe, sorten }) => (
              <div key={gruppe.id} className="flex flex-col gap-2">
                <div className="flex items-center gap-2 rounded-m bg-grau-100 px-3 py-2 text-sm">
                  <span className="h-0.5 w-5 rounded-full bg-ink" aria-hidden />
                  <span className="font-medium">{gruppe.name}</span>
                  <span className="text-text-hinweis">{sorten.length}</span>
                  <span className="ml-auto text-text-sekundaer">{gruppe.nadel}</span>
                </div>
                {sorten.map((s) => (
                  <SorteKarte key={s.key} name={s.name} brand={s.brand} farben={s.farben} />
                ))}
              </div>
            ))}
          </section>
        </div>
      )}

      {alle.length > 0 && (
        <div className="pointer-events-none sticky bottom-24 z-10 -mt-16 flex justify-end px-4">
          <Link href="/scan" className={buttonClass("primaer", "pointer-events-auto rounded-full shadow-lg")}>
            <Icon name="plus" size={18} /> Scannen
          </Link>
        </div>
      )}
    </Seite>
  );
}

function Kennzahl({ wert, label }: { wert: string; label: string }) {
  return (
    <div className="flex flex-col">
      <dd className="text-lg font-bold">{wert}</dd>
      <dt className="text-xs text-text-hinweis">{label}</dt>
    </div>
  );
}

function SammlungKachel({ href, name, anzahl, unter, farben, herz }: { href: string; name: string; anzahl: number; unter: string; farben: (string | null)[]; herz?: boolean }) {
  return (
    <Link href={href} className="flex min-h-28 flex-col gap-1.5 rounded-l border border-grau-200 p-3">
      <span className="flex items-center justify-between">
        <Farbpunkte farben={farben.length ? farben : [null, null, null]} size={18} />
        {herz && <Icon name="herz" size={16} gefuellt />}
      </span>
      <span className="text-sm font-semibold">{name}</span>
      <span className="flex flex-wrap gap-1 text-xs text-text-sekundaer">
        <span className="rounded-s bg-grau-100 px-1.5 py-0.5">{anzahl} {anzahl === 1 ? "Farbe" : "Farben"}</span>
        <span className="rounded-s bg-grau-100 px-1.5 py-0.5">{unter}</span>
      </span>
    </Link>
  );
}
