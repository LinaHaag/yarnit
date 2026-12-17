import { describe, expect, it } from "vitest";
import { statistik } from "./statistik";
import type { Projekt, StashYarn } from "./typen";

const garn = (t: Partial<StashYarn>): StashYarn => ({
  id: "g", barcode: null, brand: "B", name: "N", colorName: "Grau meliert", colorCode: null, colorHex: null, weightClass: 3, grams: 50, meters: 125,
  fiber: [{ material: "Merino", percent: 100 }], needleMm: null, skeins: 2, dyeLot: null, note: null, photoPath: null, favorite: false, createdAt: "", updatedAt: "", ...t,
});
const projekt = (t: Partial<Projekt>): Projekt => ({
  id: "p", patternId: null, name: "P", status: "laufend", technique: "haekeln", object: null, comment: null, imagePath: null, sourceKind: null,
  sourceUrl: null, sourceName: null, sourceFile: null, sourcePhotos: [], sourceMeta: {}, info: null, yarns: [], needles: null, materials: [],
  sections: [], state: {}, usedGrams: 0, finishedAt: null, createdAt: "2026-03-01T00:00:00Z", updatedAt: "", ...t,
});

describe("statistik", () => {
  it("rechnet Vorrat, Verarbeitet und Lieblinge aus echten Daten", () => {
    const s = statistik(
      [garn({}), garn({ id: "h", skeins: 1, weightClass: 4, colorName: "Salbei" })],
      [projekt({ status: "fertig", usedGrams: 150, yarns: [{ id: "a", label: "A", role: null, weightClass: 3, grams: 150, meters: 420, stashYarnId: null }] }), projekt({ technique: "stricken" }), projekt({})],
    );
    expect(s).toMatchObject({ verarbeitetG: 150, verarbeitetM: 420, fussballfelder: 4, vorratKnaeuel: 3, vorratG: 150, farben: 2, gestartet: 3, abgeschlossen: 1, offen: 2 });
    expect(s.lieblings).toMatchObject({ dicke: "DK", farbe: "Grau", faser: "Merino" });
    expect(s.lieblings.technik?.name).toBe("Häkeln");
  });
  it("kommt ohne Daten aus", () => {
    expect(statistik([], [])).toMatchObject({ verarbeitetG: 0, gestartet: 0, quote: 0, lieblings: { dicke: null, technik: null } });
  });
});
