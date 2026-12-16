import "server-only";
import { zugangBeschraenkt } from "./zugang";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { aktuellePerson, authClient } from "./supabase-auth";
import type {
  Abschnitt,
  Mass,
  Notiz,
  Ordner,
  Pattern,
  PatternGarn,
  Projekt,
  ProjektGarn,
  Sammlung,
  StashYarn,
  Werkzeug,
  ZubehoerKategorie,
} from "./typen";

/**
 * Daten der angemeldeten Person aus Supabase. Alle Abfragen laufen mit ihrer Sitzung (Publishable Key + Cookie),
 * Row Level Security lässt nur ihre eigenen Zeilen durch (supabase/migrations/0002_lofi_mvp.sql).
 */

export type Db = Awaited<ReturnType<typeof authClient>>;

/** Angemeldete Person und Datenbank. Ohne Anmeldung geht es zum Login. */
export async function sitzung(): Promise<{ person: User; db: Db }> {
  const person = await aktuellePerson();
  if (!person) redirect("/login");
  return { person, db: await authClient() };
}

export function vorname(person: User): string {
  return String(person.user_metadata?.name ?? person.user_metadata?.full_name ?? "").trim();
}

/** Fehler aus Supabase als Ausnahme, mit Hinweis, wenn die Migration fehlt. */
function pruefe<T>(res: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (res.error.code === "42P01" || res.error.code === "PGRST205")
      throw new Error("Tabellen fehlen: supabase/migrations/0002_lofi_mvp.sql im Supabase-Dashboard ausführen.");
    throw new Error(res.error.message);
  }
  return res.data as T;
}

const num = (v: unknown) => (v == null ? null : Number(v));

// ── Eigenes Garn ────────────────────────────────────────────────────────────────────────────────────

type YarnRow = {
  id: string; barcode: string | null; brand: string; name: string; color_name: string | null; color_code: string | null;
  color_hex: string | null; weight_class: number | null; grams: number | null; meters: number | null;
  fiber: StashYarn["fiber"]; needle_min: number | null; needle_max: number | null; skeins: number; dye_lot: string | null;
  photo_path: string | null; favorite: boolean; created_at: string; updated_at: string;
};

export const yarnAusZeile = (r: YarnRow): StashYarn => ({
  id: r.id,
  barcode: r.barcode,
  brand: r.brand,
  name: r.name,
  colorName: r.color_name,
  colorCode: r.color_code,
  colorHex: r.color_hex,
  weightClass: r.weight_class,
  grams: num(r.grams),
  meters: num(r.meters),
  fiber: r.fiber ?? [],
  needleMm: r.needle_min == null ? null : { min: Number(r.needle_min), max: Number(r.needle_max ?? r.needle_min) },
  skeins: Number(r.skeins),
  dyeLot: r.dye_lot,
  photoPath: r.photo_path,
  favorite: r.favorite,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const yarnZeile = (y: Omit<StashYarn, "id" | "photoPath" | "favorite" | "createdAt" | "updatedAt">) => ({
  barcode: y.barcode,
  brand: y.brand,
  name: y.name,
  color_name: y.colorName,
  color_code: y.colorCode,
  color_hex: y.colorHex,
  weight_class: y.weightClass,
  grams: y.grams,
  meters: y.meters,
  fiber: y.fiber,
  needle_min: y.needleMm?.min ?? null,
  needle_max: y.needleMm?.max ?? null,
  skeins: y.skeins,
  dye_lot: y.dyeLot,
});

export async function meineGarne(db: Db): Promise<StashYarn[]> {
  const rows = pruefe(await db.from("stash_yarns").select("*").order("created_at"));
  return (rows as YarnRow[]).map(yarnAusZeile);
}

export async function meinGarn(db: Db, id: string): Promise<StashYarn | null> {
  const row = pruefe(await db.from("stash_yarns").select("*").eq("id", id).maybeSingle());
  return row ? yarnAusZeile(row as YarnRow) : null;
}

export async function meineSammlungen(db: Db): Promise<Sammlung[]> {
  const [s, z] = await Promise.all([
    db.from("collections").select("id, name").order("created_at"),
    db.from("collection_yarns").select("collection_id, stash_yarn_id"),
  ]);
  const zuordnung = pruefe(z) as { collection_id: string; stash_yarn_id: string }[];
  return (pruefe(s) as { id: string; name: string }[]).map((c) => ({
    id: c.id,
    name: c.name,
    yarnIds: zuordnung.filter((x) => x.collection_id === c.id).map((x) => x.stash_yarn_id),
  }));
}

// ── Zubehör ─────────────────────────────────────────────────────────────────────────────────────────

type ToolRow = {
  id: string; category: ZubehoerKategorie; name: string | null; size_mm: number | null; cable_cm: number | null;
  count: number; variants: Werkzeug["variants"]; variant_kind: Werkzeug["variantKind"]; photo_path: string | null;
  modular?: boolean | null;
};
const werkzeugAusZeile = (r: ToolRow): Werkzeug => ({
  id: r.id,
  category: r.category,
  name: r.name,
  sizeMm: num(r.size_mm),
  cableCm: r.cable_cm,
  modular: r.modular ?? false,
  count: r.count,
  variants: r.variants ?? [],
  variantKind: r.variant_kind ?? null,
  photoPath: r.photo_path,
});

export async function meinZubehoer(db: Db): Promise<Werkzeug[]> {
  const rows = pruefe(await db.from("tools").select("*").order("size_mm", { nullsFirst: false }).order("cable_cm").order("created_at"));
  return (rows as ToolRow[]).map(werkzeugAusZeile);
}

export async function einWerkzeug(db: Db, id: string): Promise<Werkzeug | null> {
  const row = pruefe(await db.from("tools").select("*").eq("id", id).maybeSingle());
  return row ? werkzeugAusZeile(row as ToolRow) : null;
}

// ── Patterns ────────────────────────────────────────────────────────────────────────────────────────

type PatternRow = {
  id: string; user_id: string | null; title: string; technique: Pattern["technique"]; object: string | null;
  description: string | null; image_path: string | null; source_kind: Pattern["sourceKind"]; source_url: string | null;
  source_name: string | null; source_file: string | null; source_photos: string[]; source_meta: Pattern["sourceMeta"];
  info: string | null; yarns: PatternGarn[]; needles: Pattern["needles"]; materials: Pattern["materials"];
  sections: Abschnitt[]; created_at: string;
};
export const patternAusZeile = (r: PatternRow): Pattern => ({
  id: r.id,
  katalog: r.user_id == null,
  title: r.title,
  technique: r.technique,
  object: r.object,
  description: r.description,
  imagePath: r.image_path,
  sourceKind: r.source_kind,
  sourceUrl: r.source_url,
  sourceName: r.source_name,
  sourceFile: r.source_file,
  sourcePhotos: r.source_photos ?? [],
  sourceMeta: r.source_meta ?? {},
  info: r.info,
  yarns: r.yarns ?? [],
  needles: r.needles,
  materials: r.materials ?? [],
  sections: r.sections ?? [],
  createdAt: r.created_at,
});

export const patternZeile = (p: Omit<Pattern, "id" | "katalog" | "createdAt">) => ({
  title: p.title,
  technique: p.technique,
  object: p.object,
  description: p.description,
  image_path: p.imagePath,
  source_kind: p.sourceKind,
  source_url: p.sourceUrl,
  source_name: p.sourceName,
  source_file: p.sourceFile,
  source_photos: p.sourcePhotos,
  source_meta: p.sourceMeta,
  info: p.info,
  yarns: p.yarns,
  needles: p.needles,
  materials: p.materials,
  sections: p.sections,
});

/** Alle Patterns, die die Person sieht: eigene und Beispiel-Patterns. */
export async function allePatterns(db: Db): Promise<Pattern[]> {
  const rows = pruefe(await db.from("patterns").select("*").order("created_at", { ascending: false }));
  return (rows as PatternRow[]).map(patternAusZeile);
}

export async function einPattern(db: Db, id: string): Promise<Pattern | null> {
  if (!istUuid(id)) return null;
  const row = pruefe(await db.from("patterns").select("*").eq("id", id).maybeSingle());
  return row ? patternAusZeile(row as PatternRow) : null;
}

export async function meineLikes(db: Db): Promise<Set<string>> {
  const rows = pruefe(await db.from("pattern_likes").select("pattern_id")) as { pattern_id: string }[];
  return new Set(rows.map((r) => r.pattern_id));
}

export async function meineOrdner(db: Db): Promise<Ordner[]> {
  const [o, z] = await Promise.all([
    db.from("folders").select("id, name").order("created_at"),
    db.from("folder_patterns").select("folder_id, pattern_id").order("created_at"),
  ]);
  const zuordnung = pruefe(z) as { folder_id: string; pattern_id: string }[];
  return (pruefe(o) as { id: string; name: string }[]).map((f) => ({
    id: f.id,
    name: f.name,
    patternIds: zuordnung.filter((x) => x.folder_id === f.id).map((x) => x.pattern_id),
  }));
}

// ── Projekte ────────────────────────────────────────────────────────────────────────────────────────

type ProjektRow = {
  id: string; pattern_id: string | null; name: string; status: Projekt["status"]; technique: Projekt["technique"];
  object: string | null; comment: string | null; image_path: string | null; source_kind: Projekt["sourceKind"];
  source_url: string | null; source_name: string | null; source_file: string | null; source_photos: string[];
  source_meta: Projekt["sourceMeta"]; info: string | null; yarns: ProjektGarn[]; needles: Projekt["needles"]; materials: Projekt["materials"]; sections: Abschnitt[];
  state: Projekt["state"]; used_grams: number; finished_at: string | null; created_at: string; updated_at: string;
};
export const projektAusZeile = (r: ProjektRow): Projekt => ({
  id: r.id,
  patternId: r.pattern_id,
  name: r.name,
  status: r.status,
  technique: r.technique,
  object: r.object,
  comment: r.comment,
  imagePath: r.image_path,
  sourceKind: r.source_kind,
  sourceUrl: r.source_url,
  sourceName: r.source_name,
  sourceFile: r.source_file,
  sourcePhotos: r.source_photos ?? [],
  sourceMeta: r.source_meta ?? {},
  info: r.info,
  yarns: r.yarns ?? [],
  needles: r.needles,
  materials: r.materials ?? [],
  sections: r.sections ?? [],
  state: r.state ?? {},
  usedGrams: Number(r.used_grams ?? 0),
  finishedAt: r.finished_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export async function meineProjekte(db: Db): Promise<Projekt[]> {
  const rows = pruefe(await db.from("projects").select("*").order("updated_at", { ascending: false }));
  return (rows as ProjektRow[]).map(projektAusZeile);
}

export async function einProjekt(db: Db, id: string): Promise<Projekt | null> {
  if (!istUuid(id)) return null;
  const row = pruefe(await db.from("projects").select("*").eq("id", id).maybeSingle());
  return row ? projektAusZeile(row as ProjektRow) : null;
}

export async function notizenZu(db: Db, projektId: string): Promise<Notiz[]> {
  const rows = pruefe(await db.from("project_notes").select("*").eq("project_id", projektId).order("created_at")) as {
    id: string; project_id: string; section_id: string | null; text: string; photo_path: string | null; created_at: string;
  }[];
  return rows.map((r) => ({ id: r.id, projectId: r.project_id, sectionId: r.section_id, text: r.text, photoPath: r.photo_path, createdAt: r.created_at }));
}

// ── Profil ──────────────────────────────────────────────────────────────────────────────────────────

export async function meineMasse(db: Db): Promise<Mass[]> {
  const rows = pruefe(await db.from("measurements").select("id, name, value_cm, sort").order("sort").order("created_at")) as {
    id: string; name: string; value_cm: number | null; sort: number;
  }[];
  return rows.map((r) => ({ id: r.id, name: r.name, valueCm: num(r.value_cm), sort: r.sort }));
}

// ── Fotos und Dateien (privater Bucket «yarnit», Ordner pro Person) ─────────────────────────────────

export const BUCKET = "yarnit";

/**
 * Bilder der Hobbii-Steckbriefe in «Entdecken» liegen nicht bei uns, sondern werden direkt von Hobbiis CDN angezeigt
 * (keine Kopie, siehe docs/patterns.md). Nur diese eine Adresse ist erlaubt.
 */
const EXTERNE_BILDER = "https://cdn.shopify.com/s/files/1/0626/1935/3249/files/";

export function istExternesBild(pfad: string | null | undefined): pfad is string {
  return Boolean(pfad?.startsWith(EXTERNE_BILDER));
}

/** Kurzlebige Links zum Anzeigen. Unbekannte oder fremde Pfade fallen weg; erlaubte externe Bilder bleiben wie sie sind. */
export async function bildLinks(db: Db, pfade: (string | null | undefined)[]): Promise<Record<string, string>> {
  const links: Record<string, string> = {};
  // Nur zeigen, solange Yarnit auf das Team beschränkt ist (ERLAUBTE_EMAILS), sonst wäre es öffentlich.
  if (zugangBeschraenkt()) for (const p of pfade) if (istExternesBild(p)) links[p] = p;
  const liste = [...new Set(pfade.filter((p): p is string => Boolean(p) && !istExternesBild(p)))];
  if (liste.length === 0) return links;
  const { data } = await db.storage.from(BUCKET).createSignedUrls(liste, 60 * 60);
  for (const d of data ?? []) if (d.signedUrl && d.path) links[d.path] = d.signedUrl;
  return links;
}

export function istUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
