/**
 * Feste Regeln der App (Grundsatz: Code rechnet, nicht die KI).
 * Reine Funktionen ohne Datenbank, darum gut testbar (lib/rechnen.test.ts).
 */
import type {
  Abschnitt,
  AbschnittStand,
  NadelBereich,
  PatternGarn,
  NadelAngabe,
  PatternNadeln,
  Projekt,
  StashYarn,
  Technik,
  Werkzeug,
  ZubehoerKategorie,
} from "./typen";

export const zahl = (n: number, stellen = 2) =>
  new Intl.NumberFormat("de-CH", { maximumFractionDigits: stellen }).format(n);

export const mm = (n: NadelBereich | null) =>
  !n ? null : n.min === n.max ? `${zahl(n.min)} mm` : `${zahl(n.min)}–${zahl(n.max)} mm`;

export const gramm = (g: number) => (g >= 1000 ? `${zahl(g / 1000, 1)} kg` : `${zahl(g, 0)} g`);

// ── Material: Gruppen nach Nadelstärke (Lo-Fi «Meine Garne») ───────────────────────────────────────

export const NADEL_GRUPPEN = [
  { id: "duenn", name: "Dünn", nadel: "Nadel bis 3.5 mm", bis: 3.75 },
  { id: "mittel", name: "Mittel", nadel: "Nadel 3.75–4.5 mm", bis: 4.75 },
  { id: "eher-dick", name: "Eher dick", nadel: "Nadel 4.75–5.5 mm", bis: 5.75 },
  { id: "dick", name: "Dick", nadel: "Nadel 6 mm und mehr", bis: Infinity },
] as const;
export const OHNE_NADEL = { id: "ohne", name: "Ohne Nadelangabe", nadel: "Nadelstärke fehlt", bis: NaN } as const;
export type NadelGruppe = (typeof NADEL_GRUPPEN)[number] | typeof OHNE_NADEL;

/** Gruppe eines Garns nach der Mitte seiner Nadelstärke. */
export function nadelGruppe(nadel: NadelBereich | null): NadelGruppe {
  if (!nadel) return OHNE_NADEL;
  const mitte = (nadel.min + nadel.max) / 2;
  return NADEL_GRUPPEN.find((g) => mitte < g.bis) ?? NADEL_GRUPPEN[3];
}

export const metersTotal = (y: Pick<StashYarn, "meters" | "skeins">) => (y.meters ?? 0) * y.skeins;
export const gramsTotal = (y: Pick<StashYarn, "grams" | "skeins">) => (y.grams ?? 0) * y.skeins;

/** Ein Garn (Marke + Name) mit seinen Farben. */
export type GarnSorte = { key: string; brand: string; name: string; farben: StashYarn[] };

export const sortenKey = (y: Pick<StashYarn, "brand" | "name">) => `${y.brand}\u0000${y.name}`.toLowerCase();

/** Gruppen (Dünn … Dick) mit den Garnsorten darin, in der Reihenfolge des Lo-Fi. Leere Gruppen fallen weg. */
export function gruppiereGarne(garne: StashYarn[]) {
  const gruppen = [...NADEL_GRUPPEN, OHNE_NADEL].map((g) => ({ gruppe: g as NadelGruppe, sorten: [] as GarnSorte[] }));
  for (const y of garne) {
    const g = gruppen.find((x) => x.gruppe.id === nadelGruppe(y.needleMm).id)!;
    const key = sortenKey(y);
    let sorte = g.sorten.find((s) => s.key === key);
    if (!sorte) g.sorten.push((sorte = { key, brand: y.brand, name: y.name, farben: [] }));
    sorte.farben.push(y);
  }
  for (const g of gruppen) {
    g.sorten.sort((a, b) => a.name.localeCompare(b.name, "de"));
    for (const s of g.sorten) s.farben.sort((a, b) => b.skeins - a.skeins);
  }
  return gruppen.filter((g) => g.sorten.length > 0);
}

// ── Passt zu / Reicht ───────────────────────────────────────────────────────────────────────────────

export type Treffer = {
  yarn: StashYarn;
  /** Gleiches Garn wie im Pattern (Name), «farbe»: auch gleiche Farbe. Wird zuerst gezeigt. */
  gleich?: "garn" | "farbe" | null;
  /** «reicht»: Meter bekannt und genug. «zu-wenig»: Meter bekannt, zu wenig. «unbekannt»: Pattern nennt keine Meter. */
  menge: "reicht" | "zu-wenig" | "unbekannt";
  /** Fehlende Meter (nur bei «zu-wenig»), geschätzt. */
  fehltMeter: number;
  /** Fehlende Gramm (geschätzt aus Meter pro Gramm des eigenen Garns). */
  fehltGramm: number | null;
};

/**
 * Eigene Garne, die zu einem Garn aus dem Pattern passen: gleiche Garndicke (Stärkeklasse).
 * Menge nur, wenn das Pattern Meter nennt (Schätzung: Lauflänge × Knäuel).
 */
export function passendeGarne(bedarf: Pick<PatternGarn, "weightClass" | "meters"> & Partial<Pick<PatternGarn, "role" | "color" | "grams">>, garne: StashYarn[]): Treffer[] {
  if (bedarf.weightClass == null) return [];
  const passend = garne.filter((y) => y.weightClass === bedarf.weightClass && y.skeins > 0);
  return passend
    .map((yarn): Treffer => {
      const gleich = gleichesGarn(bedarf, yarn);
      // Gleiches Garn und das Pattern nennt Gramm: in Gramm rechnen, damit die Fehlmenge zur Angabe im Pattern passt
      // («100 g» gebraucht, 50 g da: «Fehlen 50 g», Usability-Test P3-11).
      if (gleich && bedarf.grams && yarn.grams) {
        const fehltG = Math.max(0, bedarf.grams - yarn.grams * yarn.skeins);
        const fehltM = yarn.meters ? Math.ceil((fehltG / yarn.grams) * yarn.meters) : 0;
        return { yarn, gleich, menge: fehltG > 0 ? "zu-wenig" : "reicht", fehltMeter: fehltM, fehltGramm: fehltG > 0 ? Math.ceil(fehltG) : null };
      }
      if (!bedarf.meters || !yarn.meters) return { yarn, gleich, menge: "unbekannt", fehltMeter: 0, fehltGramm: null };
      const hat = metersTotal(yarn);
      const fehlt = Math.max(0, bedarf.meters - hat);
      const fehltGramm = fehlt > 0 && yarn.grams ? Math.ceil(((fehlt / yarn.meters) * yarn.grams) / 5) * 5 : null;
      return { yarn, gleich, menge: fehlt > 0 ? "zu-wenig" : "reicht", fehltMeter: Math.ceil(fehlt), fehltGramm };
    })
    .sort((a, b) => rang(a) - rang(b) || gleichRang(a) - gleichRang(b) || metersTotal(b.yarn) - metersTotal(a.yarn));
}
const gleichRang = (t: Treffer) => (t.gleich === "farbe" ? 0 : t.gleich === "garn" ? 1 : 2);

const wort = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Ist das eigene Garn dasselbe wie im Pattern? Name: der Garnname des eigenen Garns (ohne Marke) steht im Namen im
 * Pattern. Farbe (nur wenn das Pattern eine nennt): Farbnummer oder Farbname des eigenen Garns kommt in der Farbe vor.
 */
export function gleichesGarn(bedarf: Partial<Pick<PatternGarn, "role" | "color">>, yarn: Pick<StashYarn, "name" | "colorName" | "colorCode">): "garn" | "farbe" | null {
  const muster = ` ${wort(bedarf.role ?? "")} `;
  const name = wort(yarn.name);
  if (name.length < 3 || !muster.includes(` ${name} `)) return null;
  const farbe = bedarf.color ? ` ${wort(bedarf.color)} ` : "";
  if (!farbe.trim()) return "garn";
  const nummer = yarn.colorCode ? wort(yarn.colorCode).replace(/^0+(?=\d)/, "") : "";
  const nummern = farbe.split(" ").filter(Boolean).map((t) => t.replace(/^0+(?=\d)/, ""));
  if (nummer && nummern.includes(nummer)) return "farbe";
  if (yarn.colorName && wort(yarn.colorName).length >= 3 && farbe.includes(` ${wort(yarn.colorName)} `)) return "farbe";
  return "garn";
}

/** «Friends Cotton 8/8, Oatmilk 03»: Name und (falls vorhanden) Farbe eines Pattern-Garns, für kurze Anzeigen. */
export function garnBezeichnung(g: Pick<PatternGarn, "role" | "color">): string | null {
  return [g.role, g.color].filter(Boolean).join(", ") || null;
}
const rang = (t: Treffer) => (t.menge === "reicht" ? 0 : t.menge === "unbekannt" ? 1 : 2);

/** Welche Zubehör-Kategorien zu einer Technik passen (für «Hast du: 4 mm»). */
export const NADEL_NAME = { haekelnadel: "Häkelnadel", stricknadel: "Stricknadeln", rundstricknadel: "Rundstricknadel", nadelspiel: "Nadelspiel" } as const;

/** Haupt-Nadel und weitere Nadeln des Patterns als eine Liste. */
export function alleNadeln(n: PatternNadeln | null): NadelAngabe[] {
  if (!n) return [];
  const { weitere, ...haupt } = n;
  return [haupt, ...(weitere ?? [])];
}

/** «Rundstricknadel 4 mm, 40 cm», «Häkelnadel 3–3.5 mm». */
export function nadelBezeichnung(n: NadelAngabe): string {
  const mm = `${zahl(n.min)}${n.max !== n.min ? `–${zahl(n.max)}` : ""} mm`;
  return `${NADEL_NAME[n.type]} ${mm}${n.cableCm ? `, ${n.cableCm} cm` : ""}`;
}

export function nadelKategorien(typ: PatternNadeln["type"] | null, technik: Technik | null): ZubehoerKategorie[] {
  if (typ) return typ === "haekelnadel" ? ["haekelnadel"] : [typ];
  return technik === "haekeln" ? ["haekelnadel"] : ["stricknadel", "rundstricknadel", "nadelspiel"];
}

/** Ersatz für Stricknadeln: Nadelspiel und modulare Rundstricknadel (Spitzen ohne Seil) gelten auch als Stricknadel. */
function ersatzFuer(w: Werkzeug, kat: ZubehoerKategorie[]): "Nadelspiel" | "modulare Rundstricknadel" | null {
  if (!kat.includes("stricknadel")) return null;
  if (w.category === "nadelspiel") return "Nadelspiel";
  if (w.category === "rundstricknadel" && w.modular) return "modulare Rundstricknadel";
  return null;
}

/** Zählt eine eigene Nadel für die verlangten Kategorien (direkt oder als Ersatz)? */
export function zaehltAls(w: Werkzeug, kat: ZubehoerKategorie[]): boolean {
  return kat.includes(w.category) || ersatzFuer(w, kat) != null;
}

/** Eigene Nadelgrössen im Bereich des Patterns, aufsteigend. */
export function eigeneNadelnImBereich(nadeln: PatternNadeln | null, technik: Technik | null, zubehoer: Werkzeug[]): number[] {
  if (!nadeln) return [];
  const kat = nadelKategorien(nadeln.type, technik);
  const groessen = zubehoer
    .filter((w) => zaehltAls(w, kat) && w.sizeMm != null && w.count > 0)
    .map((w) => w.sizeMm as number)
    .filter((s) => s >= nadeln.min - 1e-9 && s <= nadeln.max + 1e-9);
  return [...new Set(groessen)].sort((a, b) => a - b);
}

/** «4 mm» oder «4 mm als Nadelspiel» für «Hast du: …»; null, wenn keine Nadel im Bereich. */
export function eigeneNadelnText(nadeln: PatternNadeln | null, technik: Technik | null, zubehoer: Werkzeug[]): string | null {
  if (!nadeln) return null;
  const kat = nadelKategorien(nadeln.type, technik);
  const teile = eigeneNadelnImBereich(nadeln, technik, zubehoer).map((mm) => {
    const passend = zubehoer.filter((w) => w.sizeMm === mm && w.count > 0 && zaehltAls(w, kat));
    if (passend.some((w) => kat.includes(w.category))) return `${zahl(mm)} mm`;
    const ersatz = passend.map((w) => ersatzFuer(w, kat)).find(Boolean);
    return `${zahl(mm)} mm als ${ersatz}`;
  });
  return teile.length ? teile.join(" und ") : null;
}

/** Eigene Nadeln einer Garnsorte («Du hast: 4 und 5 mm»), passend zur Nadelstärke der Banderole. */
export function eigeneNadelnFuerGarn(nadel: NadelBereich | null, zubehoer: Werkzeug[]): number[] {
  if (!nadel) return [];
  const groessen = zubehoer
    .filter((w) => w.category !== "sonstiges" && w.sizeMm != null && w.count > 0)
    .map((w) => w.sizeMm as number)
    .filter((s) => s >= nadel.min - 1e-9 && s <= nadel.max + 1e-9);
  return [...new Set(groessen)].sort((a, b) => a - b);
}

export type Verfuegbarkeit = {
  /** Für jedes Garn des Patterns ein passendes eigenes Garn, das reicht (oder Menge unbekannt), und eine Nadel. */
  allesDa: boolean;
  /**
   * Das erste Garn, das fehlt: gar kein passendes Garn («Fehlt»), zu wenig (geschätzt fehlende Gramm, «300 g fehlen»)
   * oder das Pattern nennt keine Garndicke (dann kann die App nicht suchen).
   */
  fehlt: { label: string; gramm: number | null; art: "kein-garn" | "zu-wenig" | "dicke-fehlt" } | null;
  /** Das Pattern nennt eine Nadel, aber keine eigene passt. */
  nadelFehlt: boolean;
};

export function verfuegbarkeit(
  p: { yarns: PatternGarn[]; needles: PatternNadeln | null; technique: Technik | null },
  garne: StashYarn[],
  zubehoer: Werkzeug[],
): Verfuegbarkeit {
  let fehlt: Verfuegbarkeit["fehlt"] = null;
  let garnOk = p.yarns.length > 0;
  for (const g of p.yarns) {
    const t = passendeGarne(g, garne);
    if (t.some((x) => x.menge !== "zu-wenig")) continue;
    garnOk = false;
    if (!fehlt && g.weightClass == null) {
      // Ohne Dicke im Pattern kann die App gar nicht suchen: nicht «Fehlt» behaupten.
      fehlt = { label: g.label, gramm: null, art: "dicke-fehlt" };
    } else if (!fehlt) {
      const best = t[0];
      fehlt = best ? { label: g.label, gramm: best.fehltGramm ?? (g.grams ?? null), art: "zu-wenig" } : { label: g.label, gramm: g.grams ?? null, art: "kein-garn" };
    }
  }
  // Alle Nadeln zählen, auch die weiteren (Rundstricknadel und Nadelspiel, Usability-Test P3-03).
  const nadelOk = alleNadeln(p.needles).every((n) => eigeneNadelnImBereich(n, p.technique, zubehoer).length > 0);
  return { allesDa: garnOk && nadelOk, fehlt, nadelFehlt: !nadelOk };
}

// ── Projekt: Fortschritt und Zähler ────────────────────────────────────────────────────────────────

const wiederholungen = (a: Abschnitt) => Math.max(1, a.repeats ?? 1);

/** Fortschritt 0–1: abgehakte Abschnitte zählen ganz, angefangene Wiederholungen anteilig. */
export function fortschritt(abschnitte: Abschnitt[], stand: Record<string, AbschnittStand>): number {
  if (abschnitte.length === 0) return 0;
  const summe = abschnitte.reduce((n, a) => {
    const s = stand[a.id];
    if (s?.done) return n + 1;
    return n + Math.min(1, (s?.repeatsDone ?? 0) / wiederholungen(a));
  }, 0);
  return summe / abschnitte.length;
}

export const erledigt = (abschnitte: Abschnitt[], stand: Record<string, AbschnittStand>) =>
  abschnitte.filter((a) => stand[a.id]?.done).length;

/** «Du bist hier»: der erste Abschnitt, der noch nicht abgehakt ist (oder null, wenn alles fertig). */
export function aktuellerAbschnitt(abschnitte: Abschnitt[], stand: Record<string, AbschnittStand>) {
  const i = abschnitte.findIndex((a) => !stand[a.id]?.done);
  return i === -1 ? null : { abschnitt: abschnitte[i], index: i, naechster: abschnitte[i + 1] ?? null };
}

/** Abschnitt abhaken (oder Häkchen wegnehmen). Abhaken setzt Wiederholungen auf voll und den Zähler auf 0. */
export function abhaken(a: Abschnitt, s: AbschnittStand | undefined, done: boolean): AbschnittStand {
  // Haken weg: höchstens alle Wiederholungen ausser der letzten bleiben gezählt, sonst stünde der Fortschritt weiter auf 100 %.
  return done ? { done: true, repeatsDone: wiederholungen(a), round: 0 } : { done: false, repeatsDone: Math.min(s?.repeatsDone ?? 0, wiederholungen(a) - 1), round: s?.round ?? 0 };
}

/** Eine Wiederholung (z. B. ein Square) fertig: Zähler zurück auf 0, nach der letzten ist der Abschnitt abgehakt. */
export function wiederholungFertig(a: Abschnitt, s: AbschnittStand | undefined): AbschnittStand {
  const fertig = Math.min(wiederholungen(a), (s?.repeatsDone ?? 0) + 1);
  return { done: fertig >= wiederholungen(a), repeatsDone: fertig, round: 0 };
}

/** Wiederholungen von Hand setzen (−/+ im Abschnitt). */
export function wiederholungenSetzen(a: Abschnitt, s: AbschnittStand | undefined, anzahl: number): AbschnittStand {
  const max = wiederholungen(a);
  const n = Math.max(0, Math.min(max, Math.round(anzahl)));
  return { done: max > 1 ? n >= max : (s?.done ?? false), repeatsDone: n, round: s?.round ?? 0 };
}

/**
 * Rundenzähler +1 / −1. Ist die Rundenzahl bekannt und erreicht, ist die Wiederholung fertig
 * (Zähler springt auf 0, nach der letzten ist der Abschnitt abgehakt).
 */
export function zaehlen(a: Abschnitt, s: AbschnittStand | undefined, schritt: 1 | -1): AbschnittStand {
  const runde = Math.max(0, (s?.round ?? 0) + schritt);
  if (schritt === 1 && a.rounds && runde >= a.rounds) return wiederholungFertig(a, s);
  return { done: s?.done ?? false, repeatsDone: s?.repeatsDone ?? 0, round: runde };
}

/** Vorschlag zum Abziehen beim Abschliessen: geplante bzw. im Pattern genannte Gramm, in Knäuel umgerechnet. */
export function abzugVorschlag(bedarfGramm: number | null, bedarfMeter: number | null, y: Pick<StashYarn, "grams" | "meters" | "skeins">): number {
  let knaeuel: number | null = null;
  if (bedarfGramm && y.grams) knaeuel = bedarfGramm / y.grams;
  else if (bedarfMeter && y.meters) knaeuel = bedarfMeter / y.meters;
  if (knaeuel == null) return 0;
  // Auf halbe Knäuel aufrunden, nie mehr als vorhanden.
  return Math.min(y.skeins, Math.ceil(knaeuel * 2) / 2);
}

/** Kurze Namen der Garndicke (Klassen 0–7) für Chips und Tags. */
export const DICKE_KURZ = ["Lace", "Fingering", "Sport", "DK", "Aran", "Chunky", "Super Bulky", "Jumbo"] as const;

/** Wo man steht, z. B. «Granny-Square R3, Square 4 von 6». */
export function standText(p: Pick<Projekt, "sections" | "state">): string | null {
  const a = aktuellerAbschnitt(p.sections, p.state);
  if (!a) return p.sections.length ? "Alles abgehakt" : null;
  const s = p.state[a.abschnitt.id];
  const w = Math.max(1, a.abschnitt.repeats ?? 1);
  return w > 1 ? `${a.abschnitt.title}, ${a.abschnitt.repeatLabel || "Wiederholung"} ${Math.min(w, (s?.repeatsDone ?? 0) + 1)} von ${w}` : a.abschnitt.title;
}
