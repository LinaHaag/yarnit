"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sitzung } from "@/lib/daten";
import type { Ergebnis } from "./material";

const fehler = (text: string): Ergebnis<never> => ({ ok: false, fehler: text });
const name = z.string().trim().min(1, "Bitte gib einen Namen ein.").max(40);
const wert = z.number().positive().max(500).nullable();

/** Mass speichern: bestehendes (id) ändern oder neues anlegen (Standard-Masse werden beim ersten Wert angelegt). */
export async function massSpeichern(id: string | null, eingabe: { name: string; valueCm: number | null; sort: number }): Promise<Ergebnis<{ id: string }>> {
  const { db } = await sitzung();
  const n = name.safeParse(eingabe.name);
  const v = wert.safeParse(eingabe.valueCm);
  if (!n.success) return fehler(n.error.issues[0].message);
  if (!v.success) return fehler("Bitte gib einen Wert zwischen 0 und 500 cm ein.");
  if (id) {
    if (!z.string().uuid().safeParse(id).success) return fehler("Unbekanntes Mass.");
    const { error } = await db.from("measurements").update({ name: n.data, value_cm: v.data }).eq("id", id);
    if (error) return fehler("Speichern hat nicht geklappt.");
    revalidatePath("/profil", "layout");
    return { ok: true, daten: { id } };
  }
  const { data, error } = await db.from("measurements").insert({ name: n.data, value_cm: v.data, sort: Math.max(0, Math.min(999, Math.round(eingabe.sort))) }).select("id").single();
  if (error || !data) return fehler("Speichern hat nicht geklappt. Sind die Tabellen in Supabase eingerichtet?");
  revalidatePath("/profil", "layout");
  return { ok: true, daten: { id: data.id } };
}

export async function massLoeschen(id: string): Promise<Ergebnis> {
  const { db } = await sitzung();
  if (!z.string().uuid().safeParse(id).success) return fehler("Unbekanntes Mass.");
  const { error } = await db.from("measurements").delete().eq("id", id);
  if (error) return fehler("Löschen hat nicht geklappt.");
  revalidatePath("/profil", "layout");
  return { ok: true };
}
