import { isIP } from "node:net";
import { garndickeAusLauflaenge, garndickeAusNadel, parseNadel } from "./garndicke";
import type { Abschnitt, NadelAngabe, NadelTyp, PatternEingabe, PatternGarn, Technik, WeiteresMaterial } from "./typen";
import { RUNDE } from "./runden-anleitung";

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

const klein = (t: string) => t.toLowerCase().replace(/ß/g, "ss");

/** Ist die Zeile eine Überschrift? «KOPF», «AUGEN x 2», «INFOS UND TIPPS», «Kopf:». */
export function istUeberschrift(zeile: string): boolean {
  const t = zeile.trim();
  if (t.length < 3 || t.length > 50 || /^\d/.test(t) || RUNDE.test(t) || /[=#@]|https?:/.test(t)) return false;
  const ohneMal = t.replace(/\s*[x×]\s*\d+\s*$/i, "").replace(/\s*\(\s*\d+\s*(?:x|×)\s*\)\s*$/i, "");
  const buchstaben = ohneMal.replace(/[^\p{L}]/gu, "");
  if (buchstaben.length < 3) return false;
  // «MAßE»: ß hat keinen Grossbuchstaben, darum vor dem Vergleich ersetzen.
  const ohneSz = buchstaben.replace(/ß/g, "SS");
  if (ohneSz === ohneSz.toUpperCase()) return true;
  return /^\p{Lu}[\p{L} \-/&]{1,38}:$/u.test(t);
}

function blockArt(titel: string): BlockArt {
  const t = klein(titel);
  if (/^(?:häkel|strick)anleitung$|^(?:crochet|knitting) pattern$/.test(t)) return "titel";
  if (/^(?:material(?:ien)?|benötigtes material|du brauchst|was du brauchst|materials?|you will need|supplies)$/.test(t)) return "material";
  if (/^(?:garne?|wolle|yarns?|garnangaben|garnqualität(?:en)?|garnqualitaet|garninformationen?|yarn info(?:rmation)?)$/.test(t)) return "garn";
  if (/^(?:verbrauch|garnverbrauch|benötigte menge|garnmenge|yarn requirements?|yardage)$/.test(t)) return "verbrauch";
  if (/^(?:grössen?|grosse|groesse|masse|fertige masse|abmessungen|breite|länge|laenge|höhe|umfang|kopfumfang|durchmesser|sizes?|measurements|finished size|width|length)$/.test(t)) return "groesse";
  if (/information(?:en)? zur anleitung|^pattern ?information|^anleitungsinformation|^beschreibung$|^über (?:die|das|diese) |^about/.test(t)) return "beschreibung";
  if (/abkürzung|abkuerzung|abbreviation|infos? und tipps|^hinweise?$|^tipps?$|^tips$|^notes?$|maschenprobe|^gauge$|^stiche$|^stitches$|^wichtig|fotoanleitung|^so geht/.test(t)) return "hinweise";
  if (/hashtag|bestelle|^fragen$|kontakt|copyright|social|questions|^shop|viel (?:spass|vergnügen)/.test(t)) return "weg";
  return "anleitung";
}

/** «AUGEN x 2» → «Augen», 2 Mal. */
function titelUndMal(zeile: string): { titel: string; mal: number | null } {
  // «AUGEN x 2», «LAMMOHREN (2 STÜCK)», «ARME (2x)».
  const m = zeile.trim().match(/^(.*?)\s*[x×]\s*(\d+)\s*$/i) ?? zeile.trim().match(/^(.*?)\s*\(\s*(\d+)\s*(?:stück|stk\.?|teile|x|×|pieces?|pcs)\s*\)\s*$/i);
  const roh = (m ? m[1] : zeile.trim()).replace(/:$/, "").trim();
  const istGross = roh.replace(/ß/g, "SS") === roh.replace(/ß/g, "SS").toUpperCase();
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

/** «Material: 2 Knäuel Cool Wool, Farbe Rot, 50 g = 160 m; Häkelnadel 4 mm» in einer Zeile (Usability-Test P3). */
const MATERIAL_KOMPAKT = /^(?:material(?:ien)?|benötigtes material|du brauchst|was du brauchst|materials?|you will need|supplies)\s*:\s*(\S.{2,})$/i;
// Neuer Eintrag nach Komma oder «und»: Anzahl mit Einheit, eine Nadel oder typisches Zubehör.
const KOMPAKT_TRENNER = /(?:,|\s+und|\s+and)\s+(?=\d+(?:[.,]\d+)?\s*(?:x|×|stk\.?|stück|knäuel|knaeuel|strang|stränge|skeins?|balls?)(?:\s|$)|\p{L}*(?:nadel|hook|needle)|(?:schere|maschenmarkierer|füllwatte|sicherheitsaugen|scissors|stitch markers?)\b)/iu;

export function kompaktZerlegen(rest: string): string[] {
  return rest
    .split(/\s*[;•|]\s*|\s+\+\s+/)
    .flatMap((t) => t.split(KOMPAKT_TRENNER))
    .map((t) => t.replace(/\.$/, "").trim())
    .filter((t) => t.length >= 2);
}

function inBloecke(text: string): Block[] {
  const bloecke: Block[] = [{ titel: null, mal: null, art: "anleitung", zeilen: [] }];
  for (const roh of text.split("\n")) {
    const z = roh.replace(KENNUNG, "").trim();
    if (!/[\p{L}\d]/u.test(z) || FUSSZEILE.test(z)) continue;
    const kompakt = bloecke[bloecke.length - 1].art !== "material" ? z.match(MATERIAL_KOMPAKT) : null;
    if (kompakt) {
      // Eigener Material-Block vor dem laufenden Block: die Zeilen danach gehören weiter zum laufenden Block.
      bloecke.splice(bloecke.length - 1, 0, { titel: "Material", mal: null, art: "material", zeilen: kompaktZerlegen(kompakt[1]) });
      continue;
    }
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

/** Eine Farbzeile unter einem Garn: «Oatmilk 03», «Rose (09)», «Candyfloss 45». */
const FARBZEILE = /^\p{L}[\p{L}'’ -]{1,28}?\s*\(?\d{1,4}\)?$/u;
/** «… in den Farben», «… in der Farbe Rose 09», «…, Farbe: Rot». */
const IN_FARBE = /\s*,?\s*(?:in\s+(?:den|der)\s+)?(?:farben?|colou?rs?)\b\s*:?\s*(.*)$/i;
/** Sätze im Material sind Hinweise («Das Garn wird mit doppeltem Faden verarbeitet»). */
const HINWEIS_IM_MATERIAL = /doppelt\w*\s+faden|doppelfädig|zweifädig|mit\s+(?:je\s+)?(?:zwei|2|drei|3)\s+fäden|zusammen\s+(?:gehäkelt|gestrickt|verarbeitet)|held double|wird\s+mit\b/i;

/** Umbrochene Zeilen im Material zusammenfügen («Das Garn wird mit doppeltem Faden» + «verarbeitet»). */
function materialZeilen(zeilen: string[]): string[] {
  const aus: string[] = [];
  for (const z of zeilen) {
    const vorher = aus[aus.length - 1];
    // Nur wenn die Zeile davor ein angefangener Satz ist (mehrere Wörter), nicht nach «Maschenmarkierer».
    if (vorher !== undefined && /^\p{Ll}{3}/u.test(z) && vorher.split(/\s+/).length >= 4 && !/[.!?:)]$/.test(vorher) && !KNAEUEL.test(vorher)) aus[aus.length - 1] = `${vorher} ${z}`;
    else aus.push(z);
  }
  return aus;
}

/**
 * MATERIAL-Block: Garne mit Farbe und Knäueln, Nadeln (übersprungen, ausser weitere Nadeln mit eigener Grösse),
 * Hinweise und weiteres Material. Gleiches Garn in mehreren Farben gibt einen Eintrag pro Farbe:
 * «Friends Cotton 8/8» + «3 Knäuel Oatmilk (03)» + «1 Knäuel Cognac (17)», oder
 * «1 Knäuel Friends Cotton 8/8 in den Farben» + «Oatmilk 03» + «Chocolate 12».
 */
function materialAus(roh: string[]): { garne: GarnRoh[]; material: WeiteresMaterial[]; hinweise: string[]; nadeln: string[] } {
  const zeilen = materialZeilen(roh);
  const garne: GarnRoh[] = [];
  const material: WeiteresMaterial[] = [];
  const hinweise: string[] = [];
  const nadeln: string[] = [];
  // Garn, zu dem die folgenden Zeilen Farben sind (nach «Name» + Knäuel-Zeile oder «… in den Farben»).
  let basis: { name: string; skeins: number | null; offen: boolean } | null = null;
  const farbeDazu = (farbe: string) => garne.push({ name: basis!.name, farbe, skeins: basis!.skeins, grams: null, g: null, m: null });
  const basisAbschliessen = () => {
    if (basis?.offen) garne.push({ name: basis.name, farbe: null, skeins: basis.skeins, grams: null, g: null, m: null });
    basis = null;
  };
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i];
    const naechste = zeilen[i + 1];
    const k = z.match(KNAEUEL);
    // Farbe zum vorherigen Garn: «Oatmilk 03» unter «… in den Farben», «1 Knäuel Cognac (17)» unter «Friends Cotton».
    if (basis && !k && FARBZEILE.test(z) && !nadelnAus(z, null)) {
      farbeDazu(z);
      basis.offen = false;
      continue;
    }
    if (basis && k && !IN_FARBE.test(k[2]) && FARBZEILE.test(k[2].trim())) {
      garne.push({ name: basis.name, farbe: k[2].trim(), skeins: zahl(k[1]), grams: null, g: null, m: null });
      continue;
    }
    basisAbschliessen();
    if (naechste && KNAEUEL.test(naechste) && !k && !nadelnAus(z, null) && !HINWEIS_IM_MATERIAL.test(z)) {
      // «Bouclé» + «2 Knäuel Farbe …»: der Name steht eine Zeile darüber.
      const nk = naechste.match(KNAEUEL)!;
      const l = lauflaengeAus(naechste);
      garne.push({ name: z.replace(/[,:]$/, ""), farbe: farbeAus(nk[2]), skeins: zahl(nk[1]), grams: null, g: l?.g ?? null, m: l?.m ?? null });
      basis = { name: z.replace(/[,:]$/, ""), skeins: null, offen: false };
      i++;
      continue;
    }
    if (k) {
      // «2 Knäuel Cool Wool, Farbe Rot, 50 g = 160 m»: Lauflänge herausnehmen, sonst steht sie in der Farbe.
      const l = lauflaengeAus(z);
      const rest = k[2].replace(/^(?:von|of|à|a)\s+/i, "").replace(LAUFLAENGE, "").replace(LAUFLAENGE_UMGEKEHRT, "").replace(/[\s,;(–-]+$/, "").replace(/\(\s*\)/, "").trim();
      const f = rest.match(IN_FARBE);
      // «1 Knäuel Farbe Petrol» ohne Garnnamen unter einem Garn: gleiches Garn, andere Farbe (Usability-Test P3-02).
      const name = (f ? rest.slice(0, f.index) : rest).replace(/\s*\(.*$/, "").trim() || (f ? garne.at(-1)?.name : null) || `Garn ${garne.length + 1}`;
      const farbe = f?.[1]?.trim() || null;
      if (f && !farbe) basis = { name, skeins: zahl(k[1]), offen: true }; // Farben folgen auf den nächsten Zeilen.
      else garne.push({ name, farbe, skeins: zahl(k[1]), grams: null, g: l?.g ?? null, m: l?.m ?? null });
      continue;
    }
    const gramm = z.match(/^(\d+(?:[.,]\d+)?)\s*g(?:r|ramm)?\b\s+(?:von\s+|of\s+)?(.{3,})$/i);
    if (gramm && !/füll|watte|stuffing/i.test(gramm[2])) {
      const l = lauflaengeAus(z);
      garne.push({ name: gramm[2].replace(/\s*\(.*$/, "").replace(LAUFLAENGE, "").trim(), farbe: null, skeins: null, grams: zahl(gramm[1]), g: l?.g ?? null, m: l?.m ?? null });
      continue;
    }
    // Nadeln stehen bei den Nadeln, nie im weiteren Material (auch «Häkelnadel Nr. 4,5» ohne «mm»).
    if (nadelnAus(z, null) || (/nadel|hook|needle/i.test(z) && /\d/.test(z) && !/stopf|stick|näh|sewing|tapestry|marker/i.test(z))) {
      nadeln.push(z);
      continue;
    }
    if (HINWEIS_IM_MATERIAL.test(z) || (z.split(/\s+/).length >= 6 && /\b(?:wird|werden|ist|sind|is|are)\b/i.test(z))) {
      hinweise.push(z);
      continue;
    }
    // «Alpaca Silk Fb. 22», «Merino, Farbe Rot»: ein Garn mit Farbe.
    const mitFarbe = z.match(/^(.{2,}?)[\s,]+((?:fb\.?|farbe|col(?:ou)?r)\s*:?\s*\S.*)$/i);
    if (mitFarbe) {
      // «Fb. 22» bleibt so (sonst nur eine Zahl), «Farbe: Rot» → «Rot».
      const farbe = /^fb/i.test(mitFarbe[2]) ? mitFarbe[2].trim() : farbeAus(mitFarbe[2]);
      garne.push({ name: mitFarbe[1].trim(), farbe, skeins: null, grams: null, g: null, m: null });
      continue;
    }
    const anzahl = z.match(/^(\d+)\s*(?:x|×|stk\.?|stück)?\s+(?!(?:g|gr|m|cm|mm|ml)\b)(.+)$/i);
    const name = kurz((anzahl ? anzahl[2] : z).replace(/^[-•*–]\s*/, ""), 60);
    if (name.length >= 2) material.push({ name, count: anzahl ? Number(anzahl[1]) : null });
  }
  basisAbschliessen();
  return { garne, material, hinweise, nadeln };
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

/** Teil vor der Rundenangabe: «Umrandung Runde 1:», «Ärmel Reihe 3-5:». Höchstens drei Wörter, Doppelpunkt nach der Zahl. */
const TEIL_RUNDE = /^(\p{Lu}[\p{L}-]*(?:\s+[\p{L}-]+){0,2}?)\s+(?=(?:rd|rde|rnd|runden?|reihen?|rows?|rounds?)\.?\s*\d+(?:\s*(?:-|–|bis)\s*\d+)?(?:\s*\([^)]*\))?\s*:)/iu;

/** Rundenzeile mit Teil davor? Gibt den Teil («Umrandung») und die Zeile ohne Teil zurück. */
function teilUndRunde(z: string): { teil: string; rest: string } | null {
  if (RUNDE.test(z)) return { teil: "", rest: z };
  const m = z.match(TEIL_RUNDE);
  return m ? { teil: m[1], rest: z.slice(m[0].length) } : null;
}

/**
 * Teilt einen Block an Wechseln wie «Reihe 1 … Reihen 2-24» → «Umrandung Runde 1 …» in eigene Abschnitte (viele
 * Shop-Anleitungen haben dort keine Überschrift). Text zwischen zwei Teilen («Jetzt wird die Umrandung gehäkelt»)
 * gehört zum nächsten Teil; Fortsetzungszeilen einer Runde (klein geschrieben oder «[40]») bleiben beim vorherigen.
 */
function nachTeilen(titel: string, zeilen: string[]): { titel: string; zeilen: string[] }[] {
  const teile = zeilen.map((z) => teilUndRunde(z)?.teil ?? null);
  if (new Set(teile.filter((t) => t !== null).map((t) => t.toLowerCase())).size < 2) return [{ titel, zeilen }];
  type Teil = { titel: string; zeilen: string[]; teil: string };
  const name = (teil: string) => (teil ? teil.charAt(0).toUpperCase() + teil.slice(1) : titel);
  const aus: Teil[] = [];
  let aktuell: Teil | null = null;
  let letzteRunde = -1;
  for (let i = 0; i < zeilen.length; i++) {
    const teil = teile[i];
    if (teil !== null && aktuell && teil.toLowerCase() !== aktuell.teil.toLowerCase()) {
      // Grenze: erste Zeile nach der letzten Runde des alten Teils, die ein neuer Satz ist.
      let grenze = letzteRunde + 1;
      while (grenze < i && (/^\p{Ll}|^[[(]/u.test(zeilen[grenze]) || !/[.!?:)\]]$/.test(zeilen[grenze - 1] ?? "."))) grenze++;
      const start = i - aktuell.zeilen.length; // aktuell.zeilen sind zeilen[start … i-1]
      const neu: Teil = { titel: name(teil), zeilen: aktuell.zeilen.splice(grenze - start), teil };
      aus.push(aktuell);
      aktuell = neu;
    }
    if (!aktuell) aktuell = { titel: name(teil ?? ""), zeilen: [], teil: teil ?? "" };
    aktuell.zeilen.push(zeilen[i]);
    if (teil !== null) letzteRunde = i;
  }
  if (aktuell) aus.push(aktuell);
  return aus.filter((a) => a.zeilen.length).map(({ titel, zeilen }) => ({ titel, zeilen }));
}

/** Gruss am Schluss («Ta-da! Das war’s.», «Viel Spass!» und der Name darunter) gehört nicht zur Anleitung. */
function ohneSchluss(zeilen: string[]): string[] {
  const i = zeilen.findIndex((z, j) => j >= zeilen.length - 3 && /^(?:ta-?da|viel spa(?:ss|ß)|viel vergnügen|have fun|happy (?:crocheting|knitting)|enjoy)(?!\p{L})/iu.test(z));
  return i > 0 ? zeilen.slice(0, i) : zeilen;
}

function rundenAus(zeilen: string[]): number | null {
  // Anzahl Runden im Abschnitt: von der ersten bis zur letzten Nummer («Runde 4–6» = 3, nicht 6), weil viele
  // Anleitungen über die Abschnitte weiterzählen. Der Arbeitsmodus zählt ab der ersten Nummer.
  let max = 0;
  let min = Infinity;
  for (const roh of zeilen) {
    const z = teilUndRunde(roh)?.rest ?? roh;
    const m = z.match(RUNDE);
    if (m) {
      max = Math.max(max, Number(m[2] ?? m[1]));
      min = Math.min(min, Number(m[1]));
    }
  }
  if (max) max = max - (Number.isFinite(min) && min > 1 && min <= max ? min - 1 : 0);
  // «… bis du insgesamt 16 Reihen gehäkelt hast» (auch über einen Zeilenumbruch).
  const insgesamt = zeilen.join(" ").match(/insgesamt\s+(\d+)\s+(?:reihen|runden)|(?:a )?total of\s+(\d+)\s+(?:rows|rounds)/i);
  if (insgesamt) max = Math.max(max, Number(insgesamt[1] ?? insgesamt[2]));
  return max >= 2 && max < 10000 ? max : null;
}

/** «Diese 12 Runden insgesamt 3 x stricken», «3-mal wiederholen»: wie oft der ganze Abschnitt gearbeitet wird (P3-04). */
export function malAus(zeilen: string[]): number | null {
  const m = zeilen.join(" ").match(/(?:insgesamt|total|noch)?\s*(\d+)\s*(?:x|×|-?mal)\s+(?:stricken|häkeln|wiederholen|arbeiten|knit|crochet|repeat|work)/i)
    ?? zeilen.join(" ").match(/(?:repeat|wiederhole)[^.\n]{0,40}?\b(\d+)\s*(?:x|×|times|-?mal)\b/i);
  const n = m ? Number(m[1]) : null;
  return n && n > 1 && n < 100 ? n : null;
}

// ── Runden ohne Nummer («6sc into MR», «*inc* x 6 [12]», «Sc in each stitch around [36]») ─────────────────

/** Maschen-Kürzel (englisch und deutsch), auch direkt nach einer Zahl («6sc», «2fM»). */
const MASCHE = /(?:^|[\s*,(\d])(?:sc|inc|dec|hdc|dc|tr|ch|sl ?st|ss|blo|flo|fm|zun|abn|stb|hstb|lm|km)(?=$|[\s*,.)\]\d])/i;
/** Maschenzahl am Zeilenende: «[12]», «(36)», «[36 sts]». */
const ZAEHLUNG = /[[(]\s*\d{1,4}\s*(?:m|st|sts|maschen)?\s*[\])]\s*\.?$/i;
const MAGIC = /\b(?:mr|magic ring|magic circle|fadenring|magischen? ring)\b/i;
/** Überschriften vor der Anleitung, die nicht zur ersten Runde gehören. */
const BLOCK_KOPF_NICHT_ANLEITUNG = /^(?:material|yarn|supplies|you will need|abbreviations|stitches|abkürzungen|notes?|hinweise?|grösse|size|gauge|maschenprobe)\b/i;
/** Ab hier kommt nur noch Blog: Gruss, Kommentare, Werbung. */
const BLOG_SCHLUSS = /^(?:i[’']?d love|happy (?:crocheting|knitting|hooking|making)|feel free to|show \d+ comments?|\d+ comments?|this post (?:may )?contains?|leave a (?:comment|reply)|share this|pin (?:it|this)|related posts?|you (?:may|might) also like|viel spa(?:ss|ß)|ta-?da)/i;
/** Überschrift eines Teils: «Wings – MAKE 2», «Ohren (2x)», «ARMS:». */
const TEIL_KOPF = /\b(?:make|häkle|mache?)\s*\d+\b|[(\s]\d+\s*x\)?$|\(x\s*\d+\)|^\p{Lu}[\p{L} ]{1,30}:$|^[\p{Lu} ]{3,30}$/iu;

function istRundeOhneNummer(z: string): boolean {
  if (z.length > 110 || RUNDE.test(z) || /^[·•]/.test(z) || !MASCHE.test(z)) return false;
  return ZAEHLUNG.test(z) || /^\*[^*]+\*\s*[x×]\s*\d+/.test(z) || (/^\d+\s*\p{L}+\s+(?:into|in)\s+(?:(?:a|the|den|einen)\s+)?/iu.test(z) && MAGIC.test(z));
}

function teilKopf(z: string): { titel: string; mal: number | null } {
  const mal = z.match(/\b(?:make|häkle|mache?)\s*(\d+)\b|(\d+)\s*x\)?$|\(x\s*(\d+)\)/i);
  const titel = z.replace(/\s*[–\-:(]?\s*(?:\b(?:make|häkle|mache?)\s*\d+\b|\(?\d+\s*x\)?$|\(x\s*\d+\))\s*\)?/i, "").replace(/[\s–\-:]+$/, "").trim();
  const n = mal ? Number(mal[1] ?? mal[2] ?? mal[3]) : null;
  return { titel: titel ? titel.charAt(0).toUpperCase() + titel.slice(1).toLowerCase() : "Teil", mal: n && n > 1 && n < 100 ? n : null };
}

/**
 * Anleitung ohne Rundennummern (typisch für Blogs): Rundenzeilen erkennen und nummerieren, gleiche Runden direkt
 * hintereinander zusammenfassen («Rd 7–9»), Teile an einem neuen Magic Ring trennen («Wings – MAKE 2» → 2 ×),
 * Hinweise («Change to black») zwischen den Runden stehen lassen, Blog-Text danach weglassen.
 */
export function anleitungOhneNummern(zeilen: string[]): { vorher: string[]; teile: { titel: string; mal: number | null; text: string; runden: number }[] } | null {
  zeilen = zeilen.reduce<string[]>((aus, z) => {
    if (aus.length && /^\(.*\)$/.test(z) && !istRundeOhneNummer(aus[aus.length - 1])) aus[aus.length - 1] += ` ${z}`;
    else aus.push(z);
    return aus;
  }, []);
  const ist = zeilen.map(istRundeOhneNummer);
  if (ist.filter(Boolean).length < 4) return null;
  const erste = ist.indexOf(true);
  const letzte = ist.lastIndexOf(true);
  let ende = letzte + 1;
  while (ende < zeilen.length && ende <= letzte + 4 && !BLOG_SCHLUSS.test(zeilen[ende])) ende++;
  // Kurze Zeile direkt davor («Using yellow to start», «Mit Garn A») gehört zur ersten Runde.
  const davor = zeilen[erste - 1];
  const start = davor && davor.length <= 60 && !/^[·•*-]|[=]/.test(davor) && !BLOCK_KOPF_NICHT_ANLEITUNG.test(davor) ? erste - 1 : erste;

  // Grenzen zwischen Teilen: jede weitere Runde mit Magic Ring beginnt ein neues Teil.
  type Teil = { titel: string | null; mal: number | null; zeilen: string[] };
  const teile: Teil[] = [{ titel: null, mal: null, zeilen: [] }];
  let letzteRunde = -1;
  for (let i = start; i < ende; i++) {
    if (ist[i] && MAGIC.test(zeilen[i]) && letzteRunde >= 0) {
      const alt = teile[teile.length - 1];
      // Zeilen seit der letzten Runde: bis zur Überschrift gehören sie zum alten Teil, danach zum neuen.
      const seit = alt.zeilen.splice(alt.zeilen.length - (i - letzteRunde - 1));
      const k = seit.findIndex((z) => TEIL_KOPF.test(z) && z.length <= 50);
      const neu: Teil = { titel: null, mal: null, zeilen: [] };
      if (k >= 0) {
        alt.zeilen.push(...seit.slice(0, k));
        Object.assign(neu, teilKopf(seit[k]));
        neu.zeilen.push(...seit.slice(k + 1));
      } else {
        alt.zeilen.push(...seit.slice(0, -1));
        neu.zeilen.push(...seit.slice(-1));
      }
      teile.push(neu);
    }
    teile[teile.length - 1].zeilen.push(zeilen[i]);
    if (ist[i]) letzteRunde = i;
  }

  return {
    vorher: zeilen.slice(0, start),
    teile: teile.map((t, n) => {
      const aus: string[] = [];
      let nr = 0;
      // Gleiche Runde direkt hintereinander: eine Zeile «Rd 7–9».
      let gleich: { von: number; text: string } | null = null;
      const schreiben = () => {
        if (gleich) aus.push(`Rd ${gleich.von}${nr > gleich.von ? `–${nr}` : ""}: ${gleich.text}`);
        gleich = null;
      };
      for (const z of t.zeilen) {
        if (istRundeOhneNummer(z)) {
          nr++;
          if (gleich && gleich.text.toLowerCase() === z.toLowerCase()) continue;
          if (gleich) {
            nr--;
            schreiben();
            nr++;
          }
          gleich = { von: nr, text: z };
        } else {
          schreiben();
          aus.push(z);
        }
      }
      schreiben();
      return { titel: t.titel ?? (n === 0 ? "Hauptteil" : `Teil ${n + 1}`), mal: t.mal, text: aus.join("\n"), runden: nr };
    }),
  };
}

const OBJEKT_WOERTER: [string, RegExp][] = [
  ["Amigurumi", /amigurumi|kuschel(?:tier|freund)|stofftier|plüschtier|figur\b|\blamm\b|\blamb\b|\bschaf\b|sheep|osterhase|hase\b|bunny|teddy|frosch|osterfreund|mini-?freund/i],
  ["Mütze", /mütze|beanie|\bhat\b/i],
  ["Socken", /socke/i],
  ["Schal", /schal\b|\bloop\b|scarf/i],
  ["Pulli", /pulli|pullover|sweater|jumper|cardigan|strickjacke/i],
  ["Decke", /decke\b|blanket/i],
  ["Tasche", /tasche|\bbag\b|beutel/i],
  ["Anderes", /tischset|platzset|untersetzer|tischläufer|topflappen|placemat|coaster/i],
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
  const nadelZeilen: string[] = [];
  // Nach «INFO UND TIPPS»: folgende Blöcke ohne Runden sind Technik-Tipps (Hinweise), bis die Anleitung beginnt.
  let tipps = false;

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
        nadelZeilen.push(...m.nadeln);
        if (m.hinweise.length) info.push(`Hinweis: ${m.hinweise.join(" ")}`);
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
        const fliesstext = b.zeilen.join(" ").replace(/\s+/g, " ");
        if (!description && b.zeilen.length && !istSchritte && inhalt.length <= 600) description = fliesstext;
        // Lange Beschreibung: die ersten Sätze als Kurzbeschreibung, der ganze Text in die Hinweise.
        else if (!description && !istSchritte && fliesstext.length > 600) {
          description = ersteSaetze(fliesstext, 350);
          info.push(`${b.titel}\n${inhalt}`);
        }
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
        if (/infos? und tipps|^tipps?$|^tips$/i.test(b.titel)) tipps = true;
        break;
      case "weg":
        break;
      default: {
        b.zeilen = ohneSchluss(b.zeilen);
        const inhalt = zeilenVerbinden(b.zeilen);
        if (!inhalt) break;
        if (tipps) {
          // Anleitungsbeginn im Block («Los geht’s!» oder «Runde 1») nach längerem Erklärtext: davor Tipp, danach Anleitung.
          const start = b.zeilen.findIndex((z) => /^los geht|^let'?s (?:begin|start)/i.test(z) || /^(?:rd|rde|rnd|runden?|r|reihen?|rows?|rounds?)\.?\s*1(?!\d)/i.test(z));
          const davor = start > 0 ? b.zeilen.slice(0, start).join(" ") : "";
          if (start === -1 && !rundenAus(b.zeilen)) {
            info.push(`${b.titel}\n${inhalt}`);
            break;
          }
          tipps = false;
          if (start > 0 && davor.length >= 200) {
            info.push(`${b.titel}\n${zeilenVerbinden(b.zeilen.slice(0, start))}`);
            const rest = b.zeilen.slice(start);
            for (const t of nachTeilen("Anleitung", rest)) sections.push({ id: `a${sections.length + 1}`, title: kurz(t.titel, 120), text: zeilenVerbinden(t.zeilen), repeats: null, rounds: rundenAus(t.zeilen) });
            break;
          }
        }
        const teile = nachTeilen(b.titel, b.zeilen);
        if (teile.length === 1) sections.push({ id: `a${sections.length + 1}`, title: kurz(b.titel, 120), text: inhalt, repeats: b.mal ?? malAus(b.zeilen), rounds: rundenAus(b.zeilen) });
        else for (const t of teile) sections.push({ id: `a${sections.length + 1}`, title: kurz(t.titel, 120), text: zeilenVerbinden(t.zeilen), repeats: null, rounds: rundenAus(t.zeilen) });
      }
    }
  }

  // Garnangaben (Lauflänge) zu den Garnen aus dem Material legen; Garne nur im GARN-Block kommen dazu.
  for (const a of angaben) {
    const v = vergleich(a.name);
    // Gleiches Garn in mehreren Farben: die Angaben gelten für jede Farbe.
    const treffer = garne.filter((g) => g.g == null && (v.startsWith(vergleich(g.name)) || vergleich(g.name).startsWith(v.split(/hobbii|drops|lana|schachenmayr/)[0] || v)));
    for (const t of treffer) Object.assign(t, { g: a.g, m: a.m });
    if (!treffer.length) garne.push({ name: a.name.replace(/,.*$/, ""), farbe: null, skeins: null, grams: null, g: a.g, m: a.m });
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

  const haupt = nadelnAus(materialText, technique) ?? nadelnAus(text, technique);
  let needles: PatternEingabe["needles"] = haupt;
  if (haupt) {
    // Weitere Nadeln mit anderer Grösse («Häkelnadel 2,5 mm (nur für die Tulpe)») oder anderer Art (Rundstricknadel
    // 4 mm + Nadelspiel 4 mm): eigene Nadeln am Pattern, mit Seillänge und Notiz (Usability-Test P3-03).
    const weitere: NadelAngabe[] = [];
    let hauptZusatz: Pick<NadelAngabe, "cableCm" | "note"> = {};
    for (const z of nadelZeilen) {
      const n = nadelnAus(z, technique);
      if (!n) continue;
      const andereArt = nadelArt(z) !== null && nadelArt(z) !== haupt.type;
      const zusatz = nadelZusatz(z, n.type);
      if (n.min < haupt.min || n.max > haupt.max || andereArt) {
        if (!weitere.some((w) => w.type === n.type && w.min === n.min && w.max === n.max)) weitere.push({ type: n.type, min: n.min, max: n.max, ...zusatz });
      } else if (n.min === haupt.min && n.max === haupt.max && !hauptZusatz.cableCm && !hauptZusatz.note) hauptZusatz = zusatz;
    }
    if (!hauptZusatz.cableCm) {
      const seil = nadelZusatz(materialText, haupt.type).cableCm;
      if (seil) hauptZusatz = { ...hauptZusatz, cableCm: seil };
    }
    needles = { ...haupt, ...hauptZusatz, ...(weitere.length ? { weitere: weitere.slice(0, 6) } : {}) };
  }
  const yarns: PatternGarn[] = garne.slice(0, 12).map((g, i) => {
    const grams = g.grams ?? (g.skeins && g.g ? g.skeins * g.g : null);
    const meters = g.skeins && g.m ? g.skeins * g.m : grams && g.g && g.m ? Math.round((grams / g.g) * g.m) : null;
    const ausLauflaenge = garndickeAusLauflaenge(g.g, g.m);
    const weightClass = ausLauflaenge ?? (garne.length === 1 ? garndickeAusNadel(needles) : null);
    return {
      id: `g${i + 1}`,
      label: `Garn ${"ABCDEFGHIJKL"[i]}`,
      role: kurz(g.name, 60) || null,
      ...(g.farbe ? { color: kurz(g.farbe, 60) } : {}),
      weightClass,
      weightEstimated: weightClass != null,
      grams,
      meters,
      skeins: g.skeins,
      skeinGrams: g.g,
      skeinMeters: g.m,
    };
  });

  // Keine nummerierten Runden gefunden: Runden ohne Nummer suchen (Blogs). Dann ersetzt das die Abschnitte.
  if (!sections.some((a) => a.rounds)) {
    const o = anleitungOhneNummern(text.split("\n").map((z) => z.trim()).filter(Boolean));
    if (o) {
      sections.splice(0, sections.length, ...o.teile.map((t, i) => ({
        id: `a${i + 1}`, title: kurz(t.titel, 120), text: t.text, repeats: t.mal, repeatLabel: t.mal ? "Stück" : null, rounds: t.runden,
      })));
      const punkte = o.vorher.filter((z) => /^[·•]/.test(z)).map((z) => z.replace(/^[·•]\s*/, ""));
      if (punkte.length) info.push(`Vor dem Start\n${punkte.join("\n")}`);
    }
  }

  // Zuerst Titel und Beschreibung, erst dann Hinweise und Text (dort stehen oft Technik-Tipps wie «für Amigurumi»).
  const object = objektAus([grund.title, title, description].filter(Boolean).join(" ")) ?? objektAus(info.join(" ")) ?? objektAus(text.slice(0, 1500));
  const ergebnis: Entwurf = {
    ...grund,
    title,
    technique,
    needles,
    sections: sections.length ? sections : [{ id: "a1", title: "Anleitung", text }],
  };
  if (object) ergebnis.object = object;
  if (!titelGefunden && title) ergebnis.title = title;
  // Werbezeilen in Sternchen («*** Buy the ad-free PDF HERE ***») gehören nicht in die Beschreibung.
  if (description) description = description.replace(/\*{3}[^*]*\*{3}\s*/g, "").trim() || null;
  if (description) ergebnis.description = description;
  if (info.length) ergebnis.info = kurz(info.join("\n\n"), 5000);
  if (yarns.length) ergebnis.yarns = yarns;
  if (materials.length) ergebnis.materials = materials.slice(0, 30);
  return ergebnis;
}

/** Die ersten ganzen Sätze bis etwa `max` Zeichen. */
function ersteSaetze(t: string, max: number): string {
  const saetze = t.match(/[^.!?]+[.!?]+(?:\s|$)/g) ?? [t];
  let aus = "";
  for (const satz of saetze) {
    if (aus && aus.length + satz.length > max) break;
    aus += satz;
  }
  return kurz(aus.trim() || t, max + 100);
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
  // Art aus der Zeile der Nadel («Nadelspiel 3.5 mm»); nur sonst aus dem ganzen Text, und dort nicht schon wegen «Runde».
  const zeile = t.slice(t.lastIndexOf("\n", m!.index ?? 0) + 1).split("\n")[0];
  const typ: NadelTyp = technik === "haekeln" || /häkel|hook|crochet/i.test(m![0]) ? "haekelnadel" : (nadelArt(zeile) ?? (/rundstrick|circular/i.test(t) ? "rundstricknadel" : "stricknadel"));
  return { type: typ, min: n.min, max: n.max };
}

/** Seillänge («40 cm», nur bei Rundstricknadeln) und Notiz in Klammern («(nur für die Blume)») aus einer Nadel-Zeile. */
function nadelZusatz(z: string, typ: NadelTyp): Pick<NadelAngabe, "cableCm" | "note"> {
  const seil = typ === "rundstricknadel" ? z.match(/(\d{2,3})\s*cm\b/i) : null;
  const cm = seil ? Number(seil[1]) : null;
  const klammer = z.match(/\(([^)]*\p{L}[^)]*)\)/u)?.[1].trim();
  const note = klammer && !/^\d+\s*cm$/i.test(klammer) ? kurz(klammer, 60) : null;
  return { ...(cm && cm >= 10 && cm <= 300 ? { cableCm: cm } : {}), ...(note ? { note } : {}) };
}

/** Nadelart aus einer Zeile, oder null, wenn sie nichts dazu sagt. */
function nadelArt(z: string): NadelTyp | null {
  if (/nadelspiel|\bdpns?\b|double.?pointed/i.test(z)) return "nadelspiel";
  if (/rundstrick|circular/i.test(z)) return "rundstricknadel";
  if (/häkel|hook/i.test(z)) return "haekelnadel";
  if (/stricknadel|needle/i.test(z)) return "stricknadel";
  return null;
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

const BENANNT: Record<string, string> = { mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", times: "×", deg: "°" };
const entities = (s: string) =>
  s
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&([a-z]+);/gi, (m, n: string) => BENANNT[n.toLowerCase()] ?? m)
    .replace(/&amp;/g, "&");

/** Vorschaubild einer Webseite (og:image) als https-Adresse, oder null. Wird nur verlinkt, nicht kopiert. */
export function seitenBild(html: string, seite: URL): string | null {
  const roh = meta(html, "og:image") ?? meta(html, "og:image:url") ?? meta(html, "twitter:image");
  if (!roh) return null;
  try {
    const url = new URL(roh, seite);
    if (url.protocol === "http:") url.protocol = "https:";
    return url.protocol === "https:" && url.toString().length <= 1000 ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Titel einer Webseite fürs Pattern: Seitenname am Ende weg («Bee — Hooked by Robin» bei hookedbyrobin.com),
 * Vorsätze wie «How to crochet the» und «Free … Pattern» am Ende weg.
 */
export function seitenTitel(html: string, host: string): string | null {
  const roh = meta(html, "og:title") ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  if (!roh) return null;
  let t = entities(roh).replace(/\s+/g, " ").trim();
  const nurBuchstaben = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
  const teile = t.split(/\s+[—–|·]\s+|\s+-\s+/);
  if (teile.length > 1 && host.replace(/^www\./, "").split(".")[0].length > 3) {
    const h = nurBuchstaben(host.replace(/^www\./, "").split(".")[0]);
    const rest = teile.filter((x) => !(nurBuchstaben(x).includes(h) || h.includes(nurBuchstaben(x))));
    if (rest.length) t = rest.join(" – ");
  }
  t = t
    .replace(/^(?:how to\s+)?(?:crochet|knit|make)\s+(?:(?:a|an|the|this|your)\s+)?/i, "")
    .replace(/\s*[:(\[]?\s*(?:free\s+)?(?:(?:crochet|knitting|knit)\s+)?(?:pattern|anleitung)s?\s*(?:[-–]\s*free)?[)\]]?$/i, "")
    .replace(/[\s–\-|:·]+$/, "")
    .trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : null;
}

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
