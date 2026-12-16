import type { Metadata } from "next";
import { Kopfzeile } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { meineMasse, sitzung } from "@/lib/daten";
import { STANDARD_MASSE } from "@/lib/typen";
import MasseListe from "./liste";

export const metadata: Metadata = { title: "Grössentabelle – Yarnit" };
export const instant = false;

/** Grössentabelle: Standard-Masse (Brust, Taille, Hüfte, Kopf, Arm, Fuss) plus eigene. Nur für dich. */
export default async function MasseSeite() {
  const { db } = await sitzung();
  const masse = await meineMasse(db);
  const zeilen = [
    ...STANDARD_MASSE.map((name, i) => masse.find((m) => m.name === name) ?? { id: null, name, valueCm: null, sort: i }),
    ...masse.filter((m) => !(STANDARD_MASSE as readonly string[]).includes(m.name)),
  ];
  return (
    <Seite>
      <Kopfzeile titel="Grössentabelle" zurueck="/profil" />
      <div className="flex flex-col gap-4 px-5 pb-8">
        <p className="text-[13px] text-sand-800">Nur für dich. Hilft dir bei der Grössenwahl.</p>
        <MasseListe zeilen={zeilen} standard={[...STANDARD_MASSE]} />
      </div>
    </Seite>
  );
}
