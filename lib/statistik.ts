import { DICKE_KURZ } from "./rechnen";
import type { Projekt, StashYarn } from "./typen";

/** Ein Fussballfeld ist rund 105 m lang (FIFA-Empfehlung 105 × 68 m). */
export const FUSSBALLFELD_M = 105;

const haeufigste = <T,>(werte: T[]): { wert: T; anteil: number } | null => {
  if (!werte.length) return null;
  const n = new Map<T, number>();
  for (const w of werte) n.set(w, (n.get(w) ?? 0) + 1);
  const [wert, k] = [...n].sort((a, b) => b[1] - a[1])[0];
  return { wert, anteil: k / werte.length };
};

/**
 * Profil-Statistik aus echten Daten. «Verarbeitet» = beim Abschliessen abgezogene Gramm; die Meter dazu kommen aus
 * dem Bedarf der fertigen Projekte (nur wo das Pattern Meter nennt), darum «rund».
 */
export function statistik(garne: StashYarn[], projekte: Projekt[]) {
  const fertig = projekte.filter((p) => p.status === "fertig");
  const laufend = projekte.filter((p) => p.status === "laufend");
  const verarbeitetG = fertig.reduce((n, p) => n + p.usedGrams, 0);
  const verarbeitetM = fertig.reduce((n, p) => n + p.yarns.reduce((m, g) => m + (g.meters ?? 0), 0), 0);
  const ersterStart = projekte.map((p) => p.createdAt).sort()[0] ?? null;
  const technik = haeufigste(projekte.map((p) => p.technique).filter((t) => t != null));
  const dicke = haeufigste(garne.flatMap((g) => (g.weightClass != null ? Array(Math.max(1, Math.round(g.skeins))).fill(g.weightClass) : [])));
  const farbe = haeufigste(garne.map((g) => g.colorName?.split(/[\s-]/)[0]?.trim()).filter((f): f is string => Boolean(f)));
  const faser = haeufigste(garne.flatMap((g) => (g.fiber[0] ? [g.fiber[0].material] : [])));
  return {
    verarbeitetG,
    verarbeitetM,
    fussballfelder: Math.round(verarbeitetM / FUSSBALLFELD_M),
    vorratKnaeuel: garne.reduce((n, g) => n + g.skeins, 0),
    vorratG: garne.reduce((n, g) => n + (g.grams ?? 0) * g.skeins, 0),
    farben: garne.filter((g) => g.skeins > 0).length,
    gestartet: projekte.length,
    seit: ersterStart,
    abgeschlossen: fertig.length,
    quote: projekte.length ? fertig.length / projekte.length : 0,
    offen: laufend.length,
    lieblings: {
      dicke: dicke ? DICKE_KURZ[dicke.wert as number] : null,
      technik: technik ? { name: technik.wert === "haekeln" ? "Häkeln" : "Stricken", anteil: technik.anteil } : null,
      farbe: farbe?.wert ?? null,
      faser: faser?.wert ?? null,
    },
  };
}
