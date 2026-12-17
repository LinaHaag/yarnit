import { describe, expect, it } from "vitest";
import { entwurfAusText, kompaktZerlegen, istInterneAdresse, istUeberschrift, lauflaengeAus, nadelnAus, nichtssagend, verbrauchAus, seitenBild, seitenText, seitenTitel, technikAus, youtubeAus, youtubeId } from "./pattern-text";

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
      { id: "g1", label: "Garn A", role: "Wollgarn Weich",
        color: "Moosgrün (12)", weightClass: 3, weightEstimated: true, grams: 150, meters: 300, skeins: 3, skeinGrams: 50, skeinMeters: 100 },
      { id: "g2", label: "Garn B", role: "Baumwolle Fein",
        color: "Weiss (01)", weightClass: 1, weightEstimated: true, grams: 50, meters: 170, skeins: 1, skeinGrams: 50, skeinMeters: 170 },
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
    expect(e.yarns!.map((g) => [g.role, g.color, g.grams])).toEqual([["Wolle Weich", "Fb. 7", 40], ["Mohair Hauch", "Fb. 2", 20]]);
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

// Aufbau wie bei neueren Shop-PDFs (eigene Beispieltexte): gleiches Garn in mehreren Farben, «GARNQUALITÄT»,
// Tipps vor der Anleitung, zweite Nadel, Hinweis im Material.
const FARBEN = `HÄKELANLEITUNG
Wellen
Rundes Untersetzer-Set
MATERIAL
Baumwolle Dick 8/8
3 Knäuel Hafer (03)
1 Knäuel Zimt (17)
Das Garn wird mit doppeltem Faden
verarbeitet
Häkelnadel 6,00 mm
Stopfnadel
GARN
Baumwolle Dick 8/8, Shop
100% Baumwolle
50 g = 75 m
MAßE
Durchmesser: 20 cm
INFO UND TIPPS
Kurz erklärt.
MAGISCHER RING (MR)
Lege eine Schlaufe und häkle die Maschen hinein. Dann ziehst du den Faden fest zusammen und häkelst weiter.
RAND
Der Rand wird ganz am Schluss gehäkelt, nachdem die Fläche fertig ist. Dafür arbeitest du mehrere Maschen in dieselbe
Lücke, damit sich die Wellen bilden. Achte darauf, dass du die Lücken gleichmässig verteilst, sonst wird der Rand schief.
Los geht's! Arbeite in Spiralen.
Runde 1: 8 hStb in den MR [8]
Runde 2: 8 Zun [16]
Runde 3: [Km, 3 Stb] x 4 [16]`;

const SAMMEL = `HÄKELANLEITUNG
Mini Schaf
MATERIAL
1 Knäuel Baumwolle Dick 8/8 in den Farben
Hafer 03
Schoko 12
1 Knäuel Flausch in der Farbe Rosa 09
Häkelnadel 3 mm
Häkelnadel 2,5 mm (nur für die Blume)
Maschenmarkierer
GARNQUALITÄT
Baumwolle Dick 8/8, Shop
50 g = 75 m
Flausch, Shop
50 g = 80 m
OHREN (2 STÜCK)
Runde 1: 6 fM in einen Fadenring [6]
Runde 2: 6 Zun [12]`;

describe("entwurfAusText mit Farben", () => {
  it("gleiches Garn in zwei Farben: zwei Einträge mit Farbe, Lauflänge für beide", () => {
    const e = entwurfAusText(FARBEN, { title: "x" });
    expect(e.yarns!.map((g) => [g.role, g.color, g.skeins, g.meters, g.weightClass])).toEqual([
      ["Baumwolle Dick 8/8", "Hafer (03)", 3, 225, 4],
      ["Baumwolle Dick 8/8", "Zimt (17)", 1, 75, 4],
    ]);
    expect(e.materials).toEqual([{ name: "Stopfnadel", count: null }]);
    expect(e.info).toContain("Hinweis: Das Garn wird mit doppeltem Faden verarbeitet");
    expect(e.info).toContain("Maße: Durchmesser: 20 cm");
  });
  it("Tipps nach «INFO UND TIPPS» kommen in die Hinweise, die Anleitung beginnt bei «Los geht's»", () => {
    const e = entwurfAusText(FARBEN, { title: "x" });
    expect(e.info).toContain("Magischer ring (mr)");
    expect(e.info).toContain("Rand\nDer Rand wird");
    expect(e.sections!.map((s) => [s.title, s.rounds])).toEqual([["Anleitung", 3]]);
    expect(e.object).toBe("Anderes");
  });
  it("«in den Farben» mit Farben darunter, «in der Farbe», GARNQUALITÄT, zweite Nadel, (2 STÜCK)", () => {
    const e = entwurfAusText(SAMMEL, { title: "x" });
    expect(e.yarns!.map((g) => [g.role, g.color, g.skeinMeters])).toEqual([
      ["Baumwolle Dick 8/8", "Hafer 03", 75],
      ["Baumwolle Dick 8/8", "Schoko 12", 75],
      ["Flausch", "Rosa 09", 80],
    ]);
    expect(e.needles).toMatchObject({ min: 3, max: 3 });
    expect(e.needles!.weitere).toEqual([{ type: "haekelnadel", min: 2.5, max: 2.5, note: "nur für die Blume" }]);
    expect(e.materials!.map((m) => m.name).join(" ")).not.toMatch(/nadel 2/i);
    expect(e.materials!.map((m) => m.name)).not.toContain("Hafer 03");
    expect(e.sections![0]).toMatchObject({ title: "Ohren", repeats: 2, rounds: 2 });
    expect(e.object).toBe("Amigurumi");
  });
});

// Anleitung ohne Überschriften, Teile nur an der Zeile erkennbar («Reihe …», dann «Umrandung Runde …»).
const TEILE = `HÄKELANLEITUNG
Wellen eckig
PATTERN INFORMATION
Ein eckiges Set mit Wellenrand. Schnell gehäkelt und pflegeleicht.
INFO UND TIPPS
Kurz erklärt.
RAND
Der Rand wird ganz am Schluss gehäkelt, nachdem die Fläche fertig ist. Dafür arbeitest du mehrere Maschen in dieselbe
Lücke, damit sich die Wellen bilden. Achte darauf, dass du die Lücken gleichmässig verteilst, sonst wird der Rand schief.
Los geht's! Diese Anleitung wird in Reihen gearbeitet.
Reihe 1: 21 Lm, hStb x 20. 1 Lm und wenden.
[20]
Reihen 2-12: hStb x 20. 1 Lm und wenden. [20]
Jetzt wird die Umrandung rund um das ganze Set gehäkelt.
Umrandung Runde 1: 1 Lm. Häkle 2 fM in die Ecke.
fM x 18 am oberen Rand. Km in die erste M.
Umrandung Runde 2: 3 Lm, [Km, üb 1 M, 5 Stb] x 8.
Ta-da! Das war's.
Eine Designerin`;

describe("entwurfAusText: Teile ohne Überschrift", () => {
  it("trennt Fläche und Umrandung, Übergangssatz zur Umrandung, ohne Gruss am Schluss", () => {
    const e = entwurfAusText(TEILE, { title: "x" });
    expect(e.description).toBe("Ein eckiges Set mit Wellenrand. Schnell gehäkelt und pflegeleicht.");
    expect(e.sections!.map((s) => [s.title, s.rounds])).toEqual([
      ["Anleitung", 12],
      ["Umrandung", 2],
    ]);
    expect(e.sections![0].text).toContain("[20]");
    expect(e.sections![1].text.startsWith("Jetzt wird die Umrandung")).toBe(true);
    expect(e.sections![1].text).not.toContain("Ta-da");
  });
  it("einheitliche Runden bleiben ein Abschnitt", () => {
    const e = entwurfAusText("HÄKELANLEITUNG\nKreis\nANLEITUNG\nRunde 1: 6 fM\nRunde 2: 12 fM\nRunde 3: 18 fM", { title: "x" });
    expect(e.sections!.map((s) => [s.title, s.rounds])).toEqual([["Anleitung", 3]]);
  });
});

describe("Usability-Test P3 (Ringel-Mütze)", () => {
  const text = [
    "STRICKANLEITUNG", "Ringel-Mütze", "", "MATERIAL", "Merino Soft DK", "2 Knäuel Farbe Senfgelb (12)", "1 Knäuel Farbe Petrol (31)",
    "Rundstricknadel 4 mm, 40 cm", "Nadelspiel 4 mm", "Stopfnadel", "", "GARN", "Merino Soft DK: 100 % Merino, 50 g = 120 m", "",
    "RINGEL", "Runde 1–6: in Petrol rechts stricken.", "Runde 7–12: in Senfgelb rechts stricken.", "Diese 12 Runden insgesamt 3 x stricken.",
  ].join("\n");
  const e = entwurfAusText(text, { title: "x" });
  it("zweite Farbe ohne Namen ist dasselbe Garn, mit Lauflänge", () => {
    expect(e.yarns!.map((y) => [y.role, y.color, y.skeinGrams, y.skeinMeters])).toEqual([
      ["Merino Soft DK", "Senfgelb (12)", 50, 120],
      ["Merino Soft DK", "Petrol (31)", 50, 120],
    ]);
  });
  it("Nadelspiel gleicher Grösse ist eine weitere Nadel, Seillänge bleibt", () => {
    expect(e.needles).toMatchObject({ type: "rundstricknadel", min: 4, max: 4, cableCm: 40 });
    expect(e.needles!.weitere).toEqual([{ type: "nadelspiel", min: 4, max: 4 }]);
    expect(e.materials!.map((m) => m.name)).toEqual(["Stopfnadel"]);
  });
  it("«3 x stricken» sind 3 Wiederholungen", () => expect(e.sections!.find((s) => s.title === "Ringel")?.repeats).toBe(3));
});

describe("Blog-Anleitung ohne Rundennummern", () => {
  // Eigener Beispieltext im typischen Blog-Aufbau (keine echte Anleitung).
  const BLOG = [
    "Mar 3", "My little bird", "Supplies", "· Yellow and orange yarn", "· 4mm hook", "Abbreviations",
    "MR = magic ring", "Sc = single crochet",
    "Start with yellow:", "6sc into MR", "*inc* x 6 [12]", "*sc, inc* x 6 [18]",
    "Sc in each stitch around [18]", "Sc in each stitch around [18]", "Sc in each stitch around [18]",
    "Change to orange", "*sc, dec* x 6 [12]", "Stuff the body", "*dec* x 6 [6]", "Fasten off.",
    "Feet – MAKE 2", "Using orange", "4sc into MR [4]", "*inc* x 4 [8]", "Sew to the body.",
    "Happy crocheting!", "Show 12 comments", "Buy me a coffee",
  ].join("\n");

  it("nummeriert Runden, fasst gleiche zusammen, trennt Teile und lässt den Blog weg", () => {
    const e = entwurfAusText(BLOG, { title: "Bird", sourceKind: "link", description: "*** Get the PDF HERE *** A tiny bird." });
    expect(e.description).toBe("A tiny bird.");
    expect(e.sections?.map((a) => [a.title, a.repeats, a.rounds])).toEqual([["Hauptteil", null, 8], ["Feet", 2, 2]]);
    expect(e.sections?.[0].text).toBe(
      "Start with yellow:\nRd 1: 6sc into MR\nRd 2: *inc* x 6 [12]\nRd 3: *sc, inc* x 6 [18]\nRd 4–6: Sc in each stitch around [18]\n" +
        "Change to orange\nRd 7: *sc, dec* x 6 [12]\nStuff the body\nRd 8: *dec* x 6 [6]\nFasten off.",
    );
    expect(e.sections?.[1].text).toBe("Using orange\nRd 1: 4sc into MR [4]\nRd 2: *inc* x 4 [8]\nSew to the body.");
    expect(e.info).toContain("Vor dem Start\nYellow and orange yarn\n4mm hook");
  });
});

describe("seitenTitel", () => {
  it("ohne Seitenname, Vorsatz und Entity", () => {
    expect(seitenTitel('<title>Crochet the Amigurumi Bee &mdash; Hooked by Robin</title>', "www.hookedbyrobin.com")).toBe("Amigurumi Bee");
    expect(seitenTitel('<meta property="og:title" content="Easy Granny Square | Free Crochet Pattern - Lisa Knits">', "lisaknits.com")).toBe("Easy Granny Square");
  });
});

describe("seitenBild", () => {
  it("nimmt og:image als https, relative Adressen inklusive", () => {
    const seite = new URL("https://blog.example.com/bee.html");
    expect(seitenBild('<meta property="og:image" content="http://cdn.example.com/bee.jpg?format=1500w"/>', seite)).toBe("https://cdn.example.com/bee.jpg?format=1500w");
    expect(seitenBild('<meta property="og:image" content="/img/bee.jpg">', seite)).toBe("https://blog.example.com/img/bee.jpg");
    expect(seitenBild("<p>kein Bild</p>", seite)).toBeNull();
  });
});

describe("Nadelart", () => {
  it("«Runde» im Text macht kein Nadelspiel zur Rundstricknadel", () => {
    expect(nadelnAus("Nadelspiel 3.5 mm\nRunde 1–10: 2 re, 2 li.", "stricken")?.type).toBe("nadelspiel");
    expect(nadelnAus("Nadel 4 mm\nRunde 1: rechts", "stricken")?.type).toBe("stricknadel");
    expect(nadelnAus("Rundstricknadel 4 mm, 40 cm", "stricken")?.type).toBe("rundstricknadel");
  });
});

describe("Runden pro Abschnitt", () => {
  it("zählt von der ersten bis zur letzten Runde, auch wenn die Nummern weiterlaufen", () => {
    const e = entwurfAusText("MATERIAL\nNadelspiel 3.5 mm\n\nBÜNDCHEN\nRunde 1–3: 2 re, 2 li.\n\nSCHAFT\nRunde 4: rechts.\nRunde 5: rechts.\nRunde 6: rechts.\n\nABSCHLUSS\nRunde 7–8: 2 re, 2 li.", { title: "x" });
    expect(e.sections!.map((a) => [a.title, a.rounds])).toEqual([["Bündchen", 3], ["Schaft", 3], ["Abschluss", 2]]);
  });
});

describe("Material in einer Zeile (Usability-Test P3)", () => {
  it("zerlegt Garn, Farbe, Lauflänge, Nadel und Zubehör", () => {
    const e = entwurfAusText(
      ["Kleine Mütze", "Material: 2 Knäuel Cool Wool, Farbe Rot, 50 g = 160 m; Häkelnadel 4 mm, Schere und Maschenmarkierer", "", "ANLEITUNG", "Runde 1: 6 fM in den Fadenring.", "Runde 2: 6 Zun."].join("\n"),
      { title: "x" },
    );
    expect(e.yarns!.map((y) => [y.role, y.color, y.skeins, y.skeinGrams, y.skeinMeters, y.meters])).toEqual([["Cool Wool", "Rot", 2, 50, 160, 320]]);
    expect(e.needles).toMatchObject({ type: "haekelnadel", min: 4, max: 4 });
    expect(e.materials!.map((m) => m.name)).toEqual(["Schere", "Maschenmarkierer"]);
    expect(e.sections!.map((s) => [s.title, s.rounds])).toEqual([["Anleitung", 2]]);
  });
  it("Zeilen nach der Material-Zeile bleiben im laufenden Abschnitt", () => {
    const e = entwurfAusText(["SOCKEN", "Material: 1 Knäuel Sockenwolle; Nadelspiel 2.5 mm", "Runde 1–10: 2 re, 2 li.", "Runde 11: rechts."].join("\n"), { title: "x" });
    expect(e.yarns!.map((y) => y.role)).toEqual(["Sockenwolle"]);
    expect(e.needles).toMatchObject({ type: "nadelspiel", min: 2.5 });
    expect(e.sections!.map((s) => [s.title, s.rounds])).toEqual([["Socken", 11]]);
  });
});

describe("kompaktZerlegen", () => {
  it("trennt nur vor neuen Einträgen", () => {
    expect(kompaktZerlegen("2 Knäuel Merino, Farbe Grau, 50 g = 125 m + 1 Knäuel Mohair; Rundstricknadel 4 mm, 60 cm und Stopfnadel")).toEqual([
      "2 Knäuel Merino, Farbe Grau, 50 g = 125 m", "1 Knäuel Mohair", "Rundstricknadel 4 mm, 60 cm", "Stopfnadel",
    ]);
  });
});
