import { describe, expect, it } from "vitest";
import daten from "../data/garne-startbestand.json";
import { garndickeAusNadel } from "./garndicke";
import { normalizeGtin } from "./gtin";
import { startbestand } from "./startbestand";

describe("Startbestand der Wolldatenbank", () => {
  it("jeder Eintrag passt zum Schema (keiner fällt still weg)", () => {
    const db = startbestand();
    for (const g of daten.garne) expect(db[g.barcode], g.barcode).toBeDefined();
  });

  it("jeder Strichcode ist eine gültige, normalisierte GTIN und kommt nur einmal vor", () => {
    const codes = daten.garne.map((g) => g.barcode);
    for (const code of codes) expect(normalizeGtin(code), code).toBe(code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("jeder Eintrag hat eine Quelle, Marke, Name und Farbnummer", () => {
    for (const g of daten.garne) {
      expect(g.sourceUrl, g.barcode).toMatch(/^https:\/\//);
      expect(g.brand && g.name && g.colorCode, g.barcode).toBeTruthy();
    }
  });

  it("Faseranteile ergeben 100 %, Garndicke passt zur Nadel", () => {
    for (const g of daten.garne) {
      if (g.fiber.length) expect(g.fiber.reduce((s, f) => s + f.percent, 0), g.barcode).toBe(100);
      expect(g.weightClass, g.barcode).toBe(garndickeAusNadel(g.needleMm));
    }
  });
});
