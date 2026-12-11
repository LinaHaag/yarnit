import type { Pattern } from "./typen";

/**
 * Filter & Sortieren der Pattern-Bibliothek (Lo-Fi «05 Patterns – Ordnen & Filtern»).
 * Rein und ohne Datenbank, damit Seite und Filter-Sheet (Anzahl «x Patterns anzeigen») gleich rechnen.
 */
export type PatternFilter = {
  q?: string;
  technik?: "haekeln" | "stricken";
  herkunft?: "gemerkt" | "hochgeladen";
  objekt?: string;
  dicke?: number;
  nadel?: NadelStufe;
  allesDa?: boolean;
  sort?: "neu" | "name";
};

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

/** Liest die Filter aus der Adresse (searchParams). Unbekannte Werte werden ignoriert. */
export function filterAus(sp: Record<string, string | string[] | undefined>): PatternFilter {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const dicke = Number(s("dicke"));
  return {
    q: s("q")?.trim() || undefined,
    technik: s("technik") === "haekeln" || s("technik") === "stricken" ? (s("technik") as "haekeln" | "stricken") : undefined,
    herkunft: s("herkunft") === "gemerkt" || s("herkunft") === "hochgeladen" ? (s("herkunft") as "gemerkt" | "hochgeladen") : undefined,
    objekt: s("objekt")?.slice(0, 40) || undefined,
    dicke: Number.isInteger(dicke) && dicke >= 0 && dicke <= 7 && s("dicke") !== undefined ? dicke : undefined,
    nadel: NADEL_STUFEN.some((n) => n.id === s("nadel")) ? (s("nadel") as NadelStufe) : undefined,
    allesDa: s("allesda") === "1" || undefined,
    sort: s("sort") === "name" ? "name" : undefined,
  };
}

/** Baut die Adresse mit den Filtern (leere weggelassen). */
export function filterAdresse(basis: string, f: PatternFilter & { tab?: string }): string {
  const p = new URLSearchParams();
  if (f.tab) p.set("tab", f.tab);
  if (f.q) p.set("q", f.q);
  if (f.technik) p.set("technik", f.technik);
  if (f.herkunft) p.set("herkunft", f.herkunft);
  if (f.objekt) p.set("objekt", f.objekt);
  if (f.dicke != null) p.set("dicke", String(f.dicke));
  if (f.nadel) p.set("nadel", f.nadel);
  if (f.allesDa) p.set("allesda", "1");
  if (f.sort) p.set("sort", f.sort);
  const q = p.toString();
  return q ? `${basis}?${q}` : basis;
}

export const anzahlFilter = (f: PatternFilter) =>
  [f.technik, f.herkunft, f.objekt, f.dicke, f.nadel, f.allesDa, f.sort].filter((x) => x != null && x !== false).length;

export function filtere<T extends PatternInfo>(liste: T[], f: PatternFilter): T[] {
  const q = f.q?.toLowerCase();
  const stufe = NADEL_STUFEN.find((n) => n.id === f.nadel);
  const treffer = liste.filter(
    (p) =>
      (!q || p.title.toLowerCase().includes(q) || p.object?.toLowerCase().includes(q)) &&
      (!f.technik || p.technique === f.technik) &&
      (!f.herkunft || (f.herkunft === "gemerkt" ? p.gemerkt : !p.katalog)) &&
      (!f.objekt || p.object === f.objekt) &&
      (f.dicke == null || p.yarns.some((y) => y.weightClass === f.dicke)) &&
      (!stufe || (p.needles != null && p.needles.min < stufe.max && p.needles.max >= stufe.min)) &&
      (!f.allesDa || p.allesDa),
  );
  return f.sort === "name"
    ? treffer.sort((a, b) => a.title.localeCompare(b.title, "de"))
    : treffer.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
