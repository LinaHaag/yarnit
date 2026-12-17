import { describe, expect, it } from "vitest";
import daten from "../data/garnkatalog.json";
import { anzahl, farbnummer, passendZu, suchen } from "./garnkatalog";

describe("Garnkatalog (Garne ohne Strichcode)", () => {
  it("jeder Eintrag passt zum Schema und hat eine eigene Quelle", () => {
    expect(anzahl()).toBe(daten.garne.length);
    expect(new Set(daten.garne.map((g) => g.sourceUrl)).size).toBe(daten.garne.length);
  });

  it("Farbnummern werden vergleichbar", () => {
    expect(farbnummer("0034")).toBe("34");
    expect(farbnummer("197.0034")).toBe("34");
    expect(farbnummer("Col. 34")).toBe("34");
    expect(farbnummer(null)).toBe("");
  });

  it("Freitext findet Marke + Garn + Farbnummer, jedes Wort muss passen", () => {
    const treffer = suchen("lang merino 150 0107");
    expect(treffer.length).toBeGreaterThan(0);
    for (const g of treffer) {
      expect(g.brand).toBe("Lang Yarns");
      expect(g.name).toMatch(/Merino 150/);
    }
    expect(suchen("")).toEqual([]);
    expect(suchen("gibtesnicht xyz")).toEqual([]);
  });

  it("passend zur Banderole: genaue Farbnummer zuerst, sonst alle Farben des Garns", () => {
    const genau = passendZu({ brand: "Lang Yarns", name: "Merino 150", colorCode: "0107" });
    expect(genau.length).toBeGreaterThan(0);
    for (const g of genau) expect(farbnummer(g.colorCode)).toBe("107");
    const alle = passendZu({ brand: "LANG YARNS", name: "merino 150", colorCode: null });
    expect(alle.length).toBeGreaterThan(genau.length);
    expect(passendZu({ brand: null, name: "Merino 150", colorCode: null })).toEqual([]);
  });
});
