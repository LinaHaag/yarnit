import { describe, expect, it } from "vitest";
import {
  gleichesGarn,
  abhaken,
  abzugVorschlag,
  aktuellerAbschnitt,
  eigeneNadelnImBereich,
  eigeneNadelnText,
  fortschritt,
  gruppiereGarne,
  nadelGruppe,
  passendeGarne,
  verfuegbarkeit,
  alleNadeln,
  nadelBezeichnung,
  zaehlen,
} from "./rechnen";
import type { Abschnitt, StashYarn, Werkzeug } from "./typen";

const garn = (x: Partial<StashYarn>): StashYarn => ({
  id: Math.random().toString(36),
  barcode: null, brand: "Drops", name: "Alpaca", colorName: "Grau", colorCode: null, colorHex: null,
  weightClass: 3, grams: 50, meters: 100, fiber: [], needleMm: { min: 4, max: 4 }, skeins: 3,
  dyeLot: null, note: null, photoPath: null, favorite: false, createdAt: "", updatedAt: "", ...x,
});
const nadel = (category: Werkzeug["category"], sizeMm: number, modular = false): Werkzeug => ({
  id: String(sizeMm), category, name: null, sizeMm, cableCm: null, modular, count: 1, variants: [], variantKind: null, photoPath: null,
});

describe("nadelGruppe", () => {
  it("teilt nach der Mitte der Nadelstärke ein", () => {
    expect(nadelGruppe({ min: 2.5, max: 3 }).name).toBe("Dünn");
    expect(nadelGruppe({ min: 3.5, max: 4.5 }).name).toBe("Mittel");
    expect(nadelGruppe({ min: 5, max: 5 }).name).toBe("Eher dick");
    expect(nadelGruppe({ min: 8, max: 8 }).name).toBe("Dick");
    expect(nadelGruppe(null).name).toBe("Ohne Nadelangabe");
  });
});

describe("gruppiereGarne", () => {
  it("fasst Farben einer Garnsorte zusammen", () => {
    const g = gruppiereGarne([garn({ colorName: "Grau" }), garn({ colorName: "Natur", skeins: 5 }), garn({ name: "Kid-Silk", needleMm: { min: 3, max: 3 } })]);
    expect(g.map((x) => x.gruppe.name)).toEqual(["Dünn", "Mittel"]);
    expect(g[1].sorten[0].farben.map((f) => f.colorName)).toEqual(["Natur", "Grau"]);
  });
});

describe("passendeGarne", () => {
  it("rechnet nur mit Metern, wenn das Pattern sie nennt", () => {
    const y = garn({ skeins: 3, meters: 100 });
    expect(passendeGarne({ weightClass: 3, meters: null }, [y])[0].menge).toBe("unbekannt");
    expect(passendeGarne({ weightClass: 3, meters: 250 }, [y])[0].menge).toBe("reicht");
    const zuWenig = passendeGarne({ weightClass: 3, meters: 400 }, [y])[0];
    expect(zuWenig.menge).toBe("zu-wenig");
    expect(zuWenig.fehltMeter).toBe(100);
    expect(zuWenig.fehltGramm).toBe(50);
  });
  it("gleiches Garn mit Gramm im Pattern: Fehlmenge in Gramm (P3-11)", () => {
    const y = garn({ name: "Stone Washed", skeins: 1, grams: 50, meters: 130 });
    const t = passendeGarne({ weightClass: 3, meters: 420, grams: 100, role: "Scheepjes Stone Washed" }, [y])[0];
    expect(t.menge).toBe("zu-wenig");
    expect(t.fehltGramm).toBe(50);
  });
  it("ignoriert andere Garndicken", () => {
    expect(passendeGarne({ weightClass: 5, meters: 100 }, [garn({})])).toEqual([]);
  });
});

describe("verfuegbarkeit", () => {
  const p = { yarns: [{ id: "a", label: "Garn A", role: null, weightClass: 3, grams: 100, meters: 250 }], needles: { type: "haekelnadel" as const, min: 3.5, max: 4.5 }, technique: "haekeln" as const };
  it("alles da mit Garn und Nadel", () => {
    expect(verfuegbarkeit(p, [garn({})], [nadel("haekelnadel", 4)]).allesDa).toBe(true);
  });
  it("nicht alles da ohne passende Nadel", () => {
    expect(verfuegbarkeit(p, [garn({})], [nadel("stricknadel", 4)]).allesDa).toBe(false);
    expect(eigeneNadelnImBereich(p.needles, p.technique, [nadel("haekelnadel", 4), nadel("haekelnadel", 6)])).toEqual([4]);
  });
  it("weitere Nadeln zählen für «Alles da»", () => {
    const mit = { ...p, technique: "stricken" as const, needles: { type: "rundstricknadel" as const, min: 4, max: 4, cableCm: 40, weitere: [{ type: "nadelspiel" as const, min: 4, max: 4 }] } };
    expect(verfuegbarkeit(mit, [garn({})], [nadel("rundstricknadel", 4)]).nadelFehlt).toBe(true);
    expect(verfuegbarkeit(mit, [garn({})], [nadel("rundstricknadel", 4), nadel("nadelspiel", 4)]).nadelFehlt).toBe(false);
    expect(nadelBezeichnung(mit.needles)).toBe("Rundstricknadel 4 mm, 40 cm");
    expect(alleNadeln(mit.needles).map(nadelBezeichnung)).toEqual(["Rundstricknadel 4 mm, 40 cm", "Nadelspiel 4 mm"]);
  });
  it("sagt, wie viel fehlt", () => {
    const v = verfuegbarkeit(p, [garn({ skeins: 1 })], [nadel("haekelnadel", 4)]);
    expect(v.allesDa).toBe(false);
    expect(v.fehlt).toEqual({ label: "Garn A", gramm: 75, art: "zu-wenig" });
  });
  it("sagt nicht «Fehlt», wenn das Pattern keine Garndicke hat", () => {
    const ohneDicke = { ...p, yarns: [{ ...p.yarns[0], weightClass: null }] };
    expect(verfuegbarkeit(ohneDicke, [garn({})], [nadel("haekelnadel", 4)]).fehlt).toEqual({ label: "Garn A", gramm: null, art: "dicke-fehlt" });
  });
  it("sagt «Fehlt», wenn gar kein passendes Garn da ist", () => {
    const v = verfuegbarkeit(p, [], [nadel("haekelnadel", 4)]);
    expect(v.fehlt).toEqual({ label: "Garn A", gramm: 100, art: "kein-garn" });
  });
});

describe("Nadelspiel und modulare Rundstricknadel als Stricknadel", () => {
  const strick = { type: "stricknadel" as const, min: 4, max: 4.5 };
  it("zählt Nadelspiel und modulare Rundstricknadel", () => {
    expect(eigeneNadelnImBereich(strick, "stricken", [nadel("nadelspiel", 4)])).toEqual([4]);
    expect(eigeneNadelnImBereich(strick, "stricken", [nadel("rundstricknadel", 4.5, true)])).toEqual([4.5]);
  });
  it("zählt Rundstricknadel mit festem Seil nicht", () => {
    expect(eigeneNadelnImBereich(strick, "stricken", [nadel("rundstricknadel", 4)])).toEqual([]);
  });
  it("sagt, als was die Nadel zählt", () => {
    expect(eigeneNadelnText(strick, "stricken", [nadel("nadelspiel", 4), nadel("stricknadel", 4.5)])).toBe("4 mm als Nadelspiel und 4.5 mm");
    expect(eigeneNadelnText(strick, "stricken", [nadel("stricknadel", 4), nadel("nadelspiel", 4)])).toBe("4 mm");
    expect(eigeneNadelnText(strick, "stricken", [])).toBeNull();
  });
  it("Häkelnadel bleibt Häkelnadel", () => {
    expect(eigeneNadelnImBereich({ type: "haekelnadel", min: 4, max: 4 }, "haekeln", [nadel("nadelspiel", 4)])).toEqual([]);
  });
});

describe("Fortschritt und Zähler", () => {
  const abschnitte: Abschnitt[] = [
    { id: "a", title: "R1", text: "", repeats: 6, rounds: 2 },
    { id: "b", title: "Zusammensetzen", text: "" },
  ];
  it("zählt Wiederholungen anteilig", () => {
    expect(fortschritt(abschnitte, { a: { repeatsDone: 3 } })).toBeCloseTo(0.25);
    expect(fortschritt(abschnitte, { a: { done: true } })).toBe(0.5);
  });
  it("Zähler springt nach der letzten Runde auf 0 und zählt die Wiederholung", () => {
    let s = zaehlen(abschnitte[0], undefined, 1);
    expect(s.round).toBe(1);
    s = zaehlen(abschnitte[0], s, 1);
    expect(s).toEqual({ done: false, repeatsDone: 1, round: 0 });
  });
  it("hakt nach der letzten Wiederholung ab", () => {
    const s = zaehlen(abschnitte[0], { repeatsDone: 5, round: 1 }, 1);
    expect(s.done).toBe(true);
    expect(aktuellerAbschnitt(abschnitte, { a: s })?.abschnitt.id).toBe("b");
  });
  it("Abhaken geht auch ohne Zählen", () => {
    expect(abhaken(abschnitte[1], undefined, true).done).toBe(true);
    expect(aktuellerAbschnitt(abschnitte, { a: { done: true }, b: { done: true } })).toBeNull();
  });
  it("Haken weg senkt den Fortschritt wieder", () => {
    const an = abhaken(abschnitte[1], undefined, true);
    const weg = abhaken(abschnitte[1], an, false);
    expect(fortschritt([abschnitte[1]], { [abschnitte[1].id]: weg })).toBeLessThan(1);
  });
});

describe("abzugVorschlag", () => {
  it("rechnet Gramm in Knäuel um, aufgerundet auf halbe", () => {
    expect(abzugVorschlag(120, null, { grams: 50, meters: 100, skeins: 4 })).toBe(2.5);
    expect(abzugVorschlag(null, 250, { grams: 50, meters: 100, skeins: 4 })).toBe(2.5);
    expect(abzugVorschlag(500, null, { grams: 50, meters: 100, skeins: 4 })).toBe(4);
  });
});

describe("gleichesGarn", () => {
  const y = { name: "Friends Cotton 8/8", colorName: "Oatmilk", colorCode: "03" };
  it("gleiche Farbe über Nummer oder Name", () => {
    expect(gleichesGarn({ role: "Friends Cotton 8/8", color: "Oatmilk (03)" }, y)).toBe("farbe");
    expect(gleichesGarn({ role: "Friends Cotton 8/8", color: "Oatmilk" }, { ...y, colorCode: null })).toBe("farbe");
  });
  it("gleiches Garn, andere oder keine Farbe", () => {
    expect(gleichesGarn({ role: "Friends Cotton 8/8", color: "Cognac (17)" }, y)).toBe("garn");
    expect(gleichesGarn({ role: "Friends Cotton 8/8", color: null }, y)).toBe("garn");
  });
  it("anderes Garn", () => {
    expect(gleichesGarn({ role: "Bouclé", color: "Rose 09" }, y)).toBeNull();
    expect(gleichesGarn({ role: "Friends Cotton 8/6" }, y)).toBeNull();
  });
});
