import { describe, expect, it } from "vitest";
import { parseLabelText } from "./parse-label-text";
import { normalizeGtin } from "./gtin";

// So ähnlich sieht Tesseract-Text von echten Banderolen aus: mehrsprachig, unordentlich, Kommas als Dezimalzeichen.
const SOCK = `
Schachenmayr
REGIA 4-fädig
75% Schurwolle 25% Polyamid
75% virgin wool 25% polyamide
100 g ~ 420 m
Nd. 2,5-3 mm
Farbe 02080  Partie 75104
4 012184 210997
`;

const COTTON_DK = `
Paintbox Yarns Cotton DK
100% Cotton
50g / 1.75oz  125m / 137yds
Needle 4mm  Hook 4mm
Shade 401
`;

const YARDS_ONLY = `Lion Brand Wool-Ease Worsted 80% Acrylic 20% Wool 3 oz 197 yds US 8 - 5 mm`;

describe("parseLabelText", () => {
  it("liest eine typische deutsche Sockenwolle", () => {
    const r = parseLabelText(SOCK);
    expect(r.brand).toBe("Schachenmayr");
    expect(r.grams).toBe(100);
    expect(r.meters).toBe(420);
    expect(r.needleMm).toEqual({ min: 2.5, max: 3 });
    expect(r.fiber).toEqual([
      { material: "Schurwolle", percent: 75 },
      { material: "Polyamid", percent: 25 },
    ]);
    expect(r.weightClass).toBe(1);
    expect(r.colorCode).toBe("02080");
    expect(r.dyeLot).toBe("75104");
    expect(r.barcode).toBe("4012184210997");
  });

  it("liest eine englische DK-Baumwolle", () => {
    const r = parseLabelText(COTTON_DK);
    expect(r.brand).toBe("Paintbox");
    expect(r.grams).toBe(50);
    expect(r.meters).toBe(125);
    expect(r.needleMm).toEqual({ min: 4, max: 4 });
    expect(r.fiber).toEqual([{ material: "Baumwolle", percent: 100 }]);
    expect(r.weightClass).toBe(3);
    expect(r.colorCode).toBe("401");
  });

  it("rechnet Unzen und Yards um", () => {
    const r = parseLabelText(YARDS_ONLY);
    expect(r.brand).toBe("Lion Brand");
    expect(r.grams).toBe(85);
    expect(r.meters).toBe(180);
    expect(r.weightClass).toBe(4);
    expect(r.needleMm).toEqual({ min: 5, max: 5 });
  });

  it("erkennt Garnnamen aus unserer eigenen Liste", () => {
    const r = parseLabelText(SOCK, [{ brand: "Schachenmayr", name: "Regia 4-fädig" }]);
    expect(r.name).toBe("Regia 4-fädig");
  });

  it("verwechselt Nadel-mm nicht mit Metern", () => {
    expect(parseLabelText("Nadel 3,5 mm").meters).toBeNull();
  });

  it("gibt bei leerem oder unlesbarem Text nur null zurück", () => {
    const r = parseLabelText("~~ ## ?? ");
    expect(r).toMatchObject({ brand: null, grams: null, meters: null, needleMm: null, barcode: null, fiber: [] });
  });
});

describe("normalizeGtin", () => {
  it("prüft die Prüfziffer", () => {
    expect(normalizeGtin("4012184210997")).toBe("4012184210997");
    expect(normalizeGtin("4012184210998")).toBeNull();
  });
  it("macht aus UPC-A eine EAN-13", () => {
    expect(normalizeGtin("036000291452")).toBe("0036000291452");
  });
});
