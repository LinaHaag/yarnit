import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Kopfzeile, Leer } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { allePatterns, bildLinks, istUuid, meineGarne, meineLikes, meineOrdner, meinZubehoer, sitzung } from "@/lib/daten";
import { verfuegbarkeit } from "@/lib/rechnen";
import { PatternZeile } from "../../karte";
import { OrdnerMenue, PatternsHinzufuegen } from "../../teile";

export const metadata: Metadata = { title: "Ordner – Yarnit" };
export const instant = false;

/** Ordner-Ansicht: gemischte Liste aus gemerkten und hochgeladenen Patterns. */
export default async function OrdnerSeite({ params }: PageProps<"/patterns/ordner/[id]">) {
  const { id } = await params;
  if (!istUuid(id)) notFound();
  const { db } = await sitzung();
  const [ordner, patterns, likes, garne, zubehoer] = await Promise.all([meineOrdner(db), allePatterns(db), meineLikes(db), meineGarne(db), meinZubehoer(db)]);
  const o = ordner.find((x) => x.id === id);
  if (!o) notFound();
  const drin = o.patternIds.map((pid) => patterns.find((p) => p.id === pid)).filter((p) => p != null);
  const bilder = await bildLinks(db, drin.map((p) => p.imagePath));
  const waehlbar = patterns.filter((p) => !p.katalog || likes.has(p.id) || o.patternIds.includes(p.id));
  return (
    <Seite>
      <Kopfzeile titel={o.name} zurueck="/patterns?tab=meine" rechts={<OrdnerMenue id={o.id} name={o.name} />} />
      <div className="flex flex-col gap-4 px-5 pb-8">
        {drin.length === 0 ? (
          <Leer icon="ordner" titel="Noch leer" text="Füge eigene oder gemerkte Patterns hinzu oder speichere ein Pattern über das Ordner-Icon im Detail." />
        ) : (
          <ul className="flex flex-col gap-3">
            {drin.map((p) => (
              <PatternZeile key={p.id} p={p} bild={p.imagePath ? (bilder[p.imagePath] ?? null) : null} allesDa={verfuegbarkeit(p, garne, zubehoer).allesDa} />
            ))}
          </ul>
        )}
        <PatternsHinzufuegen ordnerId={o.id} drin={o.patternIds} alle={waehlbar.map((p) => ({ id: p.id, title: p.title }))} />
      </div>
    </Seite>
  );
}
