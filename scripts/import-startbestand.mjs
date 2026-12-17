// Lädt den Startbestand (data/garne-startbestand.json und data/garne-schweiz.json) in die Supabase-Tabelle yarns.
//
//   node --env-file=.env.local scripts/import-startbestand.mjs     (oder: npm run import-startbestand)
//
// Garne, die es in Supabase schon gibt, bleiben unverändert (auch wenn sie korrigiert wurden).
// Man kann das Skript darum gefahrlos mehrmals laufen lassen, z. B. nachdem der Startbestand erweitert wurde.
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("SUPABASE_URL und SUPABASE_SECRET_KEY fehlen (in .env.local eintragen).");
  process.exit(1);
}

const dateien = ["data/garne-startbestand.json", "data/garne-schweiz.json"];
const rows = [];
for (const datei of dateien) {
  const daten = JSON.parse(await readFile(datei, "utf8"));
  const datum = new Date(daten.abgerufen).toISOString();
  rows.push(...daten.garne.map((g) => ({
  barcode: g.barcode,
  brand: g.brand,
  name: g.name,
  color_name: g.colorName,
  color_code: g.colorCode,
  weight_class: g.weightClass,
  grams: g.grams,
  meters: g.meters,
  fiber: g.fiber,
  needle_min: g.needleMm?.min ?? null,
  needle_max: g.needleMm?.max ?? null,
  color_hex: g.colorHex ?? null,
  source: "startbestand",
  source_url: g.sourceUrl,
  created_at: datum,
  updated_at: datum,
  })));
}

const db = createClient(url, key, { auth: { persistSession: false } });
for (let i = 0; i < rows.length; i += 500) {
  const { error } = await db.from("yarns").upsert(rows.slice(i, i + 500), { onConflict: "barcode", ignoreDuplicates: true });
  if (error) {
    console.error("Fehler beim Import:", error.message);
    process.exit(1);
  }
}
const { count, error } = await db.from("yarns").select("*", { count: "exact", head: true });
if (error) throw error;
console.log(`${rows.length} Garne aus ${dateien.join(" und ")} geprüft. In Supabase sind jetzt ${count} Garne.`);
