import { describe, expect, it } from "vitest";
import { garndickeAusNadel, parseNadel } from "./garndicke";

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
