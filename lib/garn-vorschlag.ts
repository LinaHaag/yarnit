import type { YarnLine } from "@/lib/yarn-schema";

/** Name vergleichbar machen: klein, ohne Akzente, ohne Satzzeichen, einfache Leerzeichen. */
function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Farbe und Zusätze aus dem Garnnamen im Pattern entfernen («Alpaca Silk, Fb. 22» → «alpaca silk»). */
export function garnNameKern(name: string): string {
  return norm(name.replace(/\s*[,(–-]?\s*(?:fb|farbe|col|colou?r|nr|no)\.?\s*[\w/-]+\)?\s*$/i, "").replace(/\(.*?\)/g, " "));
}

/**
 * Sucht in der Wolldatenbank ein Garn, das zum Namen im Pattern passt (Entscheid 16.12.2026: nur als Vorschlag zum
 * Antippen). Treffer nur bei gleichem Namen, mit oder ohne Marke davor; «Alpaca Silk» passt also nicht zu «Alpaca».
 * Gibt nur Garne mit Gramm und Metern zurück, sonst bringt der Vorschlag nichts.
 */
export function garnAusDatenbank(name: string | null | undefined, linien: YarnLine[]): YarnLine | null {
  if (!name) return null;
  const kern = garnNameKern(name);
  if (kern.length < 3) return null;
  const treffer = linien.filter((l) => {
    if (!l.grams || !l.meters) return false;
    const n = norm(l.name);
    const mitMarke = norm(`${l.brand} ${l.name}`);
    return kern === n || kern === mitMarke;
  });
  if (treffer.length === 0) return null;
  // Mehrere Marken mit gleichem Namen: nur vorschlagen, wenn die Angaben gleich sind.
  const erstes = treffer[0];
  const gleich = treffer.every((t) => t.grams === erstes.grams && t.meters === erstes.meters);
  const mitMarke = treffer.find((t) => kern === norm(`${t.brand} ${t.name}`));
  return mitMarke ?? (gleich ? erstes : null);
}

/**
 * Übernimmt Knäuelgrösse und Lauflänge aus der Wolldatenbank und rechnet die Gesamtmenge nach: aus den
 * Gramm im Pattern (Meter genau, Knäuel auf halbe aufgerundet), sonst aus der Anzahl Knäuel. Die Dicke kommt aus der
 * Datenbank, ausser die Person hat sie selbst gewählt.
 */
export function ausDatenbankUebernehmen(
  g: { skeins?: number | null; grams: number | null; meters: number | null; weightClass: number | null; weightEstimated?: boolean },
  l: YarnLine,
): { skeins: number | null; skeinGrams: number; skeinMeters: number; grams: number | null; meters: number | null; weightClass?: number; weightEstimated?: boolean } {
  const sg = l.grams as number;
  const sm = l.meters as number;
  let { skeins = null, grams, meters } = g;
  // Gramm aus dem Pattern gehen vor (die Anzahl Knäuel passt sich an die neue Knäuelgrösse an).
  if (grams) {
    skeins = Math.ceil((grams / sg) * 2) / 2;
    meters = Math.round((grams / sg) * sm);
  } else if (skeins) {
    grams = Math.round(skeins * sg * 10) / 10;
    meters = Math.round(skeins * sm);
  }
  const dicke = (g.weightClass == null || g.weightEstimated) && l.weightClass != null ? { weightClass: l.weightClass, weightEstimated: false } : {};
  return { skeins, skeinGrams: sg, skeinMeters: sm, grams, meters, ...dicke };
}
