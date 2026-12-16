import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, Kopfzeile } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { meineProjekte, meinZubehoer, sitzung } from "@/lib/daten";
import { nadelKategorien, zahl } from "@/lib/rechnen";
import type { ZubehoerKategorie } from "@/lib/typen";
import { NadelListe } from "../teile";

export const metadata: Metadata = { title: "Zubehör – Yarnit" };
export const instant = false;

const NADELN = ["haekelnadel", "stricknadel", "rundstricknadel", "nadelspiel", "seil"];

/** Detail einer Nadel-Kategorie: jede Nadel mit Grösse, Seillänge und Anzahl; «Bearbeiten» schaltet den Modus um. */
export default async function KategorieSeite({ params }: PageProps<"/material/zubehoer/[kategorie]">) {
  const { kategorie } = await params;
  if (!NADELN.includes(kategorie)) notFound();
  const kat = kategorie as ZubehoerKategorie;
  const { db } = await sitzung();
  const [alles, projekte] = await Promise.all([meinZubehoer(db), meineProjekte(db)]);
  const nadeln = alles.filter((w) => w.category === kat);
  // Laufende Projekte, deren gewählte Nadel in diese Kategorie gehört.
  const inVerwendung = projekte.filter(
    (p) => p.status === "laufend" && p.needles?.chosenMm != null && nadelKategorien(p.needles.type, p.technique).includes(kat),
  );
  return (
    <Seite>
      <Kopfzeile zurueck="/material/zubehoer" />
      <NadelListe key={nadeln.map((n) => `${n.id}${n.count}`).join()} nadeln={nadeln} kategorie={kat} />
      {inVerwendung.length > 0 && (
        <div className="flex flex-col gap-2 px-5 pt-4 pb-6">
          {inVerwendung.map((p) => (
            <Link key={p.id} href={`/projekte/${p.id}`} className="flex items-center gap-3 rounded-lg bg-white px-4 py-3 hover:bg-sand-100">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-salbei-300" aria-hidden>
                <Icon name="projekte" size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.name}</span>
                <span className="block text-xs text-sand-800">{zahl(p.needles!.chosenMm!)} mm in Projekt verwendet</span>
              </span>
              <Icon name="weiter" size={20} />
            </Link>
          ))}
        </div>
      )}
    </Seite>
  );
}
