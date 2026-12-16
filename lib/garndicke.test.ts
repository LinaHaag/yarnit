import { describe, expect, it } from "vitest";
import { garndickeAusLauflaenge, garndickeAusNadel, garnMengeRechnen, parseNadel } from "./garndicke";

describe("parseNadel", () => {
  it("liest eine Zahl", () => expect(parseNadel("3,5")).toEqual({ min: 3.5, max: 3.5 }));
  it("liest einen Bereich mit Strich, Punkt und mm", () => expect(parseNadel("2.5 - 3 mm")).toEqual({ min: 2.5, max: 3 }));
  it("liest «bis» und dreht vertauschte Werte", () => expect(parseNadel("4,5 bis 4")).toEqual({ min: 4, max: 4.5 }));
  it("gibt null bei leer oder Unsinn", () => {
    expect(parseNadel("")).toBeNull();
    expect(parseNadel("abc")).toBeNull();
    expect(parseNadel("1 2 3")).toBeNull();
  });
});

describe("garndickeAusNadel", () => {
  it("Sockenwolle bei 2,5–3 mm", () => expect(garndickeAusNadel({ min: 2.5, max: 3 })).toBe(1));
  it("DK bei 4–4,5 mm", () => expect(garndickeAusNadel({ min: 4, max: 4.5 })).toBe(3));
  it("Aran bei 5 mm", () => expect(garndickeAusNadel({ min: 5, max: 5 })).toBe(4));
  it("Jumbo ab 15 mm", () => expect(garndickeAusNadel({ min: 15, max: 15 })).toBe(7));
  it("null ohne Nadel", () => expect(garndickeAusNadel(null)).toBeNull());
});

describe("garndickeAusLauflaenge", () => {
  it("schätzt die Dicke aus Metern pro 100 g", () => {
    expect(garndickeAusLauflaenge(50, 80)).toBe(4); // 160 m/100 g, Aran
    expect(garndickeAusLauflaenge(50, 160)).toBe(1); // 320 m/100 g, Fingering
    expect(garndickeAusLauflaenge(100, 420)).toBe(1); // Sockenwolle
    expect(garndickeAusLauflaenge(50, 105)).toBe(3); // DK
    expect(garndickeAusLauflaenge(100, 30)).toBe(7);
  });
  it("gibt null ohne beide Angaben", () => {
    expect(garndickeAusLauflaenge(50, null)).toBeNull();
    expect(garndickeAusLauflaenge(null, 80)).toBeNull();
  });
});

describe("garnMengeRechnen", () => {
  const leer = { skeins: null, skeinGrams: null, skeinMeters: null, grams: null, meters: null };
  it("Knäuel × Knäuelgrösse ergibt die Gesamtmenge", () => {
    expect(garnMengeRechnen({ ...leer, skeins: 2, skeinGrams: 50, skeinMeters: 80 }, "skeinMeters")).toMatchObject({ grams: 100, meters: 160 });
  });
  it("Gesamtmenge und Anzahl Knäuel ergeben die Knäuelgrösse", () => {
    expect(garnMengeRechnen({ ...leer, skeins: 2, grams: 100, meters: 160 }, "skeins")).toMatchObject({ skeinGrams: 50, skeinMeters: 80 });
    expect(garnMengeRechnen({ ...leer, skeins: 2, grams: 100 }, "grams")).toMatchObject({ skeinGrams: 50 });
  });
  it("Gesamtmenge und Knäuelgrösse ergeben die Anzahl Knäuel (auf halbe aufgerundet)", () => {
    expect(garnMengeRechnen({ ...leer, skeinGrams: 50, skeinMeters: 80, grams: 120 }, "grams")).toMatchObject({ skeins: 2.5, meters: 200 });
  });
});

describe("garnMengeRechnen mit abgeleiteten Feldern", () => {
  it("rechnet eine abgeleitete Knäuelgrösse beim Hochzählen neu, die Gesamtmenge bleibt", () => {
    const leer = { skeins: null, skeinGrams: null, skeinMeters: null, grams: 25, meters: null };
    const halb = garnMengeRechnen({ ...leer, skeins: 0.5 }, "skeins");
    expect(halb.skeinGrams).toBe(50);
    const eins = garnMengeRechnen({ ...halb, skeins: 1 }, "skeins", new Set(["skeinGrams"]));
    expect(eins).toMatchObject({ skeins: 1, skeinGrams: 25, grams: 25 });
  });
  it("eine selbst eingegebene Knäuelgrösse bleibt", () => {
    const g = garnMengeRechnen({ skeins: 3, skeinGrams: 50, skeinMeters: null, grams: 100, meters: null }, "skeins");
    expect(g).toMatchObject({ skeinGrams: 50, grams: 150 });
  });
});
