import { z } from "zod";

/**
 * Stärkeklassen nach Craft Yarn Council: 0 Lace … 7 Jumbo, mit empfohlener Stricknadel in mm
 * (Jumbo: «12.75 mm und mehr», 25 mm als obere Grenze gesetzt).
 * https://www.craftyarncouncil.com/standards/yarn-weight-system
 */
export const WEIGHT_CLASSES = [
  { id: 0, name: "Lace", needleMm: { min: 1.5, max: 2.25 } },
  { id: 1, name: "Super Fine (Sock, Fingering)", needleMm: { min: 2.25, max: 3.25 } },
  { id: 2, name: "Fine (Sport)", needleMm: { min: 3.25, max: 3.75 } },
  { id: 3, name: "Light (DK)", needleMm: { min: 3.75, max: 4.5 } },
  { id: 4, name: "Medium (Worsted, Aran)", needleMm: { min: 4.5, max: 5.5 } },
  { id: 5, name: "Bulky (Chunky)", needleMm: { min: 5.5, max: 8 } },
  { id: 6, name: "Super Bulky", needleMm: { min: 8, max: 12.75 } },
  { id: 7, name: "Jumbo", needleMm: { min: 12.75, max: 25 } },
] as const;

const fiber = z.object({
  material: z.string().describe("Faser, z. B. 'Merino', 'Baumwolle', 'Polyamid'"),
  percent: z.number().describe("Anteil in Prozent, 0–100"),
});

const needleRangeMm = z.object({
  min: z.number().describe("Kleinste empfohlene Nadelstärke in mm"),
  max: z.number().describe("Grösste empfohlene Nadelstärke in mm (gleich min, wenn nur eine angegeben)"),
});

/**
 * Felder eines Garns, die für alle gleich sind (pro Strichcode).
 * Der Strichcode steht in der Regel für Garn + Farbe, nicht für die Partie.
 */
export const yarnFields = z.object({
  brand: z.string().min(1).describe("Marke / Hersteller"),
  name: z.string().min(1).describe("Name des Garns"),
  colorName: z.string().nullable().describe("Farbname, falls angegeben"),
  colorCode: z.string().nullable().describe("Farbnummer, falls angegeben"),
  weightClass: z
    .number()
    .int()
    .nullable()
    .describe("Stärkeklasse nach Craft Yarn Council, 0 (Lace) bis 7 (Jumbo), nur wenn sicher ableitbar"),
  grams: z.number().nullable().describe("Gewicht pro Knäuel in Gramm"),
  meters: z.number().nullable().describe("Lauflänge pro Knäuel in Metern (Yards umrechnen: × 0.9144)"),
  fiber: z.array(fiber).describe("Faserzusammensetzung, leer, wenn nicht lesbar"),
  needleMm: needleRangeMm.nullable().describe("Empfohlene Nadelstärke in mm"),
});

export type YarnFields = z.infer<typeof yarnFields>;

/** Was Claude aus dem Foto der Banderole liest. */
export const labelReading = yarnFields.extend({
  brand: z.string().nullable().describe("Marke / Hersteller, null wenn nicht lesbar"),
  name: z.string().nullable().describe("Name des Garns, null wenn nicht lesbar"),
  dyeLot: z.string().nullable().describe("Partie / Dye Lot / Lot-Nr., falls angegeben"),
  barcode: z
    .string()
    .nullable()
    .describe("Die Ziffern unter dem Strichcode, nur wenn vollständig lesbar, sonst null"),
});

export type LabelReading = z.infer<typeof labelReading>;

/** Farbe des Garns als #rrggbb, von Hand gewählt (oder aus dem Farbnamen vorgeschlagen). Nur für die Darstellung. */
const colorHex = z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional();

/** Ein gespeichertes Garn in unserer Wolldatenbank. */
export const yarn = yarnFields.extend({
  barcode: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  /** label-photo: von einer Nutzerin erfasst. startbestand: aus data/garne-startbestand.json (Online-Recherche). */
  source: z.enum(["label-photo", "startbestand"]),
  /** Woher die Angaben stammen (nur beim Startbestand: die Shop-Seite mit Strichcode und Angaben). */
  sourceUrl: z.string().url().optional(),
  colorHex,
});

export type Yarn = z.infer<typeof yarn>;

/** Was der Client zum Speichern schickt. */
export const newYarnInput = yarnFields.extend({
  barcode: z.string(),
  weightClass: z.number().int().min(0).max(7).nullable(),
  colorHex,
});

/** Eine Garnlinie (Marke + Name) mit den Angaben, die für alle Farben gleich sind. Für Vorschläge im Formular. */
export type YarnLine = Pick<Yarn, "brand" | "name" | "weightClass" | "grams" | "meters" | "fiber" | "needleMm">;
