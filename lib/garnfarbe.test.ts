import { describe, expect, it } from "vitest";
import { farbeAusName, farbfamilie, farbfamilieAusWort } from "./garnfarbe";

describe("farbeAusName", () => {
  it("Signal Red ist rot", () => expect(farbeAusName("Signal Red")).toBe("#d0343c"));
  it("Salbei ist salbeigrün", () => expect(farbeAusName("Salbei")).toBe("#9db39a"));
  it("Umlaute: Türkis", () => expect(farbeAusName("Türkis")).toBe("#3cc0c4"));
  it("hell macht heller", () => expect(farbeAusName("Hellblau")).not.toBe(farbeAusName("Blau")));
  it("dunkel macht dunkler", () => expect(farbeAusName("Dark Green")).not.toBe(farbeAusName("Green")));
  it("das hintere Wort zählt", () => expect(farbeAusName("Rosa-Grau")).toBe("#9a9ea6"));
  it("null ohne Farbwort", () => {
    expect(farbeAusName("Beispiel")).toBeNull();
    expect(farbeAusName(null)).toBeNull();
  });
});

describe("farbfamilie", () => {
  it("Light Blue und blau sind dieselbe Familie", () => expect(farbfamilieAusWort("blau")).toBe(farbfamilie(farbeAusName("Light Blue"))));
  it("Grundfarben", () => {
    expect(farbfamilie("#d0343c")).toBe("rot");
    expect(farbfamilie("#5aa25a")).toBe("grün");
    expect(farbfamilie("#9a9ea6")).toBe("grau");
    expect(farbfamilie("#f6d046")).toBe("gelb");
    expect(farbfamilie("#c3a6dc")).toBe("lila");
  });
  it("kein Farbwort: null", () => expect(farbfamilieAusWort("merino")).toBeNull());
});
