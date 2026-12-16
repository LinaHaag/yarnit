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

/**
 * Untergrenzen der Lauflänge (Meter pro 100 g) für die Klassen 0–6; darunter ist 7.
 * Faustregel: je mehr Meter auf 100 g, desto dünner das Garn. Schwere Fasern (Baumwolle, Bouclé) können
 * eine Klasse daneben liegen, darum gilt das Ergebnis immer als Schätzung.
 */
const LAUFLAENGE_AB = [600, 300, 250, 200, 120, 80, 40];

/** Klasse 0–7 aus Gramm und Metern (z. B. 50 g = 80 m → 160 m pro 100 g → Mittel), oder null. */
export function garndickeAusLauflaenge(gramm: number | null | undefined, meter: number | null | undefined): number | null {
  if (!gramm || !meter || !(gramm > 0) || !(meter > 0)) return null;
  const pro100 = (meter / gramm) * 100;
  const i = LAUFLAENGE_AB.findIndex((ab) => pro100 >= ab);
  return i === -1 ? 7 : i;
}

/** Kurze Hilfe pro Klasse: typische Lauflänge und Nadel, damit die Namen etwas sagen. */
export const DICKE_HILFE: Record<number, string> = {
  0: "über 600 m pro 100 g, Nadel bis 2.25 mm",
  1: "300–600 m pro 100 g, Nadel 2.25–3.25 mm",
  2: "250–300 m pro 100 g, Nadel 3.25–3.75 mm",
  3: "200–250 m pro 100 g, Nadel 3.75–4.5 mm",
  4: "120–200 m pro 100 g, Nadel 4.5–5.5 mm",
  5: "80–120 m pro 100 g, Nadel 5.5–8 mm",
  6: "40–80 m pro 100 g, Nadel 8–12.75 mm",
  7: "unter 40 m pro 100 g, Nadel ab 12.75 mm",
};

export type GarnMenge = {
  skeins?: number | null;
  skeinGrams?: number | null;
  skeinMeters?: number | null;
  grams: number | null;
  meters: number | null;
};

const rund = (n: number, stellen = 1) => Math.round(n * 10 ** stellen) / 10 ** stellen;

/**
 * Rechnet Knäuel und Gesamtmenge gegenseitig aus, damit man nichts von Hand rechnen muss.
 * - Knäuel × Knäuelgrösse → Gesamtmenge (Gramm, Meter).
 * - Gesamtmenge und Anzahl Knäuel → Knäuelgrösse.
 * - Gesamtmenge und Knäuelgrösse → Anzahl Knäuel (auf halbe Knäuel aufgerundet).
 * `geaendert` sagt, welches Feld die Person zuletzt eingegeben hat; dieses bleibt, wie es ist.
 * `abgeleitet`: Felder, die die App selbst ausgerechnet hat. Ändert sich nur die Anzahl Knäuel (z. B. mit +/- über
 * Zwischenwerte), wird eine abgeleitete Knäuelgrösse aus der Gesamtmenge neu gerechnet, statt die Gesamtmenge zu ändern.
 */
export function garnMengeRechnen<T extends GarnMenge>(g: T, geaendert: keyof GarnMenge, abgeleitet: ReadonlySet<keyof GarnMenge> = new Set()): T {
  const n = { ...g };
  const knaeuelFeld = geaendert === "skeins" || geaendert === "skeinGrams" || geaendert === "skeinMeters";
  if (geaendert === "skeins" && n.skeins) {
    if (n.grams && abgeleitet.has("skeinGrams")) n.skeinGrams = rund(n.grams / n.skeins);
    if (n.meters && abgeleitet.has("skeinMeters")) n.skeinMeters = rund(n.meters / n.skeins, 0);
  }
  if (knaeuelFeld) {
    if (n.skeins && n.skeinGrams) n.grams = rund(n.skeins * n.skeinGrams);
    if (n.skeins && n.skeinMeters) n.meters = rund(n.skeins * n.skeinMeters, 0);
    // Nur Anzahl geändert, aber Gesamtmenge bekannt: Knäuelgrösse daraus.
    if (geaendert === "skeins" && n.skeins) {
      if (!n.skeinGrams && n.grams) n.skeinGrams = rund(n.grams / n.skeins);
      if (!n.skeinMeters && n.meters) n.skeinMeters = rund(n.meters / n.skeins, 0);
    }
    return n;
  }
  if (n.skeins) {
    if (geaendert === "grams" && n.grams) n.skeinGrams = rund(n.grams / n.skeins);
    if (geaendert === "meters" && n.meters) n.skeinMeters = rund(n.meters / n.skeins, 0);
  } else {
    const aus = geaendert === "grams" && n.grams && n.skeinGrams ? n.grams / n.skeinGrams : geaendert === "meters" && n.meters && n.skeinMeters ? n.meters / n.skeinMeters : null;
    if (aus) n.skeins = Math.ceil(aus * 2) / 2;
    if (n.skeins && geaendert === "grams" && n.skeinMeters && !n.meters) n.meters = rund(n.skeins * n.skeinMeters, 0);
    if (n.skeins && geaendert === "meters" && n.skeinGrams && !n.grams) n.grams = rund(n.skeins * n.skeinGrams);
  }
  return n;
}
