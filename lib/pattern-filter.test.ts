import { describe, expect, it } from "vitest";
import { filterAdresse, filterAus, filtere, umschalten, type PatternInfo } from "./pattern-filter";

const p = (id: string, teil: Partial<PatternInfo>): PatternInfo => ({
  id, title: id, technique: "haekeln", object: "Mütze", katalog: true, yarns: [], needles: null, createdAt: `2026-12-0${id.length}`,
  gemerkt: false, allesDa: false, ...teil,
});

describe("Pattern-Filter", () => {
  const liste = [
    p("a", { technique: "stricken", object: "Schal", needles: { type: "stricknadel", min: 5, max: 6 } }),
    p("bb", { gemerkt: true, yarns: [{ id: "a", label: "A", role: null, weightClass: 3, grams: 100, meters: 250 }], needles: { type: "haekelnadel", min: 3.5, max: 4.5 } }),
    p("ccc", { katalog: false, allesDa: true }),
  ];
  it("filtert nach Technik, Herkunft, Dicke, Nadel und «Alles da»", () => {
    expect(filtere(liste, { technik: ["stricken"] }).map((x) => x.id)).toEqual(["a"]);
    expect(filtere(liste, { herkunft: ["gemerkt"] }).map((x) => x.id)).toEqual(["bb"]);
    expect(filtere(liste, { herkunft: ["hochgeladen"] }).map((x) => x.id)).toEqual(["ccc"]);
    expect(filtere(liste, { dicke: [3] }).map((x) => x.id)).toEqual(["bb"]);
    expect(filtere(liste, { nadel: ["3.5-4.5"] }).map((x) => x.id)).toEqual(["bb"]);
    expect(filtere(liste, { allesDa: true }).map((x) => x.id)).toEqual(["ccc"]);
  });
  it("mehrere Werte pro Kategorie", () => {
    expect(filtere(liste, { objekt: ["Schal", "Mütze"] }).map((x) => x.id)).toEqual(["ccc", "bb", "a"]);
    expect(filtere(liste, { nadel: ["2-3", "5-6"] }).map((x) => x.id)).toEqual(["a"]);
  });
  it("Standard «Alle»; ein Wert schaltet «Alle» ab, keiner (oder alle) wieder an", () => {
    const o = ["Mütze", "Schal", "Pulli"];
    expect(umschalten(undefined, "Schal", o)).toEqual(["Schal"]);
    expect(umschalten(["Schal"], "Mütze", o)).toEqual(["Mütze", "Schal"]);
    expect(umschalten(["Schal"], "Schal", o)).toBeUndefined();
    expect(umschalten(["Mütze", "Schal"], "Pulli", o)).toBeUndefined();
  });
  it("sortiert neueste zuerst oder nach Name", () => {
    expect(filtere(liste, {}).map((x) => x.id)).toEqual(["ccc", "bb", "a"]);
    expect(filtere(liste, { sort: "name" }).map((x) => x.id)).toEqual(["a", "bb", "ccc"]);
  });
  it("liest und schreibt die Adresse", () => {
    const f = filterAus({ technik: "stricken", dicke: "0,3", nadel: "7+", allesda: "1", sort: "x", objekt: "Schal,Mütze" });
    expect(f).toMatchObject({ technik: ["stricken"], dicke: [0, 3], nadel: ["7+"], allesDa: true, objekt: ["Mütze", "Schal"] });
    expect(f.sort).toBeUndefined();
    expect(filterAus({ technik: "haekeln,stricken" }).technik).toBeUndefined();
    expect(filterAdresse("/patterns", { ...f, tab: "entdecken" })).toBe("/patterns?tab=entdecken&technik=stricken&objekt=M%C3%BCtze%2CSchal&dicke=0%2C3&nadel=7%2B&allesda=1");
  });
});
