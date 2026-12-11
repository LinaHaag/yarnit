import { describe, expect, it } from "vitest";
import { farbeAusName } from "./garnfarbe";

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
