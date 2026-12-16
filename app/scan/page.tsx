import type { Metadata } from "next";
import { istUuid, meinGarn, sitzung } from "@/lib/daten";
import Scanner from "./scanner";

export const metadata: Metadata = { title: "Garn scannen – Yarnit" };

// Liest die Sitzung (Login-Pflicht) und ?ohne=1 aus der Adresse.
export const instant = false;

/** Vollbild-Flow ohne Tab-Bar. `?ohne=1`: Garn ohne Strichcode von Hand erfassen. `?weitere=<id>`: weitere Farbe eines Garns. */
export default async function ScanPage({ searchParams }: PageProps<"/scan">) {
  const { db } = await sitzung();
  const { ohne, weitere } = await searchParams;
  // «+ Farbe» im Garnprofil: neue Farbe derselben Sorte, alle anderen Angaben werden übernommen.
  const von = typeof weitere === "string" && istUuid(weitere) ? await meinGarn(db, weitere) : null;
  const linie = von
    ? { brand: von.brand, name: von.name, weightClass: von.weightClass, grams: von.grams, meters: von.meters, fiber: von.fiber, needleMm: von.needleMm }
    : null;
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50">
        <Scanner startOhneStrichcode={ohne === "1"} startWeitere={linie} />
      </div>
    </div>
  );
}
