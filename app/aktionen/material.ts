"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sitzung, yarnZeile } from "@/lib/daten";
import { normalizeGtin } from "@/lib/gtin";
import { ZUBEHOER_KATEGORIEN, type StashYarnEingabe } from "@/lib/typen";

/**
 * Aktionen für Material (Garn, Sammlungen, Zubehör). Jede Aktion prüft die Anmeldung (sitzung) und die Eingaben;
 * Row Level Security in Supabase lässt ohnehin nur eigene Zeilen zu.
 */

export type Ergebnis<T = undefined> = { ok: true; daten?: T } | { ok: false; fehler: string };

const fehler = (text: string): Ergebnis<never> => ({ ok: false, fehler: text });
const neuLaden = () => revalidatePath("/", "layout");

const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) => z.string().trim().max(max).nullable().transform((v) => (v ? v : null));
const uuid = z.string().uuid();

const garnSchema = z.object({
  barcode: z.string().nullable().transform((v) => (v ? normalizeGtin(v) : null)),
  brand: text(80),
  name: text(120).min(1, "Name fehlt."),
  colorName: optText(80),
  colorCode: optText(40),
  colorHex: z.string().regex(/^#[0-9a-f]{6}$/i).nullable(),
  weightClass: z.number().int().min(0).max(7).nullable(),
  grams: z.number().positive().max(10000).nullable(),
  meters: z.number().positive().max(100000).nullable(),
  fiber: z.array(z.object({ material: text(60).min(1), percent: z.number().min(0).max(100) })).max(10),
  needleMm: z.object({ min: z.number().positive().max(30), max: z.number().positive().max(30) }).nullable(),
  skeins: z.number().min(0).max(1000),
  dyeLot: optText(40),
  note: optText(500),
});

// Die Spalte «note» kommt aus Migration 0005; fehlt sie in Supabase, sagen wir das, statt nur «hat nicht geklappt».
const NOTIZ_FEHLT = "Die Notiz kann noch nicht gespeichert werden (Datenbank noch nicht eingerichtet). Lösche die Notiz und speichere nochmals.";

/** Fotopfad muss im eigenen Ordner liegen (Bucket «yarnit/<user_id>/…»). */
const eigenerPfad = (pfad: string | null, userId: string) => pfad == null || (pfad.startsWith(`${userId}/`) && !pfad.includes(".."));

// ── Garn ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Garn ins eigene Material. Gibt es dasselbe Garn (gleicher Strichcode) schon, kommen die Knäuel dazu.
 */
export async function garnHinzufuegen(eingabe: StashYarnEingabe): Promise<Ergebnis<{ id: string; zusammengelegt: boolean; vorrat: number }>> {
  const { db } = await sitzung();
  const p = garnSchema.safeParse(eingabe);
  if (!p.success) return fehler(p.error.issues[0]?.message ?? "Angaben unvollständig.");
  const g = p.data;
  if (g.barcode) {
    const { data: vorhanden } = await db.from("stash_yarns").select("id, skeins").eq("barcode", g.barcode).maybeSingle();
    if (vorhanden) {
      const vorrat = Number(vorhanden.skeins) + g.skeins;
      const { error } = await db
        .from("stash_yarns")
        .update({ skeins: vorrat, updated_at: new Date().toISOString() })
        .eq("id", vorhanden.id);
      if (error) return fehler("Speichern hat nicht geklappt.");
      neuLaden();
      return { ok: true, daten: { id: vorhanden.id, zusammengelegt: true, vorrat } };
    }
  }
  const { data, error } = await db.from("stash_yarns").insert(yarnZeile(g)).select("id").single();
  if (error && g.note && /note/.test(error.message)) return fehler(NOTIZ_FEHLT);
  if (error || !data) return fehler("Speichern hat nicht geklappt. Sind die Tabellen in Supabase eingerichtet?");
  neuLaden();
  return { ok: true, daten: { id: data.id, zusammengelegt: false, vorrat: g.skeins } };
}

/** Wie viele Knäuel mit diesem Strichcode schon im eigenen Material sind (null: noch keins). */
export async function vorratZuStrichcode(barcode: string): Promise<number | null> {
  const { db } = await sitzung();
  if (!barcode) return null;
  const { data } = await db.from("stash_yarns").select("skeins").eq("barcode", barcode).maybeSingle();
  return data ? Number(data.skeins) : null;
}

export async function garnAktualisieren(id: string, eingabe: StashYarnEingabe): Promise<Ergebnis> {
  const { db } = await sitzung();
  const p = garnSchema.safeParse(eingabe);
  if (!uuid.safeParse(id).success || !p.success) return fehler(p.success ? "Unbekanntes Garn." : (p.error.issues[0]?.message ?? "Angaben unvollständig."));
  const { error } = await db.from("stash_yarns").update({ ...yarnZeile(p.data), updated_at: new Date().toISOString() }).eq("id", id);
  if (error && p.data.note && /note/.test(error.message)) return fehler(NOTIZ_FEHLT);
  if (error) return fehler("Speichern hat nicht geklappt.");
  // Notiz gelöscht: eigens leeren (ohne Fehler, falls Migration 0005 noch fehlt und es die Spalte nicht gibt).
  if (!p.data.note) await db.from("stash_yarns").update({ note: null }).eq("id", id);
  neuLaden();
  return { ok: true };
}

export async function knaeuelSetzen(id: string, anzahl: number): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success || !(anzahl >= 0 && anzahl <= 1000)) return fehler("Ungültige Anzahl.");
  const { error } = await db.from("stash_yarns").update({ skeins: anzahl, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function favoritSetzen(id: string, favorit: boolean): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekanntes Garn.");
  const { error } = await db.from("stash_yarns").update({ favorite: favorit }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function garnFotoSetzen(id: string, pfad: string | null): Promise<Ergebnis> {
  const { db, person } = await sitzung();
  if (!uuid.safeParse(id).success || !eigenerPfad(pfad, person.id)) return fehler("Ungültiges Foto.");
  const { error } = await db.from("stash_yarns").update({ photo_path: pfad }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function garnLoeschen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekanntes Garn.");
  const { error } = await db.from("stash_yarns").delete().eq("id", id);
  if (error) return fehler("Löschen hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

// ── Sammlungen ──────────────────────────────────────────────────────────────────────────────────────

export async function sammlungAnlegen(name: string, yarnIds: string[] = []): Promise<Ergebnis<{ id: string }>> {
  const { db } = await sitzung();
  const n = text(80).min(1, "Bitte gib einen Namen ein.").safeParse(name);
  if (!n.success) return fehler(n.error.issues[0].message);
  const { data, error } = await db.from("collections").insert({ name: n.data }).select("id").single();
  if (error || !data) return fehler("Speichern hat nicht geklappt.");
  const ids = yarnIds.filter((y) => uuid.safeParse(y).success);
  if (ids.length) await db.from("collection_yarns").insert(ids.map((y) => ({ collection_id: data.id, stash_yarn_id: y })));
  neuLaden();
  return { ok: true, daten: { id: data.id } };
}

export async function sammlungUmbenennen(id: string, name: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  const n = text(80).min(1, "Bitte gib einen Namen ein.").safeParse(name);
  if (!uuid.safeParse(id).success || !n.success) return fehler("Bitte gib einen Namen ein.");
  const { error } = await db.from("collections").update({ name: n.data }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function sammlungLoeschen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekannte Sammlung.");
  const { error } = await db.from("collections").delete().eq("id", id);
  if (error) return fehler("Löschen hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

/** Garn in Sammlungen: genau die gewählten Sammlungen enthalten das Garn danach. */
export async function sammlungenFuerGarn(yarnId: string, sammlungIds: string[]): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(yarnId).success || sammlungIds.some((s) => !uuid.safeParse(s).success)) return fehler("Ungültige Auswahl.");
  const { error: e1 } = await db.from("collection_yarns").delete().eq("stash_yarn_id", yarnId);
  if (e1) return fehler("Speichern hat nicht geklappt.");
  if (sammlungIds.length) {
    const { error } = await db.from("collection_yarns").insert(sammlungIds.map((c) => ({ collection_id: c, stash_yarn_id: yarnId })));
    if (error) return fehler("Speichern hat nicht geklappt.");
  }
  neuLaden();
  return { ok: true };
}

// ── Zubehör ─────────────────────────────────────────────────────────────────────────────────────────

const werkzeugSchema = z
  .object({
    category: z.enum(ZUBEHOER_KATEGORIEN),
    name: optText(80),
    sizeMm: z.number().positive().max(30).nullable(),
    cableCm: z.number().int().positive().max(300).nullable(),
    modular: z.boolean().optional(),
    count: z.number().int().min(0).max(999),
    variants: z.array(z.object({ name: text(40).min(1), count: z.number().int().min(0).max(9999) })).max(20),
    variantKind: z.enum(["farben", "groessen"]).nullable(),
    photoPath: z.string().max(300).nullable(),
  })
  .refine((w) => (w.category === "sonstiges" ? Boolean(w.name) : w.category === "seil" ? w.cableCm != null : w.sizeMm != null), {
    message: "Bitte wähle eine Grösse (bei Seilen: eine Länge, bei Sonstigem: einen Namen).",
  });
export type WerkzeugEingabe = z.input<typeof werkzeugSchema>;

const werkzeugZeile = (w: z.output<typeof werkzeugSchema>) => ({
  category: w.category,
  name: w.category === "sonstiges" ? w.name : null,
  size_mm: w.category === "sonstiges" || w.category === "seil" ? null : w.sizeMm,
  // Modulare Rundstricknadel: nur Spitzen, das Seil wird separat erfasst.
  cable_cm: w.category === "seil" || (w.category === "rundstricknadel" && !w.modular) ? w.cableCm : null,
  // Nur bei Rundstricknadeln mitschicken (Spalte aus Migration 0003).
  ...(w.category === "rundstricknadel" ? { modular: Boolean(w.modular) } : {}),
  // Mit Varianten ergibt sich die Anzahl aus der Summe.
  count: w.category === "sonstiges" && w.variantKind && w.variants.length ? w.variants.reduce((n, v) => n + v.count, 0) : w.count,
  variants: w.category === "sonstiges" && w.variantKind ? w.variants : [],
  variant_kind: w.category === "sonstiges" && w.variants.length ? w.variantKind : null,
  photo_path: w.photoPath,
  updated_at: new Date().toISOString(),
});

/** Zubehör erfassen. Gleiche Nadel (Kategorie, Grösse, Seillänge) zählt nur hoch. */
export async function zubehoerSpeichern(id: string | null, eingabe: WerkzeugEingabe): Promise<Ergebnis<{ id: string }>> {
  const { db, person } = await sitzung();
  const p = werkzeugSchema.safeParse(eingabe);
  if (!p.success) return fehler(p.error.issues[0]?.message ?? "Angaben unvollständig.");
  if (!eigenerPfad(p.data.photoPath, person.id)) return fehler("Ungültiges Foto.");
  const zeile = werkzeugZeile(p.data);
  if (id) {
    if (!uuid.safeParse(id).success) return fehler("Unbekanntes Zubehör.");
    const { error } = await db.from("tools").update(zeile).eq("id", id);
    if (error) return fehler("Speichern hat nicht geklappt.");
    neuLaden();
    return { ok: true, daten: { id } };
  }
  if (zeile.category !== "sonstiges") {
    let q = db.from("tools").select("id, count").eq("category", zeile.category);
    q = zeile.size_mm == null ? q.is("size_mm", null) : q.eq("size_mm", zeile.size_mm);
    q = zeile.cable_cm == null ? q.is("cable_cm", null) : q.eq("cable_cm", zeile.cable_cm);
    if ("modular" in zeile) q = q.eq("modular", zeile.modular);
    const { data: gleich } = await q.maybeSingle();
    if (gleich) {
      const { error } = await db.from("tools").update({ count: gleich.count + zeile.count, updated_at: zeile.updated_at }).eq("id", gleich.id);
      if (error) return fehler("Speichern hat nicht geklappt.");
      neuLaden();
      return { ok: true, daten: { id: gleich.id } };
    }
  }
  const { data, error } = await db.from("tools").insert(zeile).select("id").single();
  if (error || !data) return fehler("Speichern hat nicht geklappt. Sind die Tabellen in Supabase eingerichtet?");
  neuLaden();
  return { ok: true, daten: { id: data.id } };
}

/** Mehrere Nadeln oder Seile auf einmal erfassen (z. B. 3, 3,5 und 4 mm). Bricht beim ersten Fehler ab. */
export async function zubehoerMehrereSpeichern(liste: WerkzeugEingabe[]): Promise<Ergebnis<{ anzahl: number }>> {
  if (!Array.isArray(liste) || liste.length === 0 || liste.length > 40) return fehler("Bitte wähle mindestens eine Grösse.");
  let n = 0;
  for (const e of liste) {
    const r = await zubehoerSpeichern(null, e);
    if (!r.ok) return r;
    n++;
  }
  return { ok: true, daten: { anzahl: n } };
}

export async function zubehoerAnzahl(id: string, anzahl: number): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success || !(Number.isInteger(anzahl) && anzahl >= 0 && anzahl <= 999)) return fehler("Ungültige Anzahl.");
  const { error } = await db.from("tools").update({ count: anzahl, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function zubehoerLoeschen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekanntes Zubehör.");
  const { error } = await db.from("tools").delete().eq("id", id);
  if (error) return fehler("Löschen hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}
