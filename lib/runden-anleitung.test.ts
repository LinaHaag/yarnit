import { describe, expect, it } from "vitest";
import { eintragFuer, rundenAnleitung, rundenName } from "./runden-anleitung";

const WAL = `Mit Garn A. Rundenbeginn markieren.
Rd 1: 6 fM in den Magic Ring (6)
Rd 2: 6 Zun (12)
Rd 3–7: in jeder Runde 6 Zun (18, 24, 30, 36, 42)
Rd 8–19: 42 fM
die Augen nach Rd 14 einsetzen`;

describe("rundenAnleitung", () => {
  it("teilt in Einleitung und Runden, Bereiche und Folgezeilen inklusive", () => {
    const { einleitung, runden } = rundenAnleitung(WAL);
    expect(einleitung).toBe("Mit Garn A. Rundenbeginn markieren.");
    expect(runden).toEqual([
      { von: 1, bis: 1, text: "6 fM in den Magic Ring (6)" },
      { von: 2, bis: 2, text: "6 Zun (12)" },
      { von: 3, bis: 7, text: "in jeder Runde 6 Zun (18, 24, 30, 36, 42)" },
      { von: 8, bis: 19, text: "42 fM\ndie Augen nach Rd 14 einsetzen" },
    ]);
  });

  it("findet den Eintrag für eine Runde, auch mitten in einem Bereich", () => {
    const { runden } = rundenAnleitung(WAL);
    expect(eintragFuer(runden, 1)?.text).toBe("6 fM in den Magic Ring (6)");
    expect(eintragFuer(runden, 10)?.von).toBe(8);
    expect(eintragFuer(runden, 20)).toBeNull();
  });

  it("kennt verschiedene Schreibweisen", () => {
    const { runden } = rundenAnleitung("Runde 1 - 3: 12 fM\nRow 4. 6 dec\nReihe 5 bis 6 (24): Stb");
    expect(runden.map((r) => [r.von, r.bis, r.text])).toEqual([[1, 3, "12 fM"], [4, 4, "6 dec"], [5, 6, "Stb"]]);
  });

  it("ohne Rundenangaben: alles ist Einleitung", () => {
    expect(rundenAnleitung("Zwei Flossen häkeln und annähen.").runden).toEqual([]);
  });

  it("Runde oder Reihe", () => {
    expect(rundenName(WAL)).toBe("Runde");
    expect(rundenName("Reihe 1: 20 M anschlagen")).toBe("Reihe");
    expect(rundenName("R 1: 20 M")).toBe("Reihe");
  });
});

describe("Hinweise zwischen Runden", () => {
  it("gehören zur nächsten Runde, Abschluss zur letzten", () => {
    const { runden } = rundenAnleitung("Rd 1–2: 30 fM\nFarbwechsel zu Schwarz\nRd 3: 30 fM\nKörper füllen\nRd 4: 6 Abn (6)\nFaden durchziehen.");
    expect(runden[1]).toEqual({ von: 3, bis: 3, text: "30 fM", vorher: "Farbwechsel zu Schwarz" });
    expect(runden[2].vorher).toBe("Körper füllen");
    expect(runden[2].text).toBe("6 Abn (6)\nFaden durchziehen.");
  });
});
