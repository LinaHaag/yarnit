import { z } from "zod";

/** Prüft, was der Pattern-Editor schickt (Erfassen, Bearbeiten, Anleitung im Projekt). */
const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) => z.string().trim().max(max).nullable().transform((v) => (v ? v : null));
const zahlOderNull = (max: number) => z.number().positive().max(max).nullable();

export const garnSchema = z.object({
  id: text(40).min(1),
  label: text(40).min(1),
  role: optText(60),
  color: optText(60).optional(),
  weightClass: z.number().int().min(0).max(7).nullable(),
  weightEstimated: z.boolean().optional(),
  grams: zahlOderNull(20000),
  meters: zahlOderNull(200000),
  skeins: zahlOderNull(500).optional(),
  skeinGrams: zahlOderNull(5000).optional(),
  skeinMeters: zahlOderNull(20000).optional(),
});
const nadelAngabe = z
  .object({
    type: z.enum(["haekelnadel", "stricknadel", "rundstricknadel", "nadelspiel"]),
    min: z.number().positive().max(30),
    max: z.number().positive().max(30),
    cableCm: z.number().int().min(10).max(300).nullable().optional(),
    note: text(60).nullable().optional(),
  })
  .refine((n) => n.min <= n.max, { message: "Bei den Nadeln ist «von» grösser als «bis»." });
export const nadelSchema = z
  .object({
    type: z.enum(["haekelnadel", "stricknadel", "rundstricknadel", "nadelspiel"]),
    min: z.number().positive().max(30),
    max: z.number().positive().max(30),
    cableCm: z.number().int().min(10).max(300).nullable().optional(),
    note: text(60).nullable().optional(),
    weitere: z.array(nadelAngabe).max(6).optional(),
  })
  .refine((n) => n.min <= n.max, { message: "Bei den Nadeln ist «von» grösser als «bis»." })
  .nullable();
export const materialSchema = z.array(z.object({ name: text(60).min(1), count: z.number().int().min(0).max(9999).nullable() })).max(30);
export const abschnittSchema = z
  .array(
    z.object({
      id: text(40).min(1),
      title: text(120).min(1, "Jeder Abschnitt braucht einen Titel."),
      text: text(20000),
      repeats: z.number().int().min(1).max(999).nullable().optional(),
      repeatLabel: optText(40).optional(),
      rounds: z.number().int().min(1).max(9999).nullable().optional(),
    }),
  )
  .max(200);

/** Pfade im Storage müssen im Ordner der Person liegen. */
const pfad = (userId: string) => z.string().max(300).refine((p) => p.startsWith(`${userId}/`) && !p.includes(".."), "Ungültige Datei.");

/** Verlinktes Bild (Vorschaubild beim Link-Import): nur https, nicht in unseren Speicher kopiert. */
const bildLink = z.string().max(1000).url().refine((u) => /^https:\/\//i.test(u), "Ungültiges Bild.");

export const patternSchema = (userId: string) =>
  z.object({
    title: text(160).min(1, "Bitte gib dem Pattern einen Namen."),
    technique: z.enum(["haekeln", "stricken"]).nullable(),
    object: optText(40),
    description: optText(2000),
    imagePath: z.union([pfad(userId), bildLink]).nullable(),
    sourceKind: z.enum(["manuell", "pdf", "fotos", "link", "video"]),
    sourceUrl: z.string().url().max(2000).refine((u) => /^https?:\/\//i.test(u), "Nur http(s)-Links.").nullable(),
    sourceName: optText(200),
    sourceFile: pfad(userId).nullable(),
    sourcePhotos: z.array(pfad(userId)).max(30),
    sourceMeta: z.object({ seiten: z.number().int().min(0).max(5000).optional(), bytes: z.number().int().min(0).optional(), dauer: z.number().int().min(0).optional() }),
    info: optText(5000),
    yarns: z.array(garnSchema).max(12),
    needles: nadelSchema,
    materials: materialSchema,
    sections: abschnittSchema,
  });

