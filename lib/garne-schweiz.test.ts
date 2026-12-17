import { describe, expect, it } from "vitest";
import schweiz from "../data/garne-schweiz.json";
import startbestandDaten from "../data/garne-startbestand.json";
import { garndickeAusNadel } from "./garndicke";
import { normalizeGtin } from "./gtin";
import { startbestand } from "./startbestand";

describe("Garne aus dem Schweizer Handel (data/garne-schweiz.json)", () => {
  it("jeder Strichcode ist eine gültige, normalisierte GTIN und kommt nur einmal vor", () => {
    const codes = schweiz.garne.map((g) => g.barcode);
    for (const code of codes) expect(normalizeGtin(code), code).toBe(code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(schweiz.anzahl).toBe(codes.length);
  });

  it("jeder Eintrag hat Quelle, Marke und Name; Faser ergibt 100 %, Garndicke passt zur Nadel", () => {
    for (const g of schweiz.garne) {
      expect(g.sourceUrl, g.barcode).toMatch(/^https:\/\/www\.manor\.ch\//);
      expect(g.brand && g.name, g.barcode).toBeTruthy();
      if (g.fiber.length) expect(g.fiber.reduce((s, f) => s + f.percent, 0), g.barcode).toBe(100);
      expect(g.weightClass, g.barcode).toBe(garndickeAusNadel(g.needleMm));
    }
  });

  it("landet vollständig in der Wolldatenbank, ohne den bisherigen Startbestand zu verdrängen", () => {
    const db = startbestand();
    const alle = new Set([...startbestandDaten.garne, ...schweiz.garne].map((g) => g.barcode));
    expect(Object.keys(db)).toHaveLength(alle.size);
    for (const g of startbestandDaten.garne) expect(db[g.barcode].sourceUrl).toBe(g.sourceUrl);
  });
});
