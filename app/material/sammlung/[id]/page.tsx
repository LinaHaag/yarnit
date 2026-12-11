import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Kopfzeile, Leer } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { istUuid, meineGarne, meineProjekte, meineSammlungen, sitzung } from "@/lib/daten";
import { gruppiereGarne } from "@/lib/rechnen";
import { SorteKarte } from "../../karten";
import { SammlungMenue } from "../../teile";

export const metadata: Metadata = { title: "Sammlung – Yarnit" };
export const instant = false;

/** Eine Sammlung: Favoriten, In Projekt verwendet (beide automatisch) oder eine eigene. */
export default async function SammlungSeite({ params }: PageProps<"/material/sammlung/[id]">) {
  const { id } = await params;
  const { db } = await sitzung();
  const garne = await meineGarne(db);
  let titel: string;
  let auswahl;
  let eigene: { id: string; name: string } | null = null;
  if (id === "favoriten") {
    titel = "Favoriten";
    auswahl = garne.filter((g) => g.favorite);
  } else if (id === "projekte") {
    titel = "In Projekt verwendet";
    const ids = new Set((await meineProjekte(db)).filter((p) => p.status === "laufend").flatMap((p) => p.yarns.map((y) => y.stashYarnId)));
    auswahl = garne.filter((g) => ids.has(g.id));
  } else {
    if (!istUuid(id)) notFound();
    const s = (await meineSammlungen(db)).find((x) => x.id === id);
    if (!s) notFound();
    eigene = s;
    titel = s.name;
    auswahl = garne.filter((g) => s.yarnIds.includes(g.id));
  }
  const leerText =
    id === "favoriten"
      ? "Tippe im Garnprofil auf das Herz, um ein Garn zu markieren."
      : id === "projekte"
        ? "Weise einem laufenden Projekt Garn zu, dann erscheint es hier."
        : "Öffne ein Garnprofil und tippe auf «Zu Sammlung hinzufügen».";
  return (
    <Seite>
      <Kopfzeile titel={titel} zurueck="/material" rechts={eigene && <SammlungMenue id={eigene.id} name={eigene.name} />} />
      {auswahl.length === 0 ? (
        <Leer icon="ordner" titel="Noch leer" text={leerText} />
      ) : (
        <div className="flex flex-col gap-4 px-4 pt-2 pb-8">
          {gruppiereGarne(auswahl).map(({ gruppe, sorten }) => (
            <div key={gruppe.id} className="flex flex-col gap-2">
              <p className="text-sm text-text-sekundaer">
                {gruppe.name} – {gruppe.nadel}
              </p>
              {sorten.map((s) => (
                <SorteKarte key={s.key} name={s.name} brand={s.brand} farben={s.farben} />
              ))}
            </div>
          ))}
        </div>
      )}
    </Seite>
  );
}
