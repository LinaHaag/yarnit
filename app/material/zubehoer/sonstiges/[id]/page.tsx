import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bild, Kopfzeile } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { bildLinks, einWerkzeug, istUuid, sitzung } from "@/lib/daten";
import { SonstigesAktionen, SonstigesLoeschen } from "../../teile";

export const metadata: Metadata = { title: "Zubehör – Yarnit" };
export const instant = false;

/** Detail «Sonstiges»: Foto, Name, Gesamtzahl und Varianten (Farben oder Grössen) mit eigener Anzahl. */
export default async function SonstigesSeite({ params }: PageProps<"/material/zubehoer/sonstiges/[id]">) {
  const { id } = await params;
  if (!istUuid(id)) notFound();
  const { db } = await sitzung();
  const w = await einWerkzeug(db, id);
  if (!w || w.category !== "sonstiges") notFound();
  const links = await bildLinks(db, [w.photoPath]);
  return (
    <Seite>
      <Kopfzeile zurueck="/material/zubehoer?f=sonstiges" rechts={<SonstigesAktionen werkzeug={w} />} />
      <div className="flex flex-col gap-4 px-4 pb-8">
        <Bild src={w.photoPath ? links[w.photoPath] : null} alt={`Foto: ${w.name}`} icon="datei" className="aspect-[4/3] w-full rounded-l" />
        <h1 className="text-2xl leading-8 font-bold">{w.name}</h1>
        <p className="flex gap-1.5 text-xs">
          <span className="rounded-s bg-grau-100 px-2 py-0.5">Sonstiges</span>
          <span className="rounded-s bg-grau-100 px-2 py-0.5">{w.count} Stück</span>
        </p>
        {w.variants.length > 0 && (
          <section aria-labelledby="varianten" className="rounded-l border border-grau-200 px-3 py-2">
            <h2 id="varianten" className="pb-1 text-xs text-text-hinweis">{w.variantKind === "groessen" ? "Grössen" : "Farben"}</h2>
            <ul>
              {w.variants.map((v, i) => (
                <li key={i} className="flex min-h-10 items-center gap-2 border-t border-grau-200 text-sm first:border-t-0">
                  <span className="flex-1">{v.name}</span>
                  <span className="text-text-hinweis">{v.count} Stück</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <SonstigesLoeschen id={w.id} name={w.name ?? "Material"} />
      </div>
    </Seite>
  );
}
