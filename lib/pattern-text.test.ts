import { describe, expect, it } from "vitest";
import { entwurfAusText, istInterneAdresse, istUeberschrift, lauflaengeAus, nadelnAus, nichtssagend, verbrauchAus, seitenText, technikAus, youtubeAus, youtubeId } from "./pattern-text";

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

/** Aufbau wie ein typisches Shop-PDF (eigener Beispieltext): Titelseite, Material, Garn, Abkürzungen, Teile. */
const BEISPIEL = `HÄKELANLEITUNG
Olli die Eule
Design: Erika Muster | Beispiel Design
Olli die Eule | Nr. 1 | © Beispiel 2026 | 1
MATERIAL
Wollgarn Weich
3 Knäuel Farbe Moosgrün (12)
Baumwolle Fein
1 Knäuel Farbe Weiss (01)
Häkelnadel 4 mm
Füllwatte
2 Sicherheitsaugen 8 mm
GARN
Wollgarn Weich, Beispiel
100 % Wolle
50 g = 100 m
Baumwolle Fein, Beispiel
100 % Baumwolle
50 g = 170 m
GRÖSSE
Einheitsgrösse
INFORMATION ZUR ANLEITUNG
Olli ist ein kleiner Kuschelfreund
für Anfänger.
FRAGEN
Schreib uns.
ABKÜRZUNGEN
fM = feste Masche(n)
MR = Magischer Ring
KÖRPER
Rd 1: 6 fM in einen MR (6)
Rd 2: *2 fM in eine M* (12)
Rd 3-10 (8 Runden): 1 fM in jede M (12)
Den Körper ausstopfen, dabei gut
formen.
FLÜGEL x 2
Rd 1: 6 fM in einen MR (6)
Rd 2-4: 1 fM in jede M (6)
Olli die Eule | Nr. 1 | © Beispiel 2026 | 2`;

describe("entwurfAusText mit Überschriften", () => {
  const e = entwurfAusText(BEISPIEL, { title: "datei" });
  it("liest Titel, Technik, Objekt und Kurzbeschreibung", () => {
    expect(e).toMatchObject({ title: "Olli die Eule", technique: "haekeln", object: "Amigurumi", description: "Olli ist ein kleiner Kuschelfreund für Anfänger." });
  });
  it("macht pro Teil einen Abschnitt mit Wiederholungen und Runden", () => {
    expect(e.sections!.map((a) => [a.title, a.repeats, a.rounds])).toEqual([["Körper", null, 10], ["Flügel", 2, 4]]);
    expect(e.sections![0].text).toContain("Den Körper ausstopfen, dabei gut formen.");
    expect(e.sections![1].text).not.toContain("©");
  });
  it("liest Garne mit Knäueln, Lauflänge und geschätzter Dicke", () => {
    expect(e.yarns).toEqual([
      { id: "g1", label: "Garn A", role: "Wollgarn Weich, Moosgrün (12)", weightClass: 3, weightEstimated: true, grams: 150, meters: 300, skeins: 3, skeinGrams: 50, skeinMeters: 100 },
      { id: "g2", label: "Garn B", role: "Baumwolle Fein, Weiss (01)", weightClass: 1, weightEstimated: true, grams: 50, meters: 170, skeins: 1, skeinGrams: 50, skeinMeters: 170 },
    ]);
  });
  it("liest Nadel und weiteres Material", () => {
    expect(e.needles).toEqual({ type: "haekelnadel", min: 4, max: 4 });
    expect(e.materials).toEqual([{ name: "Füllwatte", count: null }, { name: "Sicherheitsaugen 8 mm", count: 2 }]);
  });
  it("sammelt Abkürzungen und Hinweise, lässt Shop-Blöcke weg", () => {
    expect(e.info).toContain("Design: Erika Muster");
    expect(e.info).toContain("Grösse: Einheitsgrösse");
    expect(e.info).toContain("Abkürzungen\nfM = feste Masche(n)");
    expect(e.info).not.toContain("Schreib uns");
  });
});

/** Älterer Shop-Aufbau (eigener Beispieltext): Überschriften mit Doppelpunkt, Grössen in Klammern, Kennung am Seitenende. */
const ALT = `Beispielshop - Copyright © 2019 - Alle Rechte vorbehalten
.
Seite 1
Lina – Stulpen
No. 1234-5
Material:
Wolle Weich Fb. 7
Mohair Hauch Fb. 2
Häkelnadel Nr. 5
Stopfnadel
Verbrauch:
Ca. Wolle Weich/Mohair Hauch
40/20 (50/25) 60/30g
Größe:
S (M) L
Abkürzungen:
fM: feste Masche
hMg: hinteres Maschengliedshop-pattern-sku:pattern-1234-5
Seite 2
Anleitung:
1. 30(34)38 Lm anschlagen.
2. fM in das hMg, wiederhole bis du insgesamt 24
Reihen hast.
Beschreibung:
Reihe 1
1. Lm anschlagen.`;

describe("entwurfAusText mit älterem Aufbau", () => {
  const e = entwurfAusText(ALT, { title: "download" });
  it("nimmt den Titel aus der ersten Zeile, wenn der Dateiname nichts sagt", () => {
    expect(e.title).toBe("Lina – Stulpen");
    expect(entwurfAusText(ALT, { title: "Meine Stulpen" }).title).toBe("Meine Stulpen");
  });
  it("erkennt Objekt und Nadel ohne «mm»", () => {
    expect(e.object).toBe("Accessoire");
    expect(e.needles).toEqual({ type: "haekelnadel", min: 5, max: 5 });
  });
  it("macht Garne mit Farbe und Verbrauch der ersten Grösse; Stopfnadel bleibt Material", () => {
    expect(e.yarns!.map((g) => [g.role, g.grams])).toEqual([["Wolle Weich, Fb. 7", 40], ["Mohair Hauch, Fb. 2", 20]]);
    expect(e.materials).toEqual([{ name: "Stopfnadel", count: null }]);
    expect(e.info).toContain("Verbrauch: Ca. Wolle Weich/Mohair Hauch 40/20 (50/25) 60/30g (übernommen: erste Grösse)");
  });
  it("verliert keinen Text vor der Shop-Kennung und hält Abkürzungen getrennt", () => {
    expect(e.info).toContain("fM: feste Masche\nhMg: hinteres Maschenglied");
    expect(e.info).not.toContain("sku");
  });
  it("liest «insgesamt 24 Reihen» und macht die Schritt-Erklärung zu einem Abschnitt ohne Runden", () => {
    expect(e.sections!.map((a) => [a.title, a.rounds])).toEqual([["Anleitung", 24], ["Beschreibung", null]]);
    expect(e.description).toBeUndefined();
  });
});

describe("Einzelne Leser", () => {
  it("Verbrauch für ein und mehrere Garne", () => {
    expect(verbrauchAus(["Ca. Wolle/Mohair", "25/12 (30/14) 35/16g"])).toEqual({ namen: ["Wolle", "Mohair"], gramm: [25, 12] });
    expect(verbrauchAus(["300 (350) 400 g"])).toEqual({ namen: [], gramm: [300] });
    expect(verbrauchAus(["3 Knäuel"])).toBeNull();
  });
  it("Nadel mit «Nr.» und ohne Einheit, aber keine Luftmaschen", () => {
    expect(nadelnAus("Häkelnadel Nr. 4,5", "haekeln")).toEqual({ type: "haekelnadel", min: 4.5, max: 4.5 });
    expect(nadelnAus("in die 2. lm ab der Nadel häkeln", "haekeln")).toBeNull();
  });
  it("erkennt nichtssagende Dateinamen", () => {
    for (const t of ["download", "download (2)", "scan_0012", ""]) expect(nichtssagend(t)).toBe(true);
    expect(nichtssagend("Bubba der Frosch")).toBe(false);
  });
});

describe("Überschriften und Lauflänge", () => {
  it("erkennt Überschriften", () => {
    for (const z of ["KOPF", "AUGEN x 2", "INFOS UND TIPPS", "Passe:"]) expect(istUeberschrift(z)).toBe(true);
    for (const z of ["Rd 1: 6 fM in einen MR (6)", "MR = Magischer Ring", "Füllwatte", "#hobbiidesign", "fM"]) expect(istUeberschrift(z)).toBe(false);
  });
  it("liest Lauflängen in beiden Richtungen", () => {
    expect(lauflaengeAus("50 g = 80 m")).toEqual({ g: 50, m: 80 });
    expect(lauflaengeAus("Lauflänge 210 m / 100 g")).toEqual({ g: 100, m: 210 });
    expect(lauflaengeAus("Füllwatte")).toBeNull();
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
