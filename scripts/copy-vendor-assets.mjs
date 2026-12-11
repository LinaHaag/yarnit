// Kopiert Dateien, die der Browser zur Laufzeit nachlädt, aus node_modules nach public/,
// damit sie von unserem Server kommen statt von einem CDN (Datenschutz, offline).
// Läuft bei npm install und vor npm run dev / npm run build.
import { copyFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";

async function copy(src, dest) {
  await mkdir(path.dirname(dest), { recursive: true });
  await copyFile(src, dest);
}

// Strichcode-Leser (barcode-detector → zxing-wasm)
await copy("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", "public/zxing/zxing_reader.wasm");

// Texterkennung (tesseract.js): Worker, Kern (alle Varianten, der Browser wählt passend) und Sprachdaten
await copy("node_modules/tesseract.js/dist/worker.min.js", "public/tesseract/worker.min.js");
for (const file of await readdir("node_modules/tesseract.js-core")) {
  if (file.endsWith(".wasm.js")) {
    await copy(`node_modules/tesseract.js-core/${file}`, `public/tesseract/core/${file}`);
  }
}
for (const lang of ["deu", "eng"]) {
  await copy(
    `node_modules/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`,
    `public/tesseract/lang/${lang}.traineddata.gz`,
  );
}
