import { describe, expect, it } from "vitest";
import { entwurfAusText, istInterneAdresse, nadelnAus, seitenText, technikAus, youtubeAus, youtubeId } from "./pattern-text";

describe("youtubeId", () => {
  it("erkennt die üblichen Link-Formen", () => {
    expect(youtubeId(new URL("https://www.youtube.com/watch?v=abc123XYZ_-"))).toBe("abc123XYZ_-");
    expect(youtubeId(new URL("https://youtu.be/abc123XYZ_-?t=4"))).toBe("abc123XYZ_-");
    expect(youtubeId(new URL("https://m.youtube.com/shorts/abc123XYZ_-"))).toBe("abc123XYZ_-");
    expect(youtubeId(new URL("https://example.com/watch?v=abc"))).toBeNull();
  });
});

describe("istInterneAdresse", () => {
  it("sperrt lokale und private Adressen", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.1", "172.20.0.1", "169.254.169.254", "0.0.0.0", "::1", "fd00::1", "::ffff:127.0.0.1"])
      expect(istInterneAdresse(ip)).toBe(true);
  });
  it("lässt öffentliche Adressen zu", () => {
    expect(istInterneAdresse("142.250.74.46")).toBe(false);
    expect(istInterneAdresse("2a00:1450:4001::200e")).toBe(false);
  });
});

describe("Technik und Nadeln", () => {
  it("liest Technik und Nadelbereich", () => {
    expect(technikAus("Diese Mütze wird gehäkelt. Häkelnadel 4–5 mm")).toBe("haekeln");
    expect(nadelnAus("Material: Häkelnadel 4–5 mm, Stopfnadel", "haekeln")).toEqual({ type: "haekelnadel", min: 4, max: 5 });
    expect(nadelnAus("Stricknadeln Nr. 3,5 mm", "stricken")).toEqual({ type: "stricknadel", min: 3.5, max: 3.5 });
    expect(nadelnAus("Ein Schal ohne Angaben", null)).toBeNull();
  });
});

describe("entwurfAusText", () => {
  it("macht aus Text eine Anleitung", () => {
    const e = entwurfAusText("Runde 1: 6 feste Maschen in den Magic Ring.\n\n\nRunde 2: jede Masche verdoppeln (12).", { title: "Test" });
    expect(e.sections).toHaveLength(1);
    expect(e.sections![0].text).toContain("Runde 2");
    expect(e.nichtLesbar).toBeUndefined();
  });
  it("meldet zu wenig Text als nicht lesbar", () => {
    expect(entwurfAusText("  Seite 1  ", {}).nichtLesbar).toBeTruthy();
  });
});

describe("Webseiten und YouTube", () => {
  it("nimmt sichtbaren Text ohne Skripte", () => {
    const t = seitenText("<html><body><nav>Menü</nav><main><h1>Mütze</h1><p>R1: 6 fM</p><script>x()</script></main></body></html>");
    expect(t).toContain("Mütze");
    expect(t).not.toContain("x()");
    expect(t).not.toContain("Menü");
  });
  it("liest die Video-Beschreibung", () => {
    const html = '<meta property="og:title" content="Loop stricken"><script>{"shortDescription":"Material:\\nWolle 100 g","lengthSeconds":"1122"}</script>';
    expect(youtubeAus(html)).toMatchObject({ titel: "Loop stricken", beschreibung: "Material:\nWolle 100 g", dauer: 1122 });
  });
});
