/**
 * Gemeinsame Typen für Material, Zubehör, Patterns und Projekte (Server und Browser).
 * Die Spalten in Supabase stehen in supabase/migrations/0002_lofi_mvp.sql.
 */

export type Faser = { material: string; percent: number };
export type NadelBereich = { min: number; max: number };

/** Ein Garn in einer Farbe im eigenen Material. */
export type StashYarn = {
  id: string;
  barcode: string | null;
  brand: string;
  name: string;
  colorName: string | null;
  colorCode: string | null;
  colorHex: string | null;
  weightClass: number | null;
  grams: number | null;
  meters: number | null;
  fiber: Faser[];
  needleMm: NadelBereich | null;
  skeins: number;
  dyeLot: string | null;
  /** Eigene Notiz, z. B. «Rest von der Mütze» (Spalte aus Migration 0005_garn_notiz_beispiele). */
  note: string | null;
  photoPath: string | null;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
};

/** Felder, die man beim Erfassen oder Bearbeiten eines eigenen Garns schickt. */
export type StashYarnEingabe = Omit<StashYarn, "id" | "photoPath" | "favorite" | "createdAt" | "updatedAt">;

export type Sammlung = { id: string; name: string; yarnIds: string[] };

export const ZUBEHOER_KATEGORIEN = ["haekelnadel", "stricknadel", "rundstricknadel", "nadelspiel", "seil", "sonstiges"] as const;
export type ZubehoerKategorie = (typeof ZUBEHOER_KATEGORIEN)[number];

export const KATEGORIE_NAME: Record<ZubehoerKategorie, string> = {
  haekelnadel: "Häkelnadeln",
  stricknadel: "Stricknadeln",
  rundstricknadel: "Rundstricknadeln",
  nadelspiel: "Nadelspiele",
  seil: "Seile",
  sonstiges: "Sonstiges",
};
/** Einzahl, z. B. für «Häkelnadel 4 mm». */
export const KATEGORIE_EINZAHL: Record<ZubehoerKategorie, string> = {
  haekelnadel: "Häkelnadel",
  stricknadel: "Stricknadel",
  rundstricknadel: "Rundstricknadel",
  nadelspiel: "Nadelspiel",
  seil: "Seil",
  sonstiges: "Sonstiges",
};

export type Variante = { name: string; count: number };

export type Werkzeug = {
  id: string;
  category: ZubehoerKategorie;
  name: string | null;
  sizeMm: number | null;
  cableCm: number | null;
  /** Rundstricknadel mit abnehmbarem Seil (nur Spitzen); zählt auch als normale Stricknadel. */
  modular: boolean;
  count: number;
  variants: Variante[];
  /** Ob die Varianten Farben oder Grössen sind (nur «sonstiges»). */
  variantKind: "farben" | "groessen" | null;
  photoPath: string | null;
};

export type Technik = "haekeln" | "stricken";
export const TECHNIK_NAME: Record<Technik, string> = { haekeln: "Häkeln", stricken: "Stricken" };

export const OBJEKTE = ["Mütze", "Schal", "Pulli", "Socken", "Decke", "Amigurumi", "Accessoire", "Tasche", "Anderes"] as const;

export type QuellenArt = "manuell" | "pdf" | "fotos" | "link" | "video" | "katalog";

/** Garn, das ein Pattern verlangt. weightClass: 0 Lace … 7 Jumbo (siehe lib/garndicke.ts). */
export type PatternGarn = {
  id: string;
  label: string;
  role: string | null;
  /** Farbe laut Pattern («Oatmilk 03»), optional: oft ist die Farbe Geschmackssache. Ohne Farbe zeigt die App nichts dazu. */
  color?: string | null;
  weightClass: number | null;
  /** Dicke wurde aus der Lauflänge geschätzt (nicht selbst gewählt). */
  weightEstimated?: boolean;
  /** Gesamtmenge fürs ganze Pattern. */
  grams: number | null;
  meters: number | null;
  /** Anzahl Knäuel laut Pattern und was auf einem Knäuel ist (z. B. 2 × 50 g = 80 m). */
  skeins?: number | null;
  skeinGrams?: number | null;
  skeinMeters?: number | null;
};

export type NadelTyp = "haekelnadel" | "stricknadel" | "rundstricknadel" | "nadelspiel";
/** Eine Nadel aus dem Pattern; `cableCm`: Seillänge bei Rundstricknadeln, `note`: wofür («nur für die Blume»). */
export type NadelAngabe = { type: NadelTyp; min: number; max: number; cableCm?: number | null; note?: string | null };
/** Haupt-Nadel und weitere Nadeln (z. B. Rundstricknadel 4 mm + Nadelspiel 4 mm, Usability-Test P3-03). */
export type PatternNadeln = NadelAngabe & { weitere?: NadelAngabe[] };

export type WeiteresMaterial = { name: string; count: number | null };

/**
 * Ein Abschnitt der Anleitung. repeats: wie oft (z. B. 6 Squares), rounds: Runden/Reihen pro Wiederholung.
 * Beides optional: ohne Angaben wird der Abschnitt nur abgehakt.
 */
export type Abschnitt = {
  id: string;
  title: string;
  text: string;
  repeats?: number | null;
  repeatLabel?: string | null;
  rounds?: number | null;
};

export type Pattern = {
  id: string;
  /** Beispiel-Pattern aus «Entdecken» (gehört niemandem). */
  katalog: boolean;
  title: string;
  technique: Technik | null;
  object: string | null;
  description: string | null;
  imagePath: string | null;
  sourceKind: QuellenArt;
  sourceUrl: string | null;
  sourceName: string | null;
  sourceFile: string | null;
  sourcePhotos: string[];
  sourceMeta: { seiten?: number; bytes?: number; dauer?: number };
  info: string | null;
  yarns: PatternGarn[];
  needles: PatternNadeln | null;
  materials: WeiteresMaterial[];
  sections: Abschnitt[];
  createdAt: string;
};

/** Was der Pattern-Editor schickt (Erfassen und Bearbeiten). */
export type PatternEingabe = Omit<Pattern, "id" | "katalog" | "createdAt">;

export type Ordner = { id: string; name: string; patternIds: string[] };

/** Fortschritt eines Abschnitts im Projekt. */
export type AbschnittStand = { done?: boolean; repeatsDone?: number; round?: number };

/** Garn im Projekt: aus dem Pattern (oder selbst angelegt), mit dem zugewiesenen eigenen Garn. */
export type ProjektGarn = PatternGarn & { stashYarnId: string | null };

export type ProjektStatus = "laufend" | "fertig";

export type Projekt = {
  id: string;
  patternId: string | null;
  name: string;
  status: ProjektStatus;
  technique: Technik | null;
  object: string | null;
  comment: string | null;
  imagePath: string | null;
  sourceKind: QuellenArt | null;
  sourceUrl: string | null;
  sourceName: string | null;
  sourceFile: string | null;
  sourcePhotos: string[];
  sourceMeta: Pattern["sourceMeta"];
  info: string | null;
  yarns: ProjektGarn[];
  needles: (PatternNadeln & { chosenMm?: number | null }) | null;
  materials: WeiteresMaterial[];
  sections: Abschnitt[];
  state: Record<string, AbschnittStand>;
  usedGrams: number;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Notiz = { id: string; projectId: string; sectionId: string | null; text: string; photoPath: string | null; createdAt: string };

export type Mass = { id: string; name: string; valueCm: number | null; sort: number };

export const STANDARD_MASSE = ["Brust", "Taille", "Hüfte", "Kopf", "Arm", "Fuss"] as const;
