import daten from "../data/garne-startbestand.json";
import { yarn, type Yarn } from "./yarn-schema";

/**
 * Startbestand der Wolldatenbank: echte Strichcodes (EAN) mit Angaben aus einer Online-Recherche
 * (Quelle und Datum stehen in data/garne-startbestand.json, die Shop-Seite pro Garn in `sourceUrl`).
 * Die Datei wird nur gelesen. Korrekturen aus der App landen wie neue Garne in der eigenen Datenbank
 * und haben dort Vorrang (siehe lib/yarn-store.ts).
 */
export function startbestand(): Record<string, Yarn> {
  const db: Record<string, Yarn> = {};
  const datum = new Date(daten.abgerufen).toISOString();
  for (const g of daten.garne) {
    const parsed = yarn.safeParse({ ...g, source: "startbestand", createdAt: datum, updatedAt: datum });
    if (parsed.success) db[parsed.data.barcode] = parsed.data;
  }
  return db;
}
