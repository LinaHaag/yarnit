import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { yarn, type Yarn } from "./yarn-schema";

/**
 * Wolldatenbank in Supabase (Tabellen: supabase/migrations/0001_yarns.sql).
 * Nur auf dem Server: der Secret Key umgeht RLS und darf nie in den Browser.
 */

const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

export function istKonfiguriert(): boolean {
  return Boolean(URL && KEY);
}

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  client ??= createClient(URL!, KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** Eine Zeile der Tabelle yarns (Spaltennamen in snake_case). */
type Row = {
  barcode: string;
  brand: string;
  name: string;
  color_name: string | null;
  color_code: string | null;
  weight_class: number | null;
  grams: number | null;
  meters: number | null;
  fiber: { material: string; percent: number }[];
  needle_min: number | null;
  needle_max: number | null;
  color_hex: string | null;
  source: Yarn["source"];
  source_url: string | null;
  created_at: string;
  updated_at: string;
};

const num = (v: unknown) => (v == null ? null : Number(v));

function toYarn(r: Row): Yarn | null {
  const parsed = yarn.safeParse({
    barcode: r.barcode,
    brand: r.brand,
    name: r.name,
    colorName: r.color_name,
    colorCode: r.color_code,
    weightClass: r.weight_class,
    grams: num(r.grams),
    meters: num(r.meters),
    fiber: r.fiber ?? [],
    needleMm: r.needle_min == null ? null : { min: Number(r.needle_min), max: Number(r.needle_max ?? r.needle_min) },
    colorHex: r.color_hex,
    source: r.source,
    sourceUrl: r.source_url ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });
  return parsed.success ? parsed.data : null;
}

function toRow(y: Yarn): Row {
  return {
    barcode: y.barcode,
    brand: y.brand,
    name: y.name,
    color_name: y.colorName,
    color_code: y.colorCode,
    weight_class: y.weightClass,
    grams: y.grams,
    meters: y.meters,
    fiber: y.fiber,
    needle_min: y.needleMm?.min ?? null,
    needle_max: y.needleMm?.max ?? null,
    color_hex: y.colorHex ?? null,
    source: y.source,
    source_url: y.sourceUrl ?? null,
    created_at: y.createdAt,
    updated_at: y.updatedAt,
  };
}

export async function getYarn(barcode: string): Promise<Yarn | null> {
  const { data, error } = await db().from("yarns").select("*").eq("barcode", barcode).maybeSingle<Row>();
  if (error) throw error;
  return data ? toYarn(data) : null;
}

/** Alle Garne. Supabase liefert höchstens 1000 Zeilen pro Abfrage, darum seitenweise. */
export async function listYarns(): Promise<Yarn[]> {
  const out: Yarn[] = [];
  const SEITE = 1000;
  for (let von = 0; ; von += SEITE) {
    const { data, error } = await db().from("yarns").select("*").order("barcode").range(von, von + SEITE - 1).returns<Row[]>();
    if (error) throw error;
    for (const r of data) {
      const y = toYarn(r);
      if (y) out.push(y);
    }
    if (data.length < SEITE) return out;
  }
}

export async function addYarn(entry: Yarn): Promise<boolean> {
  const { error } = await db().from("yarns").insert(toRow(entry));
  if (error?.code === "23505") return false; // Strichcode gibt es schon
  if (error) throw error;
  return true;
}

export async function updateYarn(
  barcode: string,
  fields: Omit<Yarn, "barcode" | "createdAt" | "updatedAt" | "source">,
): Promise<Yarn | null> {
  const prev = await getYarn(barcode);
  if (!prev) return null;
  const next: Yarn = { ...prev, ...fields, barcode, updatedAt: new Date().toISOString() };
  const { barcode: _b, created_at: _c, source: _s, ...änderung } = toRow(next); // eslint-disable-line @typescript-eslint/no-unused-vars
  const { error } = await db().from("yarns").update(änderung).eq("barcode", barcode);
  if (error) throw error;
  const verlauf = await db().from("yarn_changes").insert({ barcode, before: prev, after: next });
  if (verlauf.error) throw verlauf.error;
  return next;
}
