"use client";

import { BEGRIFFE } from "@/lib/begriffe";
import { useRef, useState, type ReactNode } from "react";
import { Stepper } from "@/app/ui/interaktiv";
import { normalizeGtin } from "@/lib/gtin";
import { type LabelReading, type Yarn, type YarnFields, type YarnLine } from "@/lib/yarn-schema";
import type { ReadingSource } from "./scanner";
import { Icon, Badge, Button, Feld, Kopf, Schritte, eingabeClass } from "@/app/ui/bausteine";
import { Karte, KartenZeile, formatFarbe, formatFaser, formatLauflaenge, formatNadel } from "./yarn-card";
import { GARNDICKE, NADELGROESSEN, garndickeAusNadel, naechsteNadelgroesse } from "@/lib/garndicke";
import { Zahlenrad } from "./zahlenrad";
import { MATERIALIEN, istBekanntesMaterial } from "@/lib/material";
import { FARBFELDER, FARBTOENE, farbeAusName } from "@/lib/garnfarbe";

type Props = {
  barcode: string | null;
  reading: LabelReading;
  source: ReadingSource;
  photoUrl: string | null;
  lines: YarnLine[];
  onSaved: (yarn: Yarn, daten: GarnDaten) => void;
  onCancel: () => void;
  /** Gesetzt: ein gespeichertes Garn wird korrigiert (PUT statt POST, Strichcode fest). */
  bearbeiten?: boolean;
  /** Gespeicherte Farbe beim Bearbeiten. */
  farbtonStart?: string | null;
  /** Garn ohne Strichcode (von Hand erfasst): kein Strichcode-Feld, nur ins eigene Material. */
  ohneStrichcode?: boolean;
  /** Zeigt «Anzahl Knäuel» und «Färbepartie» (Erfassen fürs eigene Material). */
  mitKnaeuel?: boolean;
  startKnaeuel?: number;
  startPartie?: string | null;
  /** Eigene Notiz zum Garn (nur mit `mitKnaeuel`, also im eigenen Material). */
  startNotiz?: string | null;
  /** Eigenes Speichern statt der Wolldatenbank (z. B. Garnprofil bearbeiten). Gibt einen Fehlertext oder null zurück. */
  speichern?: (daten: GarnDaten) => Promise<string | null>;
  titel?: string;
  hinweis?: string;
};

/** Was das Formular beim Speichern weitergibt. */
export type GarnDaten = YarnFields & { barcode: string | null; colorHex: string | null; knaeuel: number; partie: string | null; notiz: string | null };

/** Gespeichertes Garn als Startwerte fürs Formular. */
export const readingFromYarn = (y: Yarn): LabelReading => ({
  brand: y.brand, name: y.name, colorName: y.colorName, colorCode: y.colorCode, dyeLot: null,
  weightClass: y.weightClass, grams: y.grams, meters: y.meters, fiber: y.fiber, needleMm: y.needleMm, barcode: y.barcode,
});

/** Eine Zeile der Zusammensetzung. «eigen»: Material von Hand eingetippt («Andere»). */
type FiberRow = { material: string; percent: number | null; eigen: boolean };
const PROZENTE: readonly (number | null)[] = [null, ...Array.from({ length: 100 }, (_, i) => i + 1)];
const zuZeilen = (fiber: { material: string; percent: number }[]): FiberRow[] =>
  fiber.length
    ? fiber.map((f) => ({ material: f.material, percent: Math.round(f.percent) || null, eigen: !istBekanntesMaterial(f.material) }))
    : [{ material: "", percent: 100, eigen: false }];
type Zeile = "code" | "name" | "farbe" | "nadel" | "lauflaenge" | "faser" | "partie" | "notiz";

const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
const str = (v: string) => (v.trim() === "" ? null : v.trim());
const toText = (v: number | null | undefined) => (v == null ? "" : String(v));
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const SOURCE_BADGE: Record<ReadingSource, { typ: "ki" | "info"; text: string } | null> = {
  claude: { typ: "ki", text: "Von der KI gelesen · bitte prüfen" },
  ocr: { typ: "info", text: "Texterkennung · bitte prüfen" },
  manual: null,
  katalog: { typ: "info", text: "Aus dem Garnkatalog · bitte prüfen" },
};

/** Sagt, was am Strichcode nicht stimmt, oder null wenn er gültig ist. */
export function barcodeProblem(code: string): string | null {
  if (normalizeGtin(code)) return null;
  const digits = code.replace(/\D/g, "");
  if (digits.length === 0) return "Strichcode fehlt. Bitte die Ziffern unter dem Strichcode abtippen.";
  if ([8, 12, 13, 14].includes(digits.length))
    return "Eine Ziffer stimmt nicht. Bitte mit den Ziffern unter dem Strichcode vergleichen.";
  return `Der Strichcode hat ${digits.length} Ziffern, üblich sind 13 (oder 8). Bitte nochmals abtippen.`;
}

/** Ergebnis-Seite (Figma: Scan-Flow Variante C). Erst nach Prüfen und «Speichern» geht das Garn in die Datenbank. */
export default function YarnForm({
  barcode,
  reading,
  source,
  photoUrl,
  lines,
  onSaved,
  onCancel,
  bearbeiten = false,
  farbtonStart = null,
  ohneStrichcode = false,
  mitKnaeuel = false,
  startKnaeuel = 1,
  startPartie = null,
  startNotiz = null,
  speichern,
  titel,
  hinweis,
}: Props) {
  const [knaeuel, setKnaeuel] = useState(startKnaeuel);
  const [partie, setPartie] = useState(startPartie ?? reading.dyeLot ?? "");
  const [notiz, setNotiz] = useState(startNotiz ?? "");
  const [code, setCode] = useState(barcode ?? reading.barcode ?? "");
  const [brand, setBrand] = useState(reading.brand ?? "");
  const [name, setName] = useState(reading.name ?? "");
  const [colorName, setColorName] = useState(reading.colorName ?? "");
  const [colorCode, setColorCode] = useState(reading.colorCode ?? "");
  // Von Hand gewählter Farbton. Ohne Wahl gilt der Vorschlag aus dem Farbnamen.
  const [farbtonGewaehlt, setFarbtonGewaehlt] = useState<string | null>(farbtonStart);
  const farbton = farbtonGewaehlt ?? farbeAusName(colorName);
  // Garndicke von der Banderole (z. B. «DK»). Gilt nur, solange keine Nadel eingetragen ist.
  const [dickeVonBanderole, setDickeVonBanderole] = useState<number | null>(reading.weightClass);
  const [grams, setGrams] = useState(toText(reading.grams));
  const [meters, setMeters] = useState(toText(reading.meters));
  // Nadel über zwei Zahlenräder «von» und «bis». «bis» = null heisst: nur eine Grösse.
  const [nadelVon, setNadelVon] = useState<number | null>(rundeNadel(reading.needleMm?.min));
  const [nadelBis, setNadelBis] = useState<number | null>(bisAus(reading.needleMm));
  const [fibers, setFibers] = useState<FiberRow[]>(() => zuZeilen(reading.fiber));

  // Felder, die offen (zum Tippen) sind. Von Hand: alle. Sonst nur die leeren Pflichtfelder.
  const [offen, setOffen] = useState<Set<Zeile>>(() => {
    if (source === "manual") return new Set<Zeile>(ohneStrichcode ? ["name"] : ["code", "name"]);
    const s = new Set<Zeile>();
    if (!barcode) s.add("code");
    if (!reading.brand || !reading.name) s.add("name");
    return s;
  });
  const oeffne = (z: Zeile) => setOffen((s) => new Set(s).add(z));
  const umschalten = (z: Zeile) => (offen.has(z) ? schliesse(z) : oeffne(z));
  const schliesse = (z: Zeile) =>
    setOffen((s) => {
      const n = new Set(s);
      n.delete(z);
      return n;
    });

  const [codeFehler, setCodeFehler] = useState<string | null>(null);
  const [nameFehler, setNameFehler] = useState<string | null>(null);
  const [brandFehler, setBrandFehler] = useState<string | null>(null);
  const brandRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Vorschläge: bekannte Marken, Namen dieser Marke, und ob es die Garnlinie schon gibt.
  const brands = [...new Set(lines.map((l) => l.brand))];
  const namesOfBrand = lines.filter((l) => same(l.brand, brand)).map((l) => l.name);
  const knownLine = bearbeiten ? undefined : lines.find((l) => same(l.brand, brand) && same(l.name, name));

  const nadel = nadelVon == null ? null : { min: nadelVon, max: Math.max(nadelBis ?? nadelVon, nadelVon) };
  const dickeAusNadel = garndickeAusNadel(nadel);
  const dicke = dickeAusNadel ?? dickeVonBanderole;
  const faser = fibers
    .filter((f) => f.material.trim() && f.percent != null)
    .map((f) => ({ material: f.material.trim(), percent: f.percent as number }));
  const summe = fibers.reduce((n, f) => n + (f.material.trim() && f.percent ? f.percent : 0), 0);
  const aendere = (i: number, neu: Partial<FiberRow>) => setFibers((fs) => fs.map((x, j) => (j === i ? { ...x, ...neu } : x)));

  function applyLine(line: YarnLine) {
    setBrand(line.brand);
    setName(line.name);
    setDickeVonBanderole(line.weightClass);
    setGrams(toText(line.grams));
    setMeters(toText(line.meters));
    setNadelVon(rundeNadel(line.needleMm?.min));
    setNadelBis(bisAus(line.needleMm));
    setFibers(zuZeilen(line.fiber));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cf = ohneStrichcode ? null : barcodeProblem(code);
    // Ohne Strichcode reicht ein Name (der Hersteller ist oft unbekannt). Mit Strichcode landet das Garn in der gemeinsamen
    // Wolldatenbank, dort braucht es auch den Hersteller (Usability-Test P1-01/P1-02).
    const nf = name.trim()
      ? null
      : ohneStrichcode
        ? "Gib dem Garn einen Namen, z. B. «rosa Restgarn»."
        : "Name fehlt. Er steht auf der Banderole, z. B. «Merino Extrafine 120».";
    const bf = ohneStrichcode || brand.trim() ? null : "Hersteller fehlt. Er steht auf der Banderole, z. B. «Schachenmayr».";
    setCodeFehler(cf);
    setNameFehler(nf);
    setBrandFehler(bf);
    if (cf) oeffne("code");
    if (nf || bf) oeffne("name");
    if (cf || nf || bf) {
      // Fokus ins erste fehlerhafte Feld, sobald es aufgeklappt ist.
      const ziel = cf ? codeRef : bf ? brandRef : nameRef;
      requestAnimationFrame(() => ziel.current?.focus());
      return;
    }

    const body = {
      barcode: code,
      brand: brand.trim(),
      name: name.trim(),
      colorName: str(colorName),
      colorCode: str(colorCode),
      colorHex: farbton,
      weightClass: dicke,
      grams: num(grams),
      meters: num(meters),
      needleMm: nadel,
      fiber: faser,
    };

    const daten: GarnDaten = { ...body, barcode: ohneStrichcode ? null : code, knaeuel, partie: str(partie), notiz: str(notiz) };
    setSaving(true);
    setError(null);
    if (speichern || ohneStrichcode) {
      const problem = speichern ? await speichern(daten) : null;
      setSaving(false);
      if (problem) return setError(problem);
      const jetzt = new Date().toISOString();
      return onSaved({ ...body, barcode: daten.barcode ?? "", createdAt: jetzt, updatedAt: jetzt, source: "label-photo" }, daten);
    }
    const senden = (neu: boolean) =>
      fetch(neu ? "/api/yarns" : `/api/yarns/${code}`, {
        method: neu ? "POST" : "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => null);
    let res = await senden(!bearbeiten);
    // Beim Bearbeiten wurde das Garn inzwischen gelöscht: dann einfach neu speichern statt hängen zu bleiben.
    if (bearbeiten && res?.status === 404) res = await senden(true);
    const data = res ? await res.json().catch(() => ({})) : {};
    setSaving(false);
    if (!res?.ok) return setError(data.error ?? "Speichern hat nicht geklappt. Bitte nochmals versuchen.");
    onSaved(data.yarn as Yarn, daten);
  }

  const badge = SOURCE_BADGE[source];
  const input = eingabeClass();

  return (
    <form onSubmit={submit} noValidate className="flex min-h-dvh flex-col bg-hintergrund-seite">
      <Kopf titel={titel ?? (bearbeiten ? "Angaben bearbeiten" : "Ergebnis")} onZurueck={onCancel} />
      <div className="flex flex-1 flex-col gap-3 px-4 pt-2 pb-4">
        {hinweis || bearbeiten ? (
          <p className="text-sm leading-5 text-text-sekundaer">
            {hinweis ?? "Korrigiere, was nicht stimmt, oder ergänze fehlende Angaben. Die Änderung gilt für alle, die diesen Strichcode scannen."}
          </p>
        ) : (
          !ohneStrichcode && <Schritte aktiv={1} />
        )}

        {photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- lokales Foto (blob:), kein Next-Image nötig
          <img src={photoUrl} alt="Foto der Banderole" className="h-24 w-full rounded-md border border-rahmen-standard object-cover" />
        )}
        {badge && (
          <div className="flex flex-wrap gap-2">
            <Badge typ={badge.typ} icon="ai">
              {badge.text}
            </Badge>
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-md bg-status-fehler-weich p-3 text-sm leading-5 text-status-fehler">
            ⚠ {error}
          </p>
        )}

        <Karte>
          <KlappZeile
            label={ohneStrichcode ? "Name · Hersteller" : "Hersteller · Name"}
            wert={name ? (brand ? `${brand} · ${name}` : name) : null}
            leer="Fehlt noch"
            offen={offen.has("name")}
            onToggle={() => umschalten("name")}
          >
            <div className="flex flex-col gap-3 pb-3">
              <Feld label={ohneStrichcode ? "Hersteller (optional)" : "Hersteller"} pflicht={!ohneStrichcode} fehler={brandFehler && !brand.trim() ? brandFehler : null}>
                <input ref={brandRef} className={eingabeClass(!!brandFehler && !brand.trim())} list="brand-options" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder={ohneStrichcode ? "Weisst du ihn nicht? Leer lassen." : "z. B. Schachenmayr"} />
                <datalist id="brand-options">
                  {brands.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </Feld>
              <Feld label="Name" pflicht fehler={nameFehler && !name.trim() ? nameFehler : null}>
                <input ref={nameRef} className={eingabeClass(!!nameFehler && !name.trim())} list="name-options" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Merino Extrafine 120" />
                <datalist id="name-options">
                  {namesOfBrand.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
              </Feld>
            </div>
          </KlappZeile>

          {knownLine && (
            <div className="my-2 flex flex-col gap-2 rounded-md bg-hintergrund-zart p-3">
              <p className="text-sm leading-5 text-text-primaer">
                <strong className="font-semibold">«{knownLine.name}» kennen wir schon</strong> (andere Farbe). Nadel, Lauflänge und Zusammensetzung übernehmen?
              </p>
              <Button type="button" stil="sekundaer" className="self-start" onClick={() => applyLine(knownLine)}>
                Übernehmen
              </Button>
            </div>
          )}

          <KlappZeile
            label="Farbe"
            wert={
              formatFarbe(str(colorCode), str(colorName)) || farbton ? (
                <span className="flex items-center gap-2">
                  {farbton && <span className="size-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: farbton }} />}
                  {formatFarbe(str(colorCode), str(colorName)) ?? "Farbton gewählt"}
                </span>
              ) : null
            }
            offen={offen.has("farbe")}
            onToggle={() => umschalten("farbe")}
          >
            <div className="flex flex-col gap-3 pb-3">
              <div className="grid grid-cols-2 gap-3">
                <Feld label="Farbnummer">
                  <input className={input} value={colorCode} onChange={(e) => setColorCode(e.target.value)} placeholder="z. B. 0977" />
                </Feld>
                <Feld label="Farbname">
                  <input className={input} value={colorName} onChange={(e) => setColorName(e.target.value)} placeholder="z. B. Salbei" />
                </Feld>
              </div>
              <span className="text-sm leading-5 font-semibold text-text-primaer">Farbton</span>
            <div role="radiogroup" aria-label="Farbton" className="flex flex-wrap gap-2">
              {FARBTOENE.map(([f, farbName]) => {
                const aktiv = farbton?.toLowerCase() === f;
                return (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={aktiv}
                    aria-label={farbName}
                    onClick={() => setFarbtonGewaehlt(f)}
                    className={`size-8 cursor-pointer rounded-full border border-black/10 ${aktiv ? "ring-2 ring-text-primaer ring-offset-2" : ""}`}
                    style={{ backgroundColor: f }}
                  />
                );
              })}
              {/* Eigene Farbe, wenn keine passt */}
              <label
                className={`relative flex size-8 cursor-pointer items-center justify-center rounded-full border border-black/10 text-sm font-semibold ${
                  farbton && !FARBFELDER.includes(farbton.toLowerCase()) ? "ring-2 ring-text-primaer ring-offset-2" : ""
                }`}
                style={{ background: "conic-gradient(#d0343c, #f6d046, #5aa25a, #3cc0c4, #3a6fc4, #7a4ab0, #d0343c)" }}
                title="Eigene Farbe"
              >
                <span className="sr-only">Eigene Farbe</span>
                <input
                  type="color"
                  value={farbton ?? "#9a9ea8"}
                  onChange={(e) => setFarbtonGewaehlt(e.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
            </div>
            </div>
          </KlappZeile>

          {mitKnaeuel && (
            <div className="flex items-center justify-between gap-2 py-2">
              <span className="text-xs leading-4 font-medium tracking-[0.2px] text-text-hinweis">Anzahl Knäuel</span>
              <Stepper label="Anzahl Knäuel" wert={knaeuel} min={0} max={999} onChange={setKnaeuel} />
            </div>
          )}

          <KlappZeile label="Nadelstärke" wert={formatNadel(nadel)} offen={offen.has("nadel")} onToggle={() => umschalten("nadel")}>
            <div className="flex flex-col gap-2 pb-3">
              <div className="flex gap-3 rounded-lg bg-grau-100 p-2">
                <Zahlenrad
                  label="von"
                  werte={NADEL_VON}
                  wert={nadelVon}
                  format={(w) => (w == null ? "–" : formatMm(w))}
                  onChange={(w) => {
                    setNadelVon(w);
                    if (w == null || (nadelBis != null && nadelBis <= w)) setNadelBis(null);
                  }}
                />
                <span className="self-center pt-5 text-lg text-text-hinweis">–</span>
                <Zahlenrad
                  label="bis"
                  werte={NADEL_BIS}
                  wert={nadelBis}
                  format={(w) => (w == null ? "–" : formatMm(w))}
                  onChange={(w) => {
                    if (w != null && (nadelVon == null || w < nadelVon)) setNadelVon(w);
                    setNadelBis(w);
                  }}
                />
              </div>
              <span className="text-xs leading-4 text-text-hinweis">
                Drehen oder antippen. Steht nur eine Grösse auf der Banderole, lass «bis» auf «–».
              </span>
            </div>
          </KlappZeile>

          <KartenZeile label="Garndicke" begriff="Garndicke" wert={dicke != null ? GARNDICKE[dicke] : null} leer="Ergibt sich aus der Nadelstärke" />

          <KlappZeile
            label="Lauflänge"
            wert={formatLauflaenge(num(grams), num(meters))}
            offen={offen.has("lauflaenge")}
            onToggle={() => umschalten("lauflaenge")}
          >
            <p className="pb-2 text-[13px] text-sand-800">{BEGRIFFE.Lauflänge}</p>
            <div className="grid grid-cols-2 gap-3 pb-3">
              <Feld label="Gewicht (g)">
                <input className={input} inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} placeholder="z. B. 50" />
              </Feld>
              <Feld label="Lauflänge (m)">
                <input className={input} inputMode="decimal" value={meters} onChange={(e) => setMeters(e.target.value)} placeholder="z. B. 125" />
              </Feld>
            </div>
          </KlappZeile>

          <KlappZeile label="Zusammensetzung" wert={formatFaser(faser)} offen={offen.has("faser")} onToggle={() => umschalten("faser")}>
            <div className="flex flex-col gap-2 pb-3">
              {fibers.map((f, i) => (
                <div key={i} className="flex items-center gap-2 rounded-lg bg-grau-100 p-2">
                  <div className="w-20 shrink-0">
                    <Zahlenrad
                      label={`Anteil ${f.material || `Material ${i + 1}`}`}
                      zeilen={3}
                      werte={PROZENTE}
                      wert={f.percent}
                      format={(p) => (p == null ? "– %" : `${p} %`)}
                      onChange={(p) => aendere(i, { percent: p })}
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <select
                      aria-label={`Material ${i + 1}`}
                      className={input}
                      value={f.eigen ? "__andere" : f.material}
                      onChange={(e) =>
                        e.target.value === "__andere" ? aendere(i, { eigen: true, material: "" }) : aendere(i, { eigen: false, material: e.target.value })
                      }
                    >
                      <option value="">Material wählen</option>
                      {MATERIALIEN.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                      <option value="__andere">Andere …</option>
                    </select>
                    {f.eigen && (
                      <input
                        aria-label={`Anderes Material ${i + 1}`}
                        className={input}
                        value={f.material}
                        onChange={(e) => aendere(i, { material: e.target.value })}
                        placeholder="z. B. Kamelhaar"
                        autoFocus
                      />
                    )}
                  </div>
                  {fibers.length > 1 && (
                    <button
                      type="button"
                      aria-label={`${f.material || "Material"} entfernen`}
                      onClick={() => setFibers((fs) => fs.filter((_, j) => j !== i))}
                      className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-sekundaer hover:bg-hintergrund-zart"
                    >
                      <Icon name="x" size={16} />
                    </button>
                  )}
                </div>
              ))}
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  stil="text"
                  className="px-0 whitespace-nowrap"
                  onClick={() => setFibers((fs) => [...fs, { material: "", percent: Math.max(1, 100 - summe) || null, eigen: false }])}
                >
                  + Material hinzufügen
                </Button>
                <span className={`text-right text-sm leading-5 whitespace-nowrap ${summe === 100 || summe === 0 ? "text-text-hinweis" : "font-semibold"}`}>
                  {summe === 100 ? "✓ 100 %" : summe === 0 ? "" : `${summe} % von 100`}
                </span>
              </div>
            </div>
          </KlappZeile>

          {mitKnaeuel ? (
            <KlappZeile label="Färbepartie (nur dein Knäuel)" wert={str(partie)} offen={offen.has("partie")} onToggle={() => umschalten("partie")}>
              <div className="pb-3">
                <p className="pb-2 text-[13px] text-sand-800">{BEGRIFFE.Färbepartie}</p>
                <Feld label="Partie / Dye Lot">
                  <input className={input} value={partie} onChange={(e) => setPartie(e.target.value)} placeholder="z. B. 4711" />
                </Feld>
              </div>
            </KlappZeile>
          ) : (
            reading.dyeLot && <KartenZeile label="Färbepartie (nur dein Knäuel)" begriff="Färbepartie" wert={reading.dyeLot} />
          )}

          {mitKnaeuel && (
            <KlappZeile label="Notiz" wert={str(notiz)} offen={offen.has("notiz")} onToggle={() => umschalten("notiz")}>
              <div className="pb-3">
                <Feld label="Deine Notiz zu diesem Garn">
                  <textarea className={`${input} min-h-24 py-3`} maxLength={500} value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="z. B. Rest von der Mütze, für Opas Socken" />
                </Feld>
              </div>
            </KlappZeile>
          )}

          {ohneStrichcode ? null : barcode && !offen.has("code") ? (
            <KartenZeile label="Strichcode" wert={<span className="font-mono">{code}</span>} />
          ) : (
            <KlappZeile
              label="Strichcode"
              wert={code ? <span className="font-mono">{code}</span> : null}
              leer="Fehlt noch"
              offen={offen.has("code")}
              onToggle={() => umschalten("code")}
            >
              <div className="pb-3">
              <Feld label="Ziffern unter dem Strichcode (meist 13)" fehler={codeFehler}>
                <input ref={codeRef}
                  className={`${eingabeClass(!!codeFehler)} font-mono`}
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (codeFehler) setCodeFehler(barcodeProblem(e.target.value));
                  }}
                  placeholder="z. B. 4012184210997"
                />
              </Feld>
              </div>
            </KlappZeile>
          )}
        </Karte>

        <div className="mt-auto flex flex-col gap-2 pt-2">
          <Button type="submit" laedt={saving} className="w-full">
            {bearbeiten || speichern ? "Änderungen speichern" : "Speichern"}
          </Button>
          <Button type="button" stil="text" className="w-full" onClick={onCancel}>
            Abbrechen
          </Button>
        </div>
      </div>
    </form>
  );
}

const NADEL_VON: readonly (number | null)[] = [null, ...NADELGROESSEN];
const NADEL_BIS: readonly (number | null)[] = [null, ...NADELGROESSEN];
const formatMm = (mm: number) => String(mm);
const rundeNadel = (mm: number | null | undefined) => (mm == null ? null : naechsteNadelgroesse(mm));
/** «bis» nur, wenn die Banderole einen Bereich nennt. */
function bisAus(n: { min: number; max: number } | null | undefined) {
  if (!n || n.max <= n.min) return null;
  const bis = naechsteNadelgroesse(n.max);
  return bis > naechsteNadelgroesse(n.min) ? bis : null;
}

/** Zeile, die beim Antippen aufklappt. Zu: Label + Wert + Stift. Offen: Label + «Fertig», darunter die Eingabe. */
function KlappZeile({
  label,
  wert,
  leer = "Antippen zum Ergänzen",
  offen,
  onToggle,
  children,
}: {
  label: string;
  wert: ReactNode;
  leer?: string;
  offen: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div>
      <button type="button" aria-expanded={offen} onClick={onToggle} className="flex w-full cursor-pointer items-center gap-2 py-2 text-left">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xs leading-4 font-medium tracking-[0.2px] text-text-hinweis">{label}</span>
          {!offen && <span className={`text-base leading-6 ${wert ? "text-text-primaer" : "text-text-hinweis italic"}`}>{wert || leer}</span>}
        </span>
        <span className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-text-sekundaer">
          {offen ? <span className="text-sm font-semibold">Fertig</span> : <Icon name="edit" size={18} />}
        </span>
      </button>
      {offen && children}
    </div>
  );
}
