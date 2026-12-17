"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BUCKET, patternZeile, sitzung } from "@/lib/daten";
import type { PatternEingabe } from "@/lib/typen";
import { patternSchema } from "@/lib/pattern-schema";
import type { Ergebnis } from "./material";

const fehler = (text: string): Ergebnis<never> => ({ ok: false, fehler: text });
const neuLaden = () => revalidatePath("/", "layout");
const uuid = z.string().uuid();
const text = (max: number) => z.string().trim().max(max);

/** Pattern erfassen (id null) oder bearbeiten. Beispiel-Patterns kann niemand ändern (RLS). */
export async function patternSpeichern(id: string | null, eingabe: PatternEingabe): Promise<Ergebnis<{ id: string }>> {
  const { db, person } = await sitzung();
  const p = patternSchema(person.id).safeParse(eingabe);
  if (!p.success) return fehler(p.error.issues[0]?.message ?? "Angaben unvollständig.");
  const zeile = { ...patternZeile({ ...p.data, sourcePhotos: p.data.sourcePhotos }), updated_at: new Date().toISOString() };
  if (id) {
    if (!uuid.safeParse(id).success) return fehler("Unbekanntes Pattern.");
    const { data, error } = await db.from("patterns").update(zeile).eq("id", id).select("id");
    if (error || !data?.length) return fehler("Speichern hat nicht geklappt.");
    neuLaden();
    return { ok: true, daten: { id } };
  }
  const { data, error } = await db.from("patterns").insert(zeile).select("id").single();
  if (error || !data) return fehler("Speichern hat nicht geklappt. Sind die Tabellen in Supabase eingerichtet?");
  neuLaden();
  return { ok: true, daten: { id: data.id } };
}

export async function patternLoeschen(id: string): Promise<Ergebnis> {
  const { db, person } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekanntes Pattern.");
  const { data, error } = await db.from("patterns").delete().eq("id", id).select("image_path, source_file, source_photos");
  if (error || !data?.length) return fehler("Löschen hat nicht geklappt.");
  await dateienAufraeumen(db, person.id, data[0]);
  neuLaden();
  return { ok: true };
}

/**
 * Original-PDF, Fotos und Bild eines gelöschten Patterns aus dem Speicher nehmen, aber nur eigene Dateien, die kein
 * Projekt mehr braucht (Projekte aus dem Pattern behalten ihre Anleitung samt Original). Klappt es nicht, bleibt die
 * Datei liegen: Das Löschen des Patterns gilt trotzdem.
 */
async function dateienAufraeumen(
  db: Awaited<ReturnType<typeof sitzung>>["db"],
  personId: string,
  z: { image_path: string | null; source_file: string | null; source_photos: string[] | null },
) {
  const pfade = [z.image_path, z.source_file, ...(z.source_photos ?? [])].filter((p): p is string => !!p && p.startsWith(`${personId}/`));
  if (!pfade.length) return;
  const { data: projekte } = await db.from("projects").select("image_path, source_file, source_photos");
  if (!projekte) return;
  const gebraucht = new Set(projekte.flatMap((p) => [p.image_path, p.source_file, ...(p.source_photos ?? [])]));
  const weg = pfade.filter((p) => !gebraucht.has(p));
  if (weg.length) await db.storage.from(BUCKET).remove(weg);
}

/** Herz: Pattern merken oder nicht mehr merken. */
export async function likeSetzen(patternId: string, an: boolean): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(patternId).success) return fehler("Unbekanntes Pattern.");
  const { error } = an
    ? await db.from("pattern_likes").upsert({ pattern_id: patternId }, { onConflict: "user_id,pattern_id", ignoreDuplicates: true })
    : await db.from("pattern_likes").delete().eq("pattern_id", patternId);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

// ── Ordner ─────────────────────────────────────────────────────────────────────────────────────────

export async function ordnerAnlegen(name: string): Promise<Ergebnis<{ id: string }>> {
  const { db } = await sitzung();
  const n = text(80).min(1, "Bitte gib einen Namen ein.").safeParse(name);
  if (!n.success) return fehler(n.error.issues[0].message);
  const { data, error } = await db.from("folders").insert({ name: n.data }).select("id").single();
  if (error || !data) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true, daten: { id: data.id } };
}

export async function ordnerUmbenennen(id: string, name: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  const n = text(80).min(1).safeParse(name);
  if (!uuid.safeParse(id).success || !n.success) return fehler("Bitte gib einen Namen ein.");
  const { error } = await db.from("folders").update({ name: n.data }).eq("id", id);
  if (error) return fehler("Speichern hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

export async function ordnerLoeschen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(id).success) return fehler("Unbekannter Ordner.");
  const { error } = await db.from("folders").delete().eq("id", id);
  if (error) return fehler("Löschen hat nicht geklappt.");
  neuLaden();
  return { ok: true };
}

/** «In Ordner speichern»: das Pattern liegt danach genau in den gewählten Ordnern (plus optional einem neuen). */
export async function ordnerFuerPattern(patternId: string, ordnerIds: string[], neuerOrdner?: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(patternId).success || ordnerIds.some((o) => !uuid.safeParse(o).success)) return fehler("Ungültige Auswahl.");
  const ids = [...ordnerIds];
  if (neuerOrdner?.trim()) {
    const r = await ordnerAnlegen(neuerOrdner);
    if (!r.ok) return r;
    ids.push(r.daten!.id);
  }
  const { error: e1 } = await db.from("folder_patterns").delete().eq("pattern_id", patternId);
  if (e1) return fehler("Speichern hat nicht geklappt.");
  if (ids.length) {
    const { error } = await db.from("folder_patterns").insert(ids.map((f) => ({ folder_id: f, pattern_id: patternId })));
    if (error) return fehler("Speichern hat nicht geklappt.");
  }
  neuLaden();
  return { ok: true };
}

/** «Patterns hinzufügen» in der Ordner-Ansicht: der Ordner enthält danach genau diese Patterns. */
export async function patternsInOrdner(ordnerId: string, patternIds: string[]): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!uuid.safeParse(ordnerId).success || patternIds.some((p) => !uuid.safeParse(p).success)) return fehler("Ungültige Auswahl.");
  const { error: e1 } = await db.from("folder_patterns").delete().eq("folder_id", ordnerId);
  if (e1) return fehler("Speichern hat nicht geklappt.");
  if (patternIds.length) {
    const { error } = await db.from("folder_patterns").insert(patternIds.map((p) => ({ folder_id: ordnerId, pattern_id: p })));
    if (error) return fehler("Speichern hat nicht geklappt.");
  }
  neuLaden();
  return { ok: true };
}
