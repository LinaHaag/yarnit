"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { einPattern, einProjekt, sitzung } from "@/lib/daten";
import { abschnittSchema, garnSchema, materialSchema, nadelSchema, patternSchema } from "@/lib/pattern-schema";
import type { AbschnittStand, PatternEingabe, ProjektGarn } from "@/lib/typen";
import type { Ergebnis } from "./material";

const fehler = (text: string): Ergebnis<never> => ({ ok: false, fehler: text });
const neuLaden = () => revalidatePath("/", "layout");
const uuid = z.string().uuid();
const jetzt = () => new Date().toISOString();

const neuSchema = z.object({
  patternId: uuid.nullable(),
  name: z.string().trim().max(160),
  /** Zuweisung: Garn-ID im Pattern (bzw. neue) → eigenes Garn. */
  yarns: z.array(garnSchema.extend({ stashYarnId: uuid.nullable() })).max(12),
  needles: nadelSchema,
  chosenMm: z.number().positive().max(30).nullable(),
  comment: z.string().trim().max(2000).nullable(),
  technique: z.enum(["haekeln", "stricken"]).nullable(),
});
export type NeuesProjekt = z.input<typeof neuSchema>;

/**
 * Projekt eröffnen (Lo-Fi «Projekt eröffnen», Variante B). Aus einem Pattern wird alles kopiert (Anleitung, Material,
 * Original), damit spätere Änderungen am Projekt das Pattern nicht verändern. Von Null an: nur der Name ist Pflicht.
 */
export async function projektAnlegen(eingabe: NeuesProjekt): Promise<Ergebnis<{ id: string }>> {
  const { db } = await sitzung();
  const e = neuSchema.safeParse(eingabe);
  if (!e.success) return fehler(e.error.issues[0]?.message ?? "Angaben unvollständig.");
  const p = e.data.patternId ? await einPattern(db, e.data.patternId) : null;
  if (e.data.patternId && !p) return fehler("Das Pattern gibt es nicht mehr.");
  const name = e.data.name || p?.title;
  if (!name) return fehler("Bitte gib dem Projekt einen Namen.");
  const needles = e.data.needles ?? p?.needles ?? null;
  const zeile = {
    pattern_id: p?.id ?? null,
    name,
    technique: p?.technique ?? e.data.technique,
    object: p?.object ?? null,
    comment: e.data.comment,
    image_path: p && !p.katalog ? p.imagePath : null,
    source_kind: p ? (p.katalog ? "link" : p.sourceKind) : null,
    source_url: p?.sourceUrl ?? null,
    source_name: p?.sourceName ?? null,
    source_file: p && !p.katalog ? p.sourceFile : null,
    source_photos: p && !p.katalog ? p.sourcePhotos : [],
    source_meta: p?.sourceMeta ?? {},
    info: p?.info ?? null,
    yarns: e.data.yarns,
    needles: needles ? { ...needles, chosenMm: e.data.chosenMm } : e.data.chosenMm ? { type: e.data.technique === "stricken" ? "stricknadel" : "haekelnadel", min: e.data.chosenMm, max: e.data.chosenMm, chosenMm: e.data.chosenMm } : null,
    materials: p?.materials ?? [],
    sections: p?.sections ?? [],
    state: {},
  };
  const { data, error } = await db.from("projects").insert(zeile).select("id").single();
  if (error || !data) return fehler("Speichern hat nicht geklappt. Sind die Tabellen in Supabase eingerichtet?");
  neuLaden();
  return { ok: true, daten: { id: data.id } };
}

const standSchema = z.object({
  done: z.boolean().optional(),
  repeatsDone: z.number().int().min(0).max(999).optional(),
  round: z.number().int().min(0).max(9999).optional(),
});

/** Häkchen, Wiederholungen und Rundenzähler eines Abschnitts speichern. Macht das Projekt zum «zuletzt bearbeiteten». */
export async function standSetzen(projektId: string, abschnittId: string, stand: AbschnittStand): Promise<Ergebnis> {
  const { db } = await sitzung();
  const s = standSchema.safeParse(stand);
  if (!uuid.safeParse(projektId).success || !s.success || !/^[\w-]{1,40}$/.test(abschnittId)) return fehler("Ungültige Angabe.");
  const p = await einProjekt(db, projektId);
  if (!p || !p.sections.some((a) => a.id === abschnittId)) return fehler("Abschnitt nicht gefunden.");
  const { error } = await db.from("projects").update({ state: { ...p.state, [abschnittId]: s.data }, updated_at: jetzt() }).eq("id", projektId);
  if (error) return fehler("Speichern hat nicht geklappt.");
  revalidatePath("/");
  revalidatePath("/projekte");
  return { ok: true };
}

/** Garn eines Projekts einem eigenen Garn zuweisen («Garn tauschen» / «Garn wählen»). */
export async function garnZuweisen(projektId: string, garnId: string, stashYarnId: string | null): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(projektId).success || (stashYarnId && !uuid.safeParse(stashYarnId).success)) return fehler("Ungültige Auswahl.");
  const p = await einProjekt(db, projektId);
  if (!p) return fehler("Projekt nicht gefunden.");
  const yarns: ProjektGarn[] = p.yarns.map((g) => (g.id === garnId ? { ...g, stashYarnId } : g));
  const { error } = await db.from("projects").update({ yarns, updated_at: jetzt() }).eq("id", projektId);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

/** Projekt bearbeiten: alles wie beim Pattern (Name, Bild, Garn, Nadeln, Material, Anleitung) plus Kommentar. */
export async function projektSpeichern(id: string, eingabe: PatternEingabe & { comment: string | null; chosenMm: number | null; stash: Record<string, string | null> }): Promise<Ergebnis> {
  const { db, person } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekanntes Projekt.");
  const p = patternSchema(person.id).safeParse({ ...eingabe, sourceKind: eingabe.sourceKind === "katalog" ? "link" : eingabe.sourceKind });
  if (!p.success) return fehler(p.error.issues[0]?.message ?? "Angaben unvollständig.");
  const alt = await einProjekt(db, id);
  if (!alt) return fehler("Projekt nicht gefunden.");
  const v = p.data;
  const ids = new Set(v.sections.map((a) => a.id));
  const { error } = await db
    .from("projects")
    .update({
      name: v.title,
      technique: v.technique,
      object: v.object,
      comment: z.string().trim().max(2000).nullable().parse(eingabe.comment || null),
      image_path: v.imagePath,
      info: v.info,
      yarns: v.yarns.map((g) => ({ ...g, stashYarnId: uuid.safeParse(eingabe.stash[g.id]).success ? eingabe.stash[g.id] : null })),
      needles: v.needles ? { ...v.needles, chosenMm: eingabe.chosenMm } : null,
      materials: materialSchema.parse(v.materials),
      sections: abschnittSchema.parse(v.sections),
      // Stand gelöschter Abschnitte fällt weg.
      state: Object.fromEntries(Object.entries(alt.state).filter(([k]) => ids.has(k))),
      updated_at: jetzt(),
    })
    .eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

const abzugSchema = z.array(z.object({ stashYarnId: uuid, knaeuel: z.number().min(0).max(1000) })).max(12);

/**
 * Projekt abschliessen. Optional die verbrauchte Garnmenge vom Material abziehen (Vorschlag kommt aus dem Pattern).
 * Die abgezogenen Gramm zählen in der Profil-Statistik als «verarbeitet».
 */
export async function projektAbschliessen(id: string, abzuege: { stashYarnId: string; knaeuel: number }[]): Promise<Ergebnis> {
  const { db } = await sitzung();
  const a = abzugSchema.safeParse(abzuege);
  if (!uuid.safeParse(id).success || !a.success) return fehler("Ungültige Angabe.");
  let gramm = 0;
  for (const { stashYarnId, knaeuel } of a.data) {
    if (!knaeuel) continue;
    const { data: y } = await db.from("stash_yarns").select("skeins, grams").eq("id", stashYarnId).maybeSingle();
    if (!y) continue;
    const weg = Math.min(Number(y.skeins), knaeuel);
    const { error } = await db.from("stash_yarns").update({ skeins: Number(y.skeins) - weg, updated_at: jetzt() }).eq("id", stashYarnId);
    if (error) return fehler("Garn abziehen hat nicht geklappt.");
    gramm += weg * Number(y.grams ?? 0);
  }
  const { error } = await db.from("projects").update({ status: "fertig", finished_at: jetzt(), used_grams: gramm, updated_at: jetzt() }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function projektWiederOeffnen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekanntes Projekt.");
  const { error } = await db.from("projects").update({ status: "laufend", finished_at: null, updated_at: jetzt() }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function projektLoeschen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekanntes Projekt.");
  const { error } = await db.from("projects").delete().eq("id", id);
  if (error) return fehler("Löschen hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

// ── Notizen ────────────────────────────────────────────────────────────────────────────────────────

export async function notizAnlegen(projektId: string, abschnittId: string | null, text: string, fotoPfad: string | null): Promise<Ergebnis<{ id: string }>> {
  const { db, person } = await sitzung();
  const t = z.string().trim().max(4000).safeParse(text);
  if (!uuid.safeParse(projektId).success || !t.success) return fehler("Ungültige Notiz.");
  if (!t.data && !fotoPfad) return fehler("Schreib etwas oder hänge ein Foto an.");
  if (fotoPfad && (!fotoPfad.startsWith(`${person.id}/`) || fotoPfad.includes(".."))) return fehler("Ungültiges Foto.");
  if (abschnittId && !/^[\w-]{1,40}$/.test(abschnittId)) return fehler("Ungültiger Abschnitt.");
  const { data, error } = await db.from("project_notes").insert({ project_id: projektId, section_id: abschnittId, text: t.data, photo_path: fotoPfad }).select("id").single();
  if (error || !data) return fehler("Speichern hat nicht geklappt.");
  await db.from("projects").update({ updated_at: jetzt() }).eq("id", projektId);
  neuLaden();
  return { ok: true, daten: { id: data.id } };
}

export async function notizLoeschen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekannte Notiz.");
  const { error } = await db.from("project_notes").delete().eq("id", id);
  if (error) return fehler("Löschen hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}
