import { isIP } from "node:net";
import { garndickeAusLauflaenge, garndickeAusNadel, parseNadel } from "./garndicke";
import type { Abschnitt, NadelTyp, PatternEingabe, PatternGarn, Technik, WeiteresMaterial } from "./typen";

/**
 * Pattern erfassen ohne KI: aus Text (PDF, YouTube-Beschreibung, Webseite) einen Entwurf machen.
 * Erkannt werden Überschriften (GROSSBUCHSTABEN oder «Titel:») und daraus Abschnitte mit Wiederholungen («x 2») und
 * Runden («Rd 5-13»), dazu Material (Garne mit Knäueln, weiteres Material), Garnangaben («50 g = 80 m»),
 * Abkürzungen und Hinweise, Kurzbeschreibung, Technik, Objekt und Nadeln. Was nicht erkannt wird, ergänzt man im
 * Schritt «Ergebnis». Reine Funktionen (ohne Netz), getestet in lib/pattern-text.test.ts.
 */

export type Entwurf = Partial<PatternEingabe> & { nichtLesbar?: string };

const MAX_TEXT = 20000;

/** Was ein Block mit dieser Überschrift ist. */
type BlockArt = "titel" | "material" | "garn" | "verbrauch" | "groesse" | "beschreibung" | "hinweise" | "weg" | "anleitung";
type Block = { titel: string | null; mal: number | null; art: BlockArt; zeilen: string[] };

/** Fusszeilen und Druckvermerke, die auf jeder Seite stehen. */
const FUSSZEILE = /©|powered by|^seite \d+(?: von \d+)?$|^page \d+(?: of \d+)?$|\|\s*\d+\s*$/i;
/** Kennungen, die manche Shops unsichtbar ans Ende einer Textzeile kleben (z. B. Hobbii). Nur diese abschneiden. */
const KENNUNG = /(?:hobbii-)?pattern-sku:\S*/gi;

/** Runden-/Reihenangabe am Zeilenanfang: «Rd 1:», «Runde 5-13», «R 3», «Row 12». */
const RUNDE = /^(?:rd|rde|rnd|runden?|r|reihen?|rows?|rounds?)\.?\s*(\d+)(?:\s*(?:-|–|bis)\s*(\d+))?(?!\d)/i;

const klein = (t: string) => t.toLowerCase().replace(/ß/g, "ss");

/** Ist die Zeile eine Überschrift? «KOPF», «AUGEN x 2», «INFOS UND TIPPS», «Kopf:». */
export function istUeberschrift(zeile: string): boolean {
  const t = zeile.trim();
  if (t.length < 3 || t.length > 50 || /^\d/.test(t) || RUNDE.test(t) || /[=#@]|https?:/.test(t)) return false;
  const ohneMal = t.replace(/\s*[x×]\s*\d+\s*$/i, "");
  const buchstaben = ohneMal.replace(/[^\p{L}]/gu, "");
  if (buchstaben.length < 3) return false;
  if (buchstaben === buchstaben.toUpperCase()) return true;
  return /^\p{Lu}[\p{L} \-/&]{1,38}:$/u.test(t);
}

function blockArt(titel: string): BlockArt {
  const t = klein(titel);
  if (/^(?:häkel|strick)anleitung$|^(?:crochet|knitting) pattern$/.test(t)) return "titel";
  if (/^(?:material(?:ien)?|benötigtes material|du brauchst|was du brauchst|materials?|you will need|supplies)$/.test(t)) return "material";
  if (/^(?:garne?|wolle|yarns?|garnangaben)$/.test(t)) return "garn";
  if (/^(?:verbrauch|garnverbrauch|benötigte menge|garnmenge|yarn requirements?|yardage)$/.test(t)) return "verbrauch";
  if (/^(?:grössen?|grosse|groesse|masse|fertige masse|breite|länge|laenge|höhe|umfang|kopfumfang|sizes?|measurements|finished size|width|length)$/.test(t)) return "groesse";
  if (/information zur anleitung|^beschreibung$|^über (?:die|das|diese) |^about/.test(t)) return "beschreibung";
  if (/abkürzung|abkuerzung|abbreviation|infos? und tipps|^hinweise?$|^tipps?$|^tips$|^notes?$|maschenprobe|^gauge$|^stiche$|^stitches$|^wichtig/.test(t)) return "hinweise";
  if (/hashtag|bestelle|^fragen$|kontakt|copyright|social|questions|^shop|viel (?:spass|vergnügen)/.test(t)) return "weg";
  return "anleitung";
}

/** «AUGEN x 2» → «Augen», 2 Mal. */
function titelUndMal(zeile: string): { titel: string; mal: number | null } {
  const m = zeile.trim().match(/^(.*?)\s*[x×]\s*(\d+)\s*$/i);
  const roh = (m ? m[1] : zeile.trim()).replace(/:$/, "").trim();
  const istGross = roh === roh.toUpperCase();
  const titel = istGross ? roh.charAt(0) + roh.slice(1).toLowerCase() : roh;
  const mal = m ? Number(m[2]) : null;
  return { titel, mal: mal && mal > 1 && mal < 1000 ? mal : null };
}

/** Umbrochene Zeilen wieder zusammenfügen (PDF bricht mitten im Satz um), Anleitungszeilen bleiben einzeln. */
export function zeilenVerbinden(zeilen: string[]): string {
  const aus: string[] = [];
  for (const z of zeilen) {
    const vorher = aus[aus.length - 1];
    // Abkürzungen («hStb: halbes Stäbchen», «fM = feste Masche») bleiben je eine Zeile.
    const abkuerzung = /^\S{1,12}\s*[:=]\s/.test(z);
    if (vorher !== undefined && !abkuerzung && !/[.!?:)\]]$/.test(vorher) && /^[\p{Ll}(–-]/u.test(z) && !RUNDE.test(z)) aus[aus.length - 1] = `${vorher} ${z}`;
    else aus.push(z);
  }
  return aus.join("\n");
}

function inBloecke(text: string): Block[] {
  const bloecke: Block[] = [{ titel: null, mal: null, art: "anleitung", zeilen: [] }];
  for (const roh of text.split("\n")) {
    const z = roh.replace(KENNUNG, "").trim();
    if (!/[\p{L}\d]/u.test(z) || FUSSZEILE.test(z)) continue;
    if (istUeberschrift(z)) {
      const { titel, mal } = titelUndMal(z);
      bloecke.push({ titel, mal, art: blockArt(titel), zeilen: [] });
    } else bloecke[bloecke.length - 1].zeilen.push(z);
  }
  return bloecke;
}

const zahl = (s: string) => Number(s.replace(",", "."));
const KNAEUEL = /^(\d+(?:[.,]\d+)?)\s*(?:knäuel|knaeuel|strang|stränge|skeins?|balls?|hanks?)\b\s*(.*)$/i;
/** «50 g = 80 m», «50 g / 80 m», «80 m auf 50 g». */
const LAUFLAENGE = /(\d+(?:[.,]\d+)?)\s*g(?:r|ramm)?\b\s*(?:=|\/|:|≈|~|–|-|entspricht|ca\.?|pro|,)?\s*(?:ca\.?\s*)?(\d+(?:[.,]\d+)?)\s*m\b/i;
const LAUFLAENGE_UMGEKEHRT = /(\d+(?:[.,]\d+)?)\s*m\b\s*(?:\/|=|pro|auf|per|je)\s*(\d+(?:[.,]\d+)?)\s*g\b/i;

export function lauflaengeAus(zeile: string): { g: number; m: number } | null {
  const a = zeile.match(LAUFLAENGE);
  if (a) return { g: zahl(a[1]), m: zahl(a[2]) };
  const b = zeile.match(LAUFLAENGE_UMGEKEHRT);
  return b ? { g: zahl(b[2]), m: zahl(b[1]) } : null;
}

const vergleich = (t: string) => klein(t).replace(/[^\p{L}\d]/gu, "");
const kurz = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trim()}…` : t);

type GarnRoh = { name: string; farbe: string | null; skeins: number | null; grams: number | null; g: number | null; m: number | null };

/** MATERIAL-Block: Garne (Name, darunter «2 Knäuel Farbe …»), Nadeln (übersprungen), weiteres Material. */
function materialAus(zeilen: string[]): { garne: GarnRoh[]; material: WeiteresMaterial[] } {
  const garne: GarnRoh[] = [];
  const material: WeiteresMaterial[] = [];
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i];
    const naechste = zeilen[i + 1];
    if (naechste && KNAEUEL.test(naechste) && !KNAEUEL.test(z) && !nadelnAus(z, null)) {
      const k = naechste.match(KNAEUEL)!;
      garne.push({ name: z.replace(/[,:]$/, ""), farbe: farbeAus(k[2]), skeins: zahl(k[1]), grams: null, ...(lauflaengeAus(naechste) ? { g: lauflaengeAus(naechste)!.g, m: lauflaengeAus(naechste)!.m } : { g: null, m: null }) });
      i++;
      continue;
    }
    const k = z.match(KNAEUEL);
    if (k) {
      const rest = k[2].replace(/^(?:von|of|à|a)\s+/i, "");
      garne.push({ name: rest.replace(/\s*\(.*$/, "") || `Garn ${garne.length + 1}`, farbe: null, skeins: zahl(k[1]), grams: null, g: null, m: null });
      continue;
    }
    const gramm = z.match(/^(\d+(?:[.,]\d+)?)\s*g(?:r|ramm)?\b\s+(?:von\s+|of\s+)?(.{3,})$/i);
    if (gramm && !/füll|watte|stuffing/i.test(gramm[2])) {
      const l = lauflaengeAus(z);
      garne.push({ name: gramm[2].replace(/\s*\(.*$/, "").replace(LAUFLAENGE, "").trim(), farbe: null, skeins: null, grams: zahl(gramm[1]), g: l?.g ?? null, m: l?.m ?? null });
      continue;
    }
    // Nadeln stehen bei den Nadeln, nie im weiteren Material (auch «Häkelnadel Nr. 4,5» ohne «mm»).
    if (nadelnAus(z, null) || (/nadel|hook|needle/i.test(z) && /\d/.test(z) && !/stopf|stick|näh|sewing|tapestry|marker/i.test(z))) continue;
    // «Alpaca Silk Fb. 22», «Merino, Farbe Rot»: ein Garn mit Farbe.
    const mitFarbe = z.match(/^(.{2,}?)[\s,]+((?:fb\.?|farbe|col(?:ou)?r)\s*:?\s*\S.*)$/i);
    if (mitFarbe) {
      garne.push({ name: mitFarbe[1].trim(), farbe: mitFarbe[2].trim(), skeins: null, grams: null, g: null, m: null });
      continue;
    }
    const anzahl = z.match(/^(\d+)\s*(?:x|×|stk\.?|stück)?\s+(?!(?:g|gr|m|cm|mm|ml)\b)(.+)$/i);
    const name = kurz((anzahl ? anzahl[2] : z).replace(/^[-•*–]\s*/, ""), 60);
    if (name.length >= 2) material.push({ name, count: anzahl ? Number(anzahl[1]) : null });
  }
  return { garne, material };
}

function farbeAus(rest: string): string | null {
  const f = rest.replace(/^(?:in\s+)?(?:der\s+)?(?:farbe|fb\.?|colou?r)\s*:?\s*/i, "").replace(/^in\s+/i, "").trim();
  return f || null;
}

/** GARN-Block: pro Garn ein Name («Bouclé, Hobbii»), Fasern und «50 g = 80 m». */
function garnAngabenAus(zeilen: string[]): { name: string; g: number; m: number }[] {
  const aus: { name: string; g: number; m: number }[] = [];
  let name: string | null = null;
  for (const z of zeilen) {
    const l = lauflaengeAus(z);
    if (l) {
      aus.push({ name: name ?? z.replace(LAUFLAENGE, "").replace(/[,;]\s*$/, "").trim(), ...l });
      name = null;
    } else if (!/%/.test(z) && !/^\d/.test(z)) name = name ?? z;
  }
  return aus;
}

/**
 * VERBRAUCH-Block: «Alpaca Silk/Kid Silk 25/12 (30/14) 35/16g» → Namen und Gramm der ersten Grösse.
 * Ein Garn: «300 (350) 400 g» → [300]. Ohne «g» kein Ergebnis (Meter oder Knäuel hier nicht).
 */
export function verbrauchAus(zeilen: string[]): { namen: string[]; gramm: number[] } | null {
  const t = zeilen.join(" ").replace(/\s+/g, " ").trim();
  if (!/\d\s*(?:g|gr|gramm)\b/i.test(t)) return null;
  const ersteZahl = t.search(/\d/);
  const vorne = t.slice(0, ersteZahl).replace(/^(?:ca\.?|circa|etwa|approx\.?)\s*/i, "").replace(/[:\s]+$/, "");
  const namen = vorne ? vorne.split(/\s*\/\s*/).map((n) => n.replace(/^(?:ca\.?)\s*/i, "").trim()).filter((n) => /\p{L}{2}/u.test(n)) : [];
  const gruppe = t.slice(ersteZahl).match(/\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)*/);
  if (!gruppe) return null;
  const gramm = gruppe[0].split("/").map((x) => zahl(x.trim())).filter((x) => x > 0);
  return gramm.length ? { namen, gramm } : null;
}

function rundenAus(zeilen: string[]): number | null {
  let max = 0;
  for (const z of zeilen) {
    const m = z.match(RUNDE);
    if (m) max = Math.max(max, Number(m[2] ?? m[1]));
  }
  // «… bis du insgesamt 16 Reihen gehäkelt hast» (auch über einen Zeilenumbruch).
  const insgesamt = zeilen.join(" ").match(/insgesamt\s+(\d+)\s+(?:reihen|runden)|(?:a )?total of\s+(\d+)\s+(?:rows|rounds)/i);
  if (insgesamt) max = Math.max(max, Number(insgesamt[1] ?? insgesamt[2]));
  return max >= 2 && max < 10000 ? max : null;
}

const OBJEKT_WOERTER: [string, RegExp][] = [
  ["Amigurumi", /amigurumi|kuschel(?:tier|freund)|stofftier|plüschtier|figur\b/i],
  ["Mütze", /mütze|beanie|\bhat\b/i],
  ["Socken", /socke/i],
  ["Schal", /schal\b|\bloop\b|scarf/i],
  ["Pulli", /pulli|pullover|sweater|jumper|cardigan|strickjacke/i],
  ["Decke", /decke\b|blanket/i],
  ["Tasche", /tasche|\bbag\b|beutel/i],
  ["Accessoire", /stirnband|haarband|ohrenwärmer|stulpe|handschuh|fäustling|headband|ear ?warmer|mittens?|gloves?|scrunchie|haargummi/i],
];

export function objektAus(t: string): string | null {
  return OBJEKT_WOERTER.find(([, re]) => re.test(t))?.[0] ?? null;
}

/**
 * Macht aus rohem Text einen Entwurf. Ohne erkennbare Überschriften wird der ganze Text ein Abschnitt «Anleitung».
 */
export function entwurfAusText(roh: string, grund: Partial<PatternEingabe>): Entwurf {
  const text = aufraeumen(roh).slice(0, MAX_TEXT);
  if (text.replace(/\s/g, "").length < 40) return { ...grund, nichtLesbar: "Hier finden wir keine lesbare Anleitung." };
  const technique = technikAus(text);
  const bloecke = inBloecke(text);

  let title = grund.title;
  let titelGefunden = false;
  let description = grund.description ?? null;
  const info: string[] = [];
  const sections: Abschnitt[] = [];
  let garne: GarnRoh[] = [];
  const materials: WeiteresMaterial[] = [];
  const angaben: { name: string; g: number; m: number }[] = [];
  let materialText = "";
  const verbrauch: { namen: string[]; gramm: number[] }[] = [];

  for (const b of bloecke) {
    if (b.titel === null) {
      // Text vor der ersten Überschrift: nur behalten, wenn er nach Anleitung aussieht.
      // Titel ohne «HÄKELANLEITUNG»: erste kurze Zeile vor der ersten Überschrift, wenn der Dateiname nichts sagt.
      const kandidat = b.zeilen.find((z) => z.length >= 3 && z.length <= 80 && !/^\d|^(?:no|nr)\.?\s*\d|https?:|www\./i.test(z) && /\p{L}{3}/u.test(z));
      if (kandidat && nichtssagend(grund.title)) title = kandidat;
      if (bloecke.length > 1 && (rundenAus(b.zeilen) || b.zeilen.join(" ").length >= 150))
        sections.push({ id: `a${sections.length + 1}`, title: "Einleitung", text: zeilenVerbinden(b.zeilen) });
      continue;
    }
    const inhalt = zeilenVerbinden(b.zeilen);
    switch (b.art) {
      case "titel": {
        const erste = b.zeilen.find((z) => !/^design/i.test(z));
        if (erste && erste.length <= 100) {
          title = erste;
          titelGefunden = true;
        }
        const design = b.zeilen.find((z) => /^design\s*:/i.test(z));
        if (design) info.unshift(design.replace(/\s*\|\s*/g, " · "));
        break;
      }
      case "material": {
        const m = materialAus(b.zeilen);
        garne = garne.concat(m.garne);
        materials.push(...m.material);
        materialText += `${b.zeilen.join("\n")}\n`;
        break;
      }
      case "garn":
        angaben.push(...garnAngabenAus(b.zeilen));
        break;
      case "groesse":
        if (b.zeilen.length) info.push(`${b.titel}: ${b.zeilen.join(", ")}`);
        break;
      case "beschreibung": {
        // Nur eine kurze Beschreibung ohne Anleitungsschritte ist die Kurzbeschreibung; sonst ist es ein Teil der Anleitung.
        const istSchritte = b.zeilen.some((z) => RUNDE.test(z) || /^\d+\.\s/.test(z));
        if (!description && b.zeilen.length && !istSchritte && inhalt.length <= 600) description = b.zeilen.join(" ").replace(/\s+/g, " ");
        // Schritt-für-Schritt-Erklärung: eigener Abschnitt, aber ohne Runden (sonst zählt der Rundenzähler doppelt).
        else if (istSchritte) sections.push({ id: `a${sections.length + 1}`, title: kurz(b.titel, 120), text: inhalt, repeats: null, rounds: null });
        else if (inhalt) info.push(`${b.titel}\n${inhalt}`);
        break;
      }
      case "verbrauch": {
        const v = verbrauchAus(b.zeilen);
        if (v) verbrauch.push(v);
        if (b.zeilen.length) info.push(`${b.titel}: ${b.zeilen.join(" ").replace(/\s+/g, " ")}${v && /\(/.test(b.zeilen.join(" ")) ? " (übernommen: erste Grösse)" : ""}`);
        break;
      }
      case "hinweise":
        if (inhalt) info.push(`${b.titel}\n${inhalt}`);
        break;
      case "weg":
        break;
      default:
        if (!inhalt) break;
        sections.push({ id: `a${sections.length + 1}`, title: kurz(b.titel, 120), text: inhalt, repeats: b.mal, rounds: rundenAus(b.zeilen) });
    }
  }

  // Garnangaben (Lauflänge) zu den Garnen aus dem Material legen; Garne nur im GARN-Block kommen dazu.
  for (const a of angaben) {
    const v = vergleich(a.name);
    const treffer = garne.find((g) => g.g == null && (v.startsWith(vergleich(g.name)) || vergleich(g.name).startsWith(v.split(/hobbii|drops|lana|schachenmayr/)[0] || v)));
    if (treffer) Object.assign(treffer, { g: a.g, m: a.m });
    else garne.push({ name: a.name.replace(/,.*$/, ""), farbe: null, skeins: null, grams: null, g: a.g, m: a.m });
  }

  // Verbrauch in Gramm zu den Garnen legen (nach Namen, sonst der Reihe nach).
  for (const v of verbrauch) {
    v.gramm.forEach((g, i) => {
      const name = v.namen[i];
      const treffer = name
        ? garne.find((x) => vergleich(x.name).startsWith(vergleich(name)) || vergleich(name).startsWith(vergleich(x.name)))
        : v.gramm.length === garne.length ? garne[i] : null;
      if (treffer) treffer.grams ??= g;
      else garne.push({ name: name ?? "", farbe: null, skeins: null, grams: g, g: null, m: null });
    });
  }

  const needles = nadelnAus(materialText, technique) ?? nadelnAus(text, technique);
  const yarns: PatternGarn[] = garne.slice(0, 12).map((g, i) => {
    const grams = g.grams ?? (g.skeins && g.g ? g.skeins * g.g : null);
    const meters = g.skeins && g.m ? g.skeins * g.m : grams && g.g && g.m ? Math.round((grams / g.g) * g.m) : null;
    const ausLauflaenge = garndickeAusLauflaenge(g.g, g.m);
    const weightClass = ausLauflaenge ?? (garne.length === 1 ? garndickeAusNadel(needles) : null);
    return {
      id: `g${i + 1}`,
      label: `Garn ${"ABCDEFGHIJKL"[i]}`,
      role: kurz([g.name, g.farbe].filter(Boolean).join(", "), 60) || null,
      weightClass,
      weightEstimated: weightClass != null,
      grams,
      meters,
      skeins: g.skeins,
      skeinGrams: g.g,
      skeinMeters: g.m,
    };
  });

  const object = objektAus([title, description, info.join(" ")].filter(Boolean).join(" ")) ?? objektAus(text.slice(0, 1500));
  const ergebnis: Entwurf = {
    ...grund,
    title,
    technique,
    needles,
    sections: sections.length ? sections : [{ id: "a1", title: "Anleitung", text }],
  };
  if (object) ergebnis.object = object;
  if (!titelGefunden && title) ergebnis.title = title;
  if (description) ergebnis.description = description;
  if (info.length) ergebnis.info = kurz(info.join("\n\n"), 5000);
  if (yarns.length) ergebnis.yarns = yarns;
  if (materials.length) ergebnis.materials = materials.slice(0, 30);
  return ergebnis;
}

export function aufraeumen(t: string) {
  return t
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n /g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function technikAus(t: string): Technik | null {
  const h = (t.match(/häkel|crochet|haak/gi) ?? []).length;
  const s = (t.match(/strick|knit|brei/gi) ?? []).length;
  if (h === s) return null;
  return h > s ? "haekeln" : "stricken";
}

/** «Häkelnadel 4–5 mm», «Nadel Nr. 3,5», «4 mm hook»: erste Grössenangabe neben einem Nadel-Wort. */
/** Dateinamen wie «download», «Pattern (3)», «scan_0012», die nichts über das Pattern sagen. */
export function nichtssagend(titel: string | undefined): boolean {
  if (!titel?.trim()) return true;
  return /^(?:download|pattern|anleitung|dokument|document|datei|file|scan|untitled|unbenannt|img|pdf)?[\s_\-\d()]*$/i.test(titel.trim());
}

export function nadelnAus(t: string, technik: Technik | null): PatternEingabe["needles"] {
  const m = t.match(/(?:nadel|hook|needle)[^\n\d]{0,25}(\d+(?:[.,]\d+)?(?:\s*(?:–|-|bis|to)\s*\d+(?:[.,]\d+)?)?)\s*mm/i)
    ?? t.match(/(\d+(?:[.,]\d+)?(?:\s*(?:–|-|bis|to)\s*\d+(?:[.,]\d+)?)?)\s*mm[^\n]{0,20}(?:nadel|hook|needle)/i)
    // «Häkelnadel Nr. 4,5», «Nadelstärke 4», «Hook size 5» (ohne «mm»).
    ?? t.match(/(?:nadel|hook|needle)n?(?:stärke|grösse|größe)?\s*(?:nr\.?|no\.?|size|grösse|größe|stärke)?\s*:?\s*(\d+(?:[.,]\d+)?(?:\s*(?:–|-|bis)\s*\d+(?:[.,]\d+)?)?)(?![.,]?\d|\s*(?:cm|m\b|g\b|lm|m\.))/i);
  const n = m ? parseNadel(m[1].replace(/bis|to/i, "-")) : null;
  if (!n || n.max > 25) return null;
  const typ: NadelTyp = technik === "haekeln" || /häkel|hook|crochet/i.test(m![0]) ? "haekelnadel" : /rund|circular/i.test(t) ? "rundstricknadel" : "stricknadel";
  return { type: typ, min: n.min, max: n.max };
}

/** YouTube-Video-ID aus watch-, youtu.be- oder shorts-Links. */
export function youtubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") return url.pathname.slice(1, 12) || null;
  if (host === "youtube.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") return url.searchParams.get("v");
    const m = url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,})/);
    return m?.[1] ?? null;
  }
  return null;
}

/** Private, lokale und reservierte Adressen: dorthin ruft der Server nie etwas ab (Schutz vor SSRF). */
export function istInterneAdresse(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return istInterneAdresse(v.slice(7));
    return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb");
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

const entities = (s: string) =>
  s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));

export function meta(html: string, name: string): string | null {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, "i");
  const m = html.match(re);
  return m ? entities(m[1] ?? m[2]).trim() || null : null;
}

/** Sichtbarer Text einer Webseite (ohne Skripte, Navigation, Kopf- und Fusszeile). */
export function seitenText(html: string): string {
  const haupt = html.match(/<(?:article|main)\b[\s\S]*?<\/(?:article|main)>/i)?.[0] ?? html.match(/<body\b[\s\S]*<\/body>/i)?.[0] ?? html;
  return entities(
    haupt
      .replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|tr|section)>/gi, "\n")
      .replace(/<li\b[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, " "),
  );
}

/** YouTube: Beschreibung aus der Watch-Seite («shortDescription»), Titel aus den Meta-Angaben. */
export function youtubeAus(html: string): { titel: string | null; beschreibung: string | null; dauer: number | null; kanal: string | null } {
  const roh = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1];
  let beschreibung: string | null = null;
  if (roh) {
    try {
      beschreibung = JSON.parse(`"${roh}"`);
    } catch {
      beschreibung = null;
    }
  }
  const dauer = Number(html.match(/"lengthSeconds":"(\d+)"/)?.[1] ?? NaN);
  const kanal = html.match(/"ownerChannelName":"((?:[^"\\]|\\.)*)"/)?.[1] ?? null;
  return { titel: meta(html, "og:title") ?? meta(html, "title"), beschreibung: beschreibung ?? meta(html, "og:description"), dauer: Number.isFinite(dauer) ? dauer : null, kanal };
}
