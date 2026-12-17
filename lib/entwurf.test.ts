import { beforeEach, describe, expect, it } from "vitest";
import { entwurfLesen, entwurfLoeschen, entwurfSchreiben } from "./entwurf";

// Kleiner Ersatz für localStorage (Tests laufen ohne Browser).
const speicher = new Map<string, string>();
Object.assign(globalThis, {
  window: {
    localStorage: {
      getItem: (k: string) => speicher.get(k) ?? null,
      setItem: (k: string, v: string) => void speicher.set(k, v),
      removeItem: (k: string) => void speicher.delete(k),
    },
  },
});

describe("Entwurf im Browser", () => {
  beforeEach(() => speicher.clear());
  it("liest zurück, was geschrieben wurde, und löscht", () => {
    entwurfSchreiben("k", { name: "Mütze" });
    expect(entwurfLesen("k")).toEqual({ name: "Mütze" });
    entwurfLoeschen("k");
    expect(entwurfLesen("k")).toBeNull();
  });
  it("verfällt nach 7 Tagen", () => {
    entwurfSchreiben("k", 1, 0);
    expect(entwurfLesen("k", 8 * 24 * 60 * 60 * 1000)).toBeNull();
    expect(window.localStorage.getItem("k")).toBeNull();
  });
});
