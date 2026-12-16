import { OBJEKTE, type Pattern } from "./typen";

/** Garndicken 0 Lace … 7 Jumbo (siehe lib/garndicke.ts). */
const DICKEN = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Filter & Sortieren der Pattern-Bibliothek (Lo-Fi «05 Patterns – Ordnen & Filtern»).
 * Rein und ohne Datenbank, damit Seite und Filter-Sheet (Anzahl «x Patterns anzeigen») gleich rechnen.
 */
export type PatternFilter = {
  q?: string;
  /** Pro Kategorie die gewählten Werte; fehlt die Kategorie, sind alle aktiv (Standard). */
  technik?: Technik[];
  herkunft?: Herkunft[];
  objekt?: string[];
  dicke?: number[];
  nadel?: NadelStufe[];
  allesDa?: boolean;
  sort?: "neu" | "name";
};

export const TECHNIKEN = ["haekeln", "stricken"] as const;
export type Technik = (typeof TECHNIKEN)[number];
export const HERKUENFTE = ["gemerkt", "hochgeladen"] as const;
export type Herkunft = (typeof HERKUENFTE)[number];

export const NADEL_STUFEN = [
  { id: "2-3", label: "2–3 mm", min: 0, max: 3.25 },
  { id: "3.5-4.5", label: "3,5–4,5 mm", min: 3.25, max: 4.75 },
  { id: "5-6", label: "5–6 mm", min: 4.75, max: 6.75 },
  { id: "7+", label: "ab 7 mm", min: 6.75, max: 99 },
] as const;
export type NadelStufe = (typeof NADEL_STUFEN)[number]["id"];

export type PatternInfo = Pick<Pattern, "id" | "title" | "technique" | "object" | "katalog" | "yarns" | "needles" | "createdAt"> & {
  gemerkt: boolean;
  allesDa: boolean;
};

/** Gewählte Werte einer Kategorie normalisieren: alle gewählt (oder nichts Gültiges in der Adresse) → undefined. */
function auswahl<T>(werte: T[], alle: readonly T[]): T[] | undefined {
  const gueltig = alle.filter((x) => werte.includes(x));
  return gueltig.length === 0 || gueltig.length === alle.length ? undefined : gueltig;
}

/**
 * Wählt in einer Kategorie einen Wert an oder ab. Standard ist «Alle» (undefined); wer einen Wert wählt, schaltet
 * «Alle» ab. Ist nichts mehr gewählt (oder alles), gilt wieder «Alle».
 */
export function umschalten<T>(aktuell: T[] | undefined, wert: T, alle: readonly T[]): T[] | undefined {
  const an = aktuell ?? [];
  const neu = an.includes(wert) ? an.filter((x) => x !== wert) : [...an, wert];
  return auswahl(neu, alle);
}

/** Liest die Filter aus der Adresse (searchParams), mehrere Werte mit Komma. Unbekannte Werte werden ignoriert. */
export function filterAus(sp: Record<string, string | string[] | undefined>): PatternFilter {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const liste = (k: string) => (s(k) ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const objekte = liste("objekt").map((o) => o.slice(0, 40));
  return {
    q: s("q")?.trim() || undefined,
    technik: auswahl(liste("technik") as Technik[], TECHNIKEN),
    herkunft: auswahl(liste("herkunft") as Herkunft[], HERKUENFTE),
    objekt: objekte.length ? auswahl(objekte, OBJEKTE as readonly string[]) : undefined,
    dicke: auswahl(liste("dicke").map(Number), DICKEN),
    nadel: auswahl(liste("nadel") as NadelStufe[], NADEL_STUFEN.map((n) => n.id)),
    allesDa: s("allesda") === "1" || undefined,
    sort: s("sort") === "name" ? "name" : undefined,
  };
}

/** Baut die Adresse mit den Filtern (Kategorien mit allen Werten weggelassen). */
export function filterAdresse(basis: string, f: PatternFilter & { tab?: string }): string {
  const p = new URLSearchParams();
  const setze = (k: string, v: (string | number)[] | undefined) => v && v.length && p.set(k, v.join(","));
  if (f.tab) p.set("tab", f.tab);
  if (f.q) p.set("q", f.q);
  setze("technik", f.technik);
  setze("herkunft", f.herkunft);
  setze("objekt", f.objekt);
  setze("dicke", f.dicke);
  setze("nadel", f.nadel);
  if (f.allesDa) p.set("allesda", "1");
  if (f.sort) p.set("sort", f.sort);
  const q = p.toString();
  return q ? `${basis}?${q}` : basis;
}

/** Anzahl eingeschränkter Kategorien (für den Filter-Knopf). */
export const anzahlFilter = (f: PatternFilter) =>
  [f.technik, f.herkunft, f.objekt, f.dicke, f.nadel].filter((x) => x != null).length + (f.allesDa ? 1 : 0) + (f.sort ? 1 : 0);

export function filtere<T extends PatternInfo>(liste: T[], f: PatternFilter): T[] {
  const q = f.q?.toLowerCase();
  const stufen = f.nadel ? NADEL_STUFEN.filter((n) => f.nadel!.includes(n.id)) : null;
  const treffer = liste.filter(
    (p) =>
      (!q || p.title.toLowerCase().includes(q) || p.object?.toLowerCase().includes(q)) &&
      (!f.technik || (p.technique != null && f.technik.includes(p.technique))) &&
      (!f.herkunft || (f.herkunft.includes("gemerkt") && p.gemerkt) || (f.herkunft.includes("hochgeladen") && !p.katalog)) &&
      (!f.objekt || (p.object != null && f.objekt.includes(p.object))) &&
      (!f.dicke || p.yarns.some((y) => y.weightClass != null && f.dicke!.includes(y.weightClass))) &&
      (!stufen || (p.needles != null && stufen.some((s) => p.needles!.min < s.max && p.needles!.max >= s.min))) &&
      (!f.allesDa || p.allesDa),
  );
  return f.sort === "name"
    ? treffer.sort((a, b) => a.title.localeCompare(b.title, "de"))
    : treffer.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
