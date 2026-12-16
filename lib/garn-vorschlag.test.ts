import { describe, expect, it } from "vitest";
import { ausDatenbankUebernehmen, garnAusDatenbank, garnNameKern } from "./garn-vorschlag";
import type { YarnLine } from "./yarn-schema";

const linie = (brand: string, name: string, grams: number | null, meters: number | null): YarnLine =>
  ({ brand, name, grams, meters, weightClass: 1, fiber: [], needleMm: null }) as YarnLine;

const DB = [linie("DROPS", "Alpaca", 50, 167), linie("Hobbii", "Alpaca Silk", 25, 200), linie("Lana Grossa", "Cool Wool", 50, 160), linie("Schachenmayr", "Cool Wool", 50, 125), linie("X", "Leer", null, null)];

describe("garnAusDatenbank", () => {
  it("entfernt Farbe und Zusätze", () => {
    expect(garnNameKern("Alpaca Silk, Fb. 22")).toBe("alpaca silk");
    expect(garnNameKern("Kid Silk Farbe 13")).toBe("kid silk");
  });
  it("findet gleichen Namen, auch mit Marke", () => {
    expect(garnAusDatenbank("Alpaca Silk, Fb. 22", DB)?.meters).toBe(200);
    expect(garnAusDatenbank("DROPS Alpaca", DB)?.meters).toBe(167);
  });
  it("kein Treffer bei nur teilweise gleichem Namen", () => {
    expect(garnAusDatenbank("Alpaca Merino", DB)).toBeNull();
    expect(garnAusDatenbank("Kid Silk", DB)).toBeNull();
  });
  it("mehrdeutig ohne Marke: kein Vorschlag, mit Marke schon", () => {
    expect(garnAusDatenbank("Cool Wool", DB)).toBeNull();
    expect(garnAusDatenbank("Lana Grossa Cool Wool", DB)?.meters).toBe(160);
  });
  it("ohne Gramm oder Meter kein Vorschlag", () => {
    expect(garnAusDatenbank("Leer", DB)).toBeNull();
    expect(garnAusDatenbank(null, DB)).toBeNull();
  });
});

describe("ausDatenbankUebernehmen", () => {
  const l = linie("Hobbii", "Alpaca Silk", 25, 200);
  it("rechnet Meter aus den Gramm im Pattern", () => {
    expect(ausDatenbankUebernehmen({ grams: 30, meters: null, weightClass: null }, l)).toEqual({ skeins: 1.5, skeinGrams: 25, skeinMeters: 200, grams: 30, meters: 240, weightClass: 1, weightEstimated: false });
  });
  it("rechnet aus der Anzahl Knäuel", () => {
    expect(ausDatenbankUebernehmen({ skeins: 2, grams: null, meters: null, weightClass: 3 }, l)).toEqual({ skeins: 2, skeinGrams: 25, skeinMeters: 200, grams: 50, meters: 400 });
  });
});

describe("ausDatenbankUebernehmen mit Gramm und Knäueln", () => {
  it("Gramm gehen vor, die Knäuel passen sich an", () => {
    const l = linie("DROPS", "Alpaca", 50, 167);
    expect(ausDatenbankUebernehmen({ skeins: 1, grams: 25, meters: null, weightClass: null }, l)).toMatchObject({ skeins: 0.5, grams: 25, meters: 84 });
  });
});
