// Lädt die Steckbriefe aus data/katalog-patterns.json als Patterns für «Entdecken» (user_id = null) in Supabase.
//
//   node --env-file=.env.local scripts/import-katalog.mjs     (oder: npm run import-katalog)
//
// Feste IDs: Mehrmals laufen lassen ist gefahrlos, Einträge werden aktualisiert statt verdoppelt.
// Nur Steckbriefe mit Link zum Original, ohne Anleitung und PDF. Bilder nur als Link auf Hobbii (siehe «hinweis» in der Datei).
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("SUPABASE_URL und SUPABASE_SECRET_KEY fehlen (in .env.local eintragen).");
  process.exit(1);
}

const daten = JSON.parse(await readFile("data/katalog-patterns.json", "utf8"));
const rows = daten.patterns.map((p) => ({
  id: p.id,
  user_id: null,
  title: p.title,
  technique: p.technique,
  object: p.object,
  description: p.description,
  // Nur eine Adresse auf Hobbiis CDN (Anzeige, keine Kopie), siehe lib/daten.ts «istExternesBild».
  image_path: p.bildUrl ?? null,
  source_kind: "katalog",
  source_url: p.sourceUrl,
  source_name: p.sourceName,
  source_file: null,
  source_photos: [],
  source_meta: {},
  info: p.info,
  yarns: p.yarns,
  needles: p.needles,
  materials: p.materials,
  sections: [],
  updated_at: new Date().toISOString(),
}));

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { error } = await sb.from("patterns").upsert(rows, { onConflict: "id" });
if (error) {
  console.error("Fehler:", error.message);
  process.exit(1);
}
console.log(`${rows.length} Steckbriefe in «Entdecken» geladen.`);
