"use client";

import { useRouter } from "next/navigation";
import YarnForm from "@/app/scan/yarn-form";
import { garnAktualisieren } from "@/app/aktionen/material";
import type { StashYarn } from "@/lib/typen";

/** Das Scan-Formular, hier fürs eigene Garn: Änderungen gelten nur für dein Material. */
export default function GarnBearbeiten({ garn }: { garn: StashYarn }) {
  const router = useRouter();
  const zurueck = () => router.push(`/material/garn/${garn.id}`);
  return (
    <YarnForm
      bearbeiten
      ohneStrichcode={!garn.barcode}
      mitKnaeuel
      startKnaeuel={garn.skeins}
      startPartie={garn.dyeLot}
      startNotiz={garn.note}
      farbtonStart={garn.colorHex}
      barcode={garn.barcode}
      reading={{
        brand: garn.brand || null,
        name: garn.name,
        colorName: garn.colorName,
        colorCode: garn.colorCode,
        dyeLot: garn.dyeLot,
        weightClass: garn.weightClass,
        grams: garn.grams,
        meters: garn.meters,
        fiber: garn.fiber,
        needleMm: garn.needleMm,
        barcode: garn.barcode,
      }}
      source="manual"
      photoUrl={null}
      lines={[]}
      titel="Garn bearbeiten"
      hinweis="Die Änderungen gelten nur für dein Material."
      speichern={async (d) => {
        const r = await garnAktualisieren(garn.id, {
          barcode: d.barcode,
          brand: d.brand,
          name: d.name,
          colorName: d.colorName,
          colorCode: d.colorCode,
          colorHex: d.colorHex,
          weightClass: d.weightClass,
          grams: d.grams,
          meters: d.meters,
          fiber: d.fiber,
          needleMm: d.needleMm,
          skeins: d.knaeuel,
          dyeLot: d.partie,
          note: d.notiz,
        });
        return r.ok ? null : r.fehler;
      }}
      onSaved={zurueck}
      onCancel={zurueck}
    />
  );
}
