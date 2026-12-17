import { z } from "zod";
import daten from "../data/garnkatalog.json";
import { yarnFields, type LabelReading, type YarnFields } from "./yarn-schema";

/**
 * Garnkatalog: echte Garne aus Schweizer Shops, für die wir (noch) keinen Strichcode haben
 * (Quelle und Datum in data/garnkatalog.json, die Shop-Seite pro Garn in `sourceUrl`).
 *
 * Scannt jemand einen unbekannten Strichcode, sucht die App hier nach dem Garn («Ist es dieses Garn?»).
 * Wer bestätigt und speichert, legt Strichcode + Angaben in der gemeinsamen Wolldatenbank ab: so lernt
 * die App den Strichcode, und der nächste Scan findet das Garn direkt.
 */
export type KatalogGarn = YarnFields & { sourceUrl: string };

const katalogGarn = yarnFields.extend({ sourceUrl: z.string().url() });

let cache: { garn: KatalogGarn; text: string; marke: string; name: string; farbe: string }[] | null = null;

/** Kleinbuchstaben, ohne Akzente und Satzzeichen: «Schöller+Stahl» → «scholler stahl». */
export function normal(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Farbnummern vergleichbar machen: «0018», «18» und «197.0018» → «18». */
export function farbnummer(s: string | null | undefined): string {
  const teile = normal(s).split(" ").filter(Boolean);
  const letzte = teile.at(-1) ?? "";
  return letzte.replace(/^0+(?=\d)/, "");
}

function eintraege() {
  if (cache) return cache;
  cache = [];
  for (const g of daten.garne) {
    const parsed = katalogGarn.safeParse(g);
    if (!parsed.success) continue;
    const garn = parsed.data;
    cache.push({
      garn,
      text: normal(`${garn.brand} ${garn.name} ${garn.colorName ?? ""} ${garn.colorCode ?? ""}`),
      marke: normal(garn.brand),
      name: normal(garn.name),
      farbe: farbnummer(garn.colorCode),
    });
  }
  return cache;
}

export function anzahl(): number {
  return eintraege().length;
}

const sortieren = (a: KatalogGarn, b: KatalogGarn) =>
  a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name) || (a.colorCode ?? "").localeCompare(b.colorCode ?? "", undefined, { numeric: true });

/** Freitext-Suche: jedes Wort muss in Marke, Name, Farbe oder Farbnummer vorkommen. */
export function suchen(q: string, max = 30): KatalogGarn[] {
  const woerter = normal(q).split(" ").filter(Boolean);
  if (!woerter.length) return [];
  return eintraege()
    .filter((e) => woerter.every((w) => e.text.includes(w)))
    .map((e) => e.garn)
    .sort(sortieren)
    .slice(0, max);
}

/**
 * Passende Garne zu dem, was von der Banderole gelesen wurde. Marke muss stimmen; dann zählt der Name
 * (alle Wörter des Katalognamens kommen im gelesenen Namen vor oder umgekehrt). Ist die Farbnummer gelesen,
 * kommen genaue Treffer zuerst; ohne Farbnummer alle Farben des Garns.
 */
export function passendZu(r: Pick<LabelReading, "brand" | "name" | "colorCode">, max = 30): KatalogGarn[] {
  const marke = normal(r.brand);
  const name = normal(r.name);
  if (!marke || !name) return [];
  const nameWoerter = name.split(" ");
  const kandidaten = eintraege().filter((e) => {
    if (!(e.marke.includes(marke) || marke.includes(e.marke))) return false;
    const katalogWoerter = e.name.split(" ");
    return katalogWoerter.every((w) => nameWoerter.includes(w)) || nameWoerter.every((w) => katalogWoerter.includes(w));
  });
  const farbe = farbnummer(r.colorCode);
  if (farbe) {
    const genau = kandidaten.filter((e) => e.farbe === farbe);
    if (genau.length) return genau.map((e) => e.garn).sort(sortieren).slice(0, max);
  }
  return kandidaten.map((e) => e.garn).sort(sortieren).slice(0, max);
}
