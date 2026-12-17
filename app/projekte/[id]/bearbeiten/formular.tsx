"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Feld, eingabeClass } from "@/app/ui/bausteine";
import { projektSpeichern } from "@/app/aktionen/projekte";
import type { Projekt } from "@/lib/typen";
import { PatternEditor } from "@/app/patterns/editor";

/** Projekt bearbeiten: gleicher Editor wie beim Pattern, dazu Kommentar und gewählte Nadelgrösse. Ändert nur das Projekt. */
export default function ProjektBearbeiten({ projekt, bildUrl, deinGarn }: { projekt: Projekt; bildUrl: string | null; deinGarn: Record<string, string> }) {
  const router = useRouter();
  const [kommentar, setKommentar] = useState(projekt.comment ?? "");
  const [nadel, setNadel] = useState(projekt.needles?.chosenMm ? String(projekt.needles.chosenMm) : "");
  const stash = Object.fromEntries(projekt.yarns.map((g) => [g.id, g.stashYarnId]));
  const zurueck = () => router.push(`/projekte/${projekt.id}`);
  return (
    <PatternEditor
      titel="Projekt bearbeiten"
      ohneBeschreibung
      allesOffen
      deinGarn={deinGarn}
      knopf="Änderungen speichern"
      bildUrl={bildUrl}
      hinweis="Änderungen gelten nur für dieses Projekt, nicht für das Pattern."
      start={{
        title: projekt.name,
        technique: projekt.technique,
        object: projekt.object,
        description: null,
        imagePath: projekt.imagePath,
        sourceKind: projekt.sourceKind && projekt.sourceKind !== "katalog" ? projekt.sourceKind : "manuell",
        sourceUrl: projekt.sourceUrl,
        sourceName: projekt.sourceName,
        sourceFile: projekt.sourceFile,
        sourcePhotos: projekt.sourcePhotos,
        sourceMeta: projekt.sourceMeta,
        info: projekt.info,
        yarns: projekt.yarns.map(({ stashYarnId, ...g }) => (void stashYarnId, g)),
        // Ohne chosenMm (das kommt separat); Seil, Notiz und weitere Nadeln bleiben.
        needles: projekt.needles ? (({ chosenMm: _gewaehlt, ...rest }) => rest)(projekt.needles) : null,
        materials: projekt.materials,
        sections: projekt.sections,
      }}
      extra={
        <div className="flex flex-col gap-3 pt-2">
          <Feld label="Gewählte Nadelgrösse (mm, optional)">
            <input className={eingabeClass()} inputMode="decimal" value={nadel} onChange={(e) => setNadel(e.target.value)} placeholder="z. B. 4" />
          </Feld>
          <Feld label="Kommentar (optional)">
            <textarea className={`${eingabeClass()} min-h-20 py-2`} value={kommentar} onChange={(e) => setKommentar(e.target.value)} placeholder="z. B. Für Jan, Krempe doppelt" />
          </Feld>
        </div>
      }
      onZurueck={zurueck}
      onSpeichern={async (p) => {
        const mm = Number(nadel.replace(",", "."));
        const r = await projektSpeichern(projekt.id, { ...p, comment: kommentar.trim() || null, chosenMm: nadel.trim() && mm > 0 && mm <= 30 ? mm : null, stash });
        if (!r.ok) return r.fehler;
        zurueck();
        router.refresh();
        return null;
      }}
    />
  );
}
