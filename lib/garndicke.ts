/**
 * Garndicke aus der Nadelstärke ableiten. Grundlage: Craft Yarn Council (Klassen 0–7, siehe WEIGHT_CLASSES).
 * Die Klasse wird weiter als `weightClass` gespeichert, in der App heisst sie «Garndicke».
 */

export type Nadel = { min: number; max: number };

/** Deutsche Bezeichnungen pro Klasse: Dicke in Worten · bekannter Name. */
export const GARNDICKE: Record<number, string> = {
  0: "Hauchdünn · Lace",
  1: "Dünn · Sockenwolle",
  2: "Fein · Sport",
  3: "Mittel-fein · DK",
  4: "Mittel · Aran / Worsted",
  5: "Dick · Chunky",
  6: "Sehr dick · Super Bulky",
  7: "Extra dick · Jumbo",
};

/** Obergrenzen (Mitte der Nadel-Angabe, mm) für die Klassen 0–6; alles darüber ist 7. */
const GRENZEN = [2.25, 3.25, 3.75, 4.5, 5.5, 8, 12.75];

/** Klasse 0–7 aus der Nadel (Mitte von «von–bis»), oder null ohne Nadel. */
export function garndickeAusNadel(nadel: Nadel | null): number | null {
  if (!nadel) return null;
  const mitte = (nadel.min + nadel.max) / 2;
  if (!(mitte > 0)) return null;
  const i = GRENZEN.findIndex((g) => mitte < g);
  return i === -1 ? 7 : i;
}

/**
 * Liest eine Nadel-Eingabe wie «3», «3,5», «2,5–3», «2.5 - 3 mm», «4 bis 4,5».
 * Gibt null zurück, wenn leer oder unlesbar.
 */
export function parseNadel(text: string): Nadel | null {
  const zahlen = (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map((z) => Number(z.replace(",", ".")));
  if (zahlen.length === 0 || zahlen.length > 2 || zahlen.some((z) => !(z > 0 && z <= 30))) return null;
  const [a, b = a] = zahlen;
  return { min: Math.min(a, b), max: Math.max(a, b) };
}

/** Übliche Nadelgrössen in mm (metrisch), für das Zahlenrad. */
export const NADELGROESSEN = [
  1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9, 10, 12, 15, 20, 25,
] as const;

/** Nächste übliche Nadelgrösse, z. B. 3.6 → 3.5. */
export function naechsteNadelgroesse(mm: number): number {
  return NADELGROESSEN.reduce((best, g) => (Math.abs(g - mm) < Math.abs(best - mm) ? g : best), NADELGROESSEN[0]);
}
