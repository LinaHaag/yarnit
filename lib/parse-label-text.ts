import { normalizeGtin } from "./gtin";
import type { LabelReading } from "./yarn-schema";

/**
 * Macht aus dem erkannten Text einer Banderole (Tesseract) Formularwerte, mit festen Regeln.
 * Liefert nur, was sicher erkannt wird; alles andere bleibt null. Die Nutzerin prüft danach im Formular.
 */

export type KnownLine = { brand: string; name: string };

/** Häufige Marken, damit die Marke auch ohne Einträge in unserer Liste erkannt wird. */
const COMMON_BRANDS = [
  "Austermann", "BC Garn", "Berroco", "Bernat", "Cascade", "Debbie Bliss", "DROPS", "Filcolana",
  "Gründl", "Hjertegarn", "Hobbii", "Isager", "Järbo", "Katia", "King Cole", "Knit Picks", "Lamana",
  "Lana Grossa", "Lang Yarns", "Lion Brand", "Malabrigo", "Novita", "ONline", "Opal", "Paintbox",
  "Pro Lana", "Red Heart", "Regia", "Rico", "Rosy Green Wool", "Rowan", "Sandnes Garn", "Schachenmayr",
  "Scheepjes", "Stylecraft", "West Yorkshire Spinners", "Woolly Hugs",
];

/** Fasern in verschiedenen Sprachen → einheitlicher deutscher Name. Längere Wörter zuerst prüfen. */
const FIBERS: [RegExp, string][] = [
  [/schurwolle|virgin\s*wool|laine\s*vierge/i, "Schurwolle"],
  [/merino/i, "Merino"],
  [/baumwolle|cotton|coton|cotone|algod[oó]n/i, "Baumwolle"],
  [/polyamid[e]?|nylon/i, "Polyamid"],
  [/polyacryl|acryl(?:ic)?|acrylique|acrilico/i, "Polyacryl"],
  [/polyester/i, "Polyester"],
  [/alpa[ck]a/i, "Alpaka"],
  [/mohair/i, "Mohair"],
  [/kaschmir|cashmere|cachemire/i, "Kaschmir"],
  [/seide|silk|soie|seta/i, "Seide"],
  [/viskose|viscose/i, "Viskose"],
  [/leinen|linen|lin\b|lino/i, "Leinen"],
  [/bambus|bamboo/i, "Bambus"],
  [/yak/i, "Yak"],
  [/wolle|wool|laine|lana|wol\b/i, "Wolle"],
];

/** Stärkeklasse nach Craft Yarn Council aus Bezeichnungen auf der Banderole. Spezifisches zuerst. */
const WEIGHT_WORDS: [RegExp, number][] = [
  [/\bjumbo\b/i, 7],
  [/\bsuper\s*(?:bulky|chunky)\b/i, 6],
  [/\b(?:bulky|chunky|12\s*ply)\b/i, 5],
  [/\b(?:worsted|aran|10\s*ply)\b/i, 4],
  [/\b(?:dk|double\s*knit(?:ting)?|8\s*ply|light\s*worsted)\b/i, 3],
  [/\b(?:sport|5\s*ply)\b/i, 2],
  [/\b(?:fingering|sock(?:en(?:wolle|garn)?)?|4\s*ply|4[\s-]*f[aä]dig)\b/i, 1],
  [/\blace\b/i, 0],
];

const NUM = String.raw`(\d{1,4}(?:[.,]\d{1,2})?)`;
const toNum = (s: string) => Number(s.replace(",", "."));

export function parseLabelText(rawText: string, known: KnownLine[] = []): LabelReading {
  // Zeilenumbrüche behalten (für Marke/Name), sonst Leerraum vereinheitlichen.
  const text = rawText.replace(/[ \t]+/g, " ").replace(/[–—]/g, "-");
  const flat = text.replace(/\s*\n\s*/g, " ");

  return {
    brand: findBrand(flat, known),
    name: findName(flat, known),
    colorName: null,
    colorCode: findAfterKeyword(flat, /(?:farbe|farb-?nr\.?|fb\.?|col(?:ou)?r|shade|coloris|colore|kleur)/i),
    dyeLot: findAfterKeyword(flat, /(?:partie|dye\s*lot|lot|bain|charge|bagno)/i),
    weightClass: findWeightClass(flat),
    grams: findGrams(flat),
    meters: findMeters(flat),
    fiber: findFibers(flat),
    needleMm: findNeedle(flat),
    barcode: findBarcode(text),
  };
}

function findBrand(text: string, known: KnownLine[]): string | null {
  const brands = [...new Set([...known.map((k) => k.brand), ...COMMON_BRANDS])].sort((a, b) => b.length - a.length);
  for (const brand of brands) {
    if (new RegExp(`(?:^|\\W)${escape(brand)}(?:$|\\W)`, "i").test(text)) return brand;
  }
  return null;
}

function findName(text: string, known: KnownLine[]): string | null {
  const lines = [...known].sort((a, b) => b.name.length - a.name.length);
  for (const line of lines) {
    if (new RegExp(`(?:^|\\W)${escape(line.name)}(?:$|\\W)`, "i").test(text)) return line.name;
  }
  return null;
}

function findGrams(text: string): number | null {
  const g = text.match(new RegExp(String.raw`${NUM}\s*(?:g|gr|gramm|grams?|grammes?)\b`, "i"));
  if (g) {
    const v = toNum(g[1]);
    if (v >= 5 && v <= 1000) return Math.round(v);
  }
  const oz = text.match(new RegExp(String.raw`${NUM}\s*oz\b`, "i"));
  if (oz) {
    const v = Math.round(toNum(oz[1]) * 28.35);
    if (v >= 5 && v <= 1000) return v;
  }
  return null;
}

function findMeters(text: string): number | null {
  // "m" darf nicht Teil von "mm" sein.
  const m = text.match(new RegExp(String.raw`${NUM}\s*(?:m|mt|mtr|meter|metres?|meters|mètres?|metri)\b(?!m)`, "i"));
  if (m) {
    const v = toNum(m[1]);
    if (v >= 10 && v <= 3000) return Math.round(v);
  }
  const yd = text.match(new RegExp(String.raw`${NUM}\s*(?:yds?|yards?)\b`, "i"));
  if (yd) {
    const v = Math.round(toNum(yd[1]) * 0.9144);
    if (v >= 10 && v <= 3000) return v;
  }
  return null;
}

function findNeedle(rawText: string): { min: number; max: number } | null {
  // US-Nadelgrössen ("US 8") weglassen, sonst wird "US 8 - 5 mm" als 5–8 mm gelesen.
  const text = rawText.replace(/\bUS\s*\d{1,2}(?:[.,]\d)?\b/gi, " ");
  const valid = (v: number) => v >= 1.5 && v <= 25;
  const range = text.match(new RegExp(String.raw`${NUM}\s*(?:-|bis|to|à|a|/)\s*${NUM}\s*mm`, "i"));
  if (range) {
    const [a, b] = [toNum(range[1]), toNum(range[2])];
    if (valid(a) && valid(b)) return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const single = text.match(new RegExp(String.raw`${NUM}\s*mm`, "i"));
  if (single) {
    const v = toNum(single[1]);
    if (valid(v)) return { min: v, max: v };
  }
  return null;
}

function findFibers(text: string): { material: string; percent: number }[] {
  const found = new Map<string, number>();
  const add = (percent: number, word: string) => {
    if (percent <= 0 || percent > 100) return;
    const hit = FIBERS.find(([re]) => re.test(word));
    if (hit && !found.has(hit[1])) found.set(hit[1], percent);
  };
  // "75% Schurwolle" …
  for (const m of text.matchAll(/(\d{1,3})\s*%\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s-]{1,25})/g)) add(Number(m[1]), m[2]);
  // … oder "Schurwolle 75%" (nur wenn die erste Schreibweise nichts fand, sonst doppelt gelesen)
  if (found.size === 0) {
    for (const m of text.matchAll(/([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ-]{1,25})\s*(\d{1,3})\s*%/g)) add(Number(m[2]), m[1]);
  }

  const fibers = [...found].map(([material, percent]) => ({ material, percent }));
  const sum = fibers.reduce((s, f) => s + f.percent, 0);
  // Mehr als 100 %: mehrsprachige Banderole doppelt gelesen o. Ä. – lieber nichts als Falsches.
  return sum <= 100 ? fibers : [];
}

function findWeightClass(text: string): number | null {
  for (const [re, cls] of WEIGHT_WORDS) if (re.test(text)) return cls;
  return null;
}

function findBarcode(text: string): string | null {
  // Ziffern unter dem Strichcode stehen oft in Gruppen: "4 012184 210997".
  // Nebenstehende Zahlen (Partie, Farbe) können mit hineinrutschen: alle zusammenhängenden Gruppen probieren.
  for (const m of text.matchAll(/\d[\d ]{6,40}\d/g)) {
    const groups = m[0].split(" ");
    for (let start = 0; start < groups.length; start++) {
      for (let end = groups.length; end > start; end--) {
        const digits = groups.slice(start, end).join("");
        if (![8, 12, 13].includes(digits.length)) continue;
        const code = normalizeGtin(digits);
        if (code) return code;
      }
    }
  }
  return null;
}

function findAfterKeyword(text: string, keyword: RegExp): string | null {
  const m = text.match(new RegExp(String.raw`(?:^|\W)${keyword.source}\s*(?:nr\.?|no\.?|n°|#)?\s*[:.]?\s*([A-Z0-9][A-Z0-9-]{0,11})\b`, "i"));
  return m && /\d/.test(m[1]) ? m[1] : null;
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
