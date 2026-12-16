import { describe, expect, it } from "vitest";
import { HOECHSTENS, LEER, rueckgaengig, weiterzaehlen, zaehlerLesen, zuruecksetzen } from "./home-zaehler";

describe("Rundenzähler auf Home", () => {
  it("zählt hoch und runter, nie unter 0 oder über die Grenze", () => {
    expect(weiterzaehlen(LEER, 1).runden).toBe(1);
    expect(weiterzaehlen(LEER, -1).runden).toBe(0);
    expect(weiterzaehlen({ runden: HOECHSTENS, vorher: null }, 1).runden).toBe(HOECHSTENS);
  });
  it("lässt sich zurücksetzen und das Zurücksetzen rückgängig machen", () => {
    const leer = zuruecksetzen({ runden: 48, vorher: null });
    expect(leer).toEqual({ runden: 0, vorher: 48 });
    expect(rueckgaengig(leer)).toEqual({ runden: 48, vorher: null });
    expect(weiterzaehlen(leer, 1)).toEqual({ runden: 1, vorher: null });
  });
  it("liest Gespeichertes und ignoriert Unbrauchbares", () => {
    expect(zaehlerLesen('{"runden":12,"vorher":null}').runden).toBe(12);
    for (const t of [null, "", "kaputt", "5", '{"runden":-3}', '{"runden":"7"}']) expect(zaehlerLesen(t)).toEqual(LEER);
  });
});
