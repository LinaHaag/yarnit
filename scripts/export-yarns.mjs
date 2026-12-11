// Exportiert die Wolldatenbank als JSON-Dateien für das öffentliche GitHub-Repository.
//
//   npm run export-yarns                 → schreibt nach ./export
//   npm run export-yarns -- ../yarn-data → schreibt in einen Checkout des öffentlichen Repos
//
// Pro Garn eine Datei yarns/<strichcode>.json (stabile Reihenfolge der Felder, gut lesbare Git-Diffs)
// plus index.json mit allen Garnen. Dateien von Garnen, die es nicht mehr gibt, werden entfernt.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const dataFile = process.env.YARN_DATA_FILE ?? path.join(".data", "yarns.json");
const outDir = process.argv[2] ?? "export";
const yarnDir = path.join(outDir, "yarns");

const FIELDS = [
  "barcode", "brand", "name", "colorName", "colorCode", "weightClass",
  "grams", "meters", "fiber", "needleMm", "source", "createdAt", "updatedAt",
];

let db = {};
try {
  db = JSON.parse(await readFile(dataFile, "utf8"));
} catch (err) {
  if (err.code !== "ENOENT") throw err;
  console.warn(`Keine Daten unter ${dataFile}, exportiere leere Liste.`);
}

const yarns = Object.values(db)
  .map((y) => Object.fromEntries(FIELDS.map((k) => [k, y[k] ?? null])))
  .sort((a, b) => a.barcode.localeCompare(b.barcode));

await mkdir(yarnDir, { recursive: true });
const keep = new Set(yarns.map((y) => `${y.barcode}.json`));
for (const file of await readdir(yarnDir)) {
  if (file.endsWith(".json") && !keep.has(file)) await rm(path.join(yarnDir, file));
}
for (const y of yarns) {
  await writeFile(path.join(yarnDir, `${y.barcode}.json`), JSON.stringify(y, null, 2) + "\n");
}
await writeFile(
  path.join(outDir, "index.json"),
  JSON.stringify({ count: yarns.length, yarns }, null, 2) + "\n",
);

console.log(`${yarns.length} Garne nach ${outDir} exportiert.`);
