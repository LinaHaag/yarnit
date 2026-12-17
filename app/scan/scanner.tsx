"use client";

import { BegriffErklaert } from "@/app/ui/begriff";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import BarcodeCamera, { VIDEO, cameraProblem as toCameraProblem, strichcodeAusFoto, type CameraProblem } from "./barcode-camera";
import YarnForm, { barcodeProblem, readingFromYarn, type GarnDaten } from "./yarn-form";
import { formatFarbe, formatFaser, formatGarndicke, formatNadel } from "./yarn-card";
import { farbeAusName } from "@/lib/garnfarbe";
import { BottomSheet, Button, Chip, Feld, Icon, Kopfzeile, Spinner, Tag, buttonClass, eingabeClass } from "@/app/ui/bausteine";
import { Stepper } from "@/app/ui/interaktiv";
import { normalizeGtin } from "@/lib/gtin";
import { recognizeLabelText } from "@/lib/ocr-label";
import { parseLabelText } from "@/lib/parse-label-text";
import { verkleinern } from "@/lib/hochladen";
import { garnHinzufuegen, vorratZuStrichcode } from "@/app/aktionen/material";
import { zahl } from "@/lib/rechnen";
import type { LabelReading, Yarn, YarnLine } from "@/lib/yarn-schema";
import type { KatalogGarn } from "@/lib/garnkatalog";

/** Woher die Werte im Formular kommen: bestimmt den Hinweis über dem Formular. */
export type ReadingSource = "claude" | "ocr" | "manual" | "katalog";

const EMPTY_READING: LabelReading = {
  brand: null, name: null, colorName: null, colorCode: null, dyeLot: null, weightClass: null,
  grams: null, meters: null, fiber: [], needleMm: null, barcode: null,
};

/** «Weitere Farbe»: alles vom Garn übernehmen, nur Farbe und Strichcode sind neu. */
const readingAusLinie = (l: YarnLine): LabelReading => ({ ...EMPTY_READING, ...l });

type Gespeichert = { yarn: Yarn; stashId: string; zusammengelegt: boolean; knaeuel: number; vorrat: number };

type Step =
  | { kind: "scan" }
  | { kind: "looking-up"; barcode: string }
  | { kind: "found"; yarn: Yarn }
  | { kind: "unknown"; barcode: string | null }
  | { kind: "reading"; barcode: string | null; progress: number | null }
  | { kind: "confirm"; barcode: string | null; reading: LabelReading; source: ReadingSource; ohneStrichcode?: boolean }
  /** «Ist es dieses Garn?»: Treffer aus dem Garnkatalog. `gelesen` = was von der Banderole kam (für «Keines davon»). */
  | { kind: "katalog"; barcode: string | null; treffer: KatalogGarn[]; gelesen: { reading: LabelReading; source: ReadingSource } | null }
  | { kind: "saved"; info: Gespeichert }
  | { kind: "edit"; yarn: Yarn; zurueck: Step }
  | { kind: "updated"; yarn: Yarn };

/**
 * Garn scannen (Lo-Fi «03 Scan-Flow Garn»): Kamera → (nicht gefunden → Banderole lesen) → Ergebnis prüfen → Gespeichert.
 * Gespeichert wird zweimal: das Garn in der gemeinsamen Wolldatenbank (Strichcode → Garn) und die Knäuel im eigenen Material.
 */
export default function Scanner({ startOhneStrichcode = false, startWeitere = null }: { startOhneStrichcode?: boolean; startWeitere?: YarnLine | null }) {
  const [step, setStep] = useState<Step>(
    startOhneStrichcode ? { kind: "confirm", barcode: null, reading: EMPTY_READING, source: "manual", ohneStrichcode: true } : { kind: "scan" },
  );
  const [error, setError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [claudeAvailable, setClaudeAvailable] = useState(false);
  const [lines, setLines] = useState<YarnLine[]>([]);
  const [cameraProblem, setCameraProblem] = useState<CameraProblem | null>(null);
  // Neuer Wert = Kamera neu starten (nach «Kamera erlauben»).
  const [cameraKey, setCameraKey] = useState(0);
  const [asking, setAsking] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torch, setTorch] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  // Gesetzt: «Weitere Farbe erfassen» – ein unbekannter Strichcode übernimmt alle Angaben dieses Garns.
  const [weitere, setWeitere] = useState<YarnLine | null>(startWeitere);
  const [knaeuel, setKnaeuel] = useState(1);
  const [speichert, setSpeichert] = useState(false);
  /** Strichcode-Foto (ohne Live-Kamera): wird gerade gelesen bzw. war nicht lesbar. */
  const [fotoLiest, setFotoLiest] = useState(false);
  const [fotoFehler, setFotoFehler] = useState<string | null>(null);
  // Jeder Lesevorgang bekommt eine Nummer; «Abbrechen» macht laufende Ergebnisse ungültig.
  const run = useRef(0);

  useEffect(() => {
    fetch("/api/label-reading")
      .then((r) => r.json())
      .then((d: { claude: boolean }) => setClaudeAvailable(d.claude))
      .catch(() => {});
    fetchLines().then(setLines);
  }, []);

  // Altes Foto freigeben, sobald ein neues kommt oder der Screen verschwindet.
  useEffect(() => () => void (photoUrl && URL.revokeObjectURL(photoUrl)), [photoUrl]);

  const lookUp = useCallback(
    async (raw: string) => {
      const barcode = normalizeGtin(raw);
      if (!barcode) {
        setError(barcodeProblem(raw));
        return;
      }
      setError(null);
      setKnaeuel(1);
      setStep({ kind: "looking-up", barcode });
      const res = await fetch(`/api/yarns/${barcode}`).catch(() => null);
      if (res?.ok) {
        const { yarn } = (await res.json()) as { yarn: Yarn };
        setStep({ kind: "found", yarn });
      } else if (res?.status === 404) {
        if (weitere) setStep({ kind: "confirm", barcode, reading: readingAusLinie(weitere), source: "manual" });
        else setStep({ kind: "unknown", barcode });
      } else {
        setError("Nachschlagen hat nicht geklappt. Bitte nochmals versuchen.");
        setStep({ kind: "scan" });
      }
    },
    [weitere],
  );

  /** Foto nur vom Strichcode (Browser ohne Live-Kamera): lesen und nachschlagen wie beim Live-Scan. */
  async function strichcodeFoto(file: File) {
    const id = ++run.current;
    setError(null);
    setFotoFehler(null);
    setFotoLiest(true);
    const raw = await strichcodeAusFoto(file);
    if (id !== run.current) return;
    setFotoLiest(false);
    if (raw) lookUp(raw);
    else setFotoFehler("Auf dem Foto ist kein Strichcode zu erkennen. Näher ran, scharf und mit Licht, oder tippe die Zahlen ein.");
  }

  async function readPhoto(file: File, gescannt: string | null) {
    const id = ++run.current;
    const current = () => id === run.current;
    let barcode = gescannt;
    setError(null);
    setFotoFehler(null);
    setStep({ kind: "reading", barcode, progress: null });

    // Ist auf dem Foto der Banderole auch der Strichcode zu sehen? Dann zuerst nachschlagen.
    if (!barcode) {
      const raw = await strichcodeAusFoto(file);
      if (!current()) return;
      barcode = raw ? normalizeGtin(raw) : null;
      if (barcode) {
        const res = await fetch(`/api/yarns/${barcode}`).catch(() => null);
        if (!current()) return;
        if (res?.ok) {
          setStep({ kind: "found", yarn: ((await res.json()) as { yarn: Yarn }).yarn });
          return;
        }
        setStep({ kind: "reading", barcode, progress: null });
      }
    }
    let image: Blob;
    try {
      image = await verkleinern(file);
    } catch {
      setError("Dieses Foto kann der Browser nicht öffnen. Bitte als JPEG oder PNG versuchen.");
      setStep({ kind: "unknown", barcode });
      return;
    }
    setPhotoUrl(URL.createObjectURL(image));

    let reading: LabelReading | null = null;
    let source: ReadingSource = "ocr";
    if (claudeAvailable) {
      const body = new FormData();
      body.append("image", image, "banderole.jpg");
      const res = await fetch("/api/label-reading", { method: "POST", body }).catch(() => null);
      if (res?.ok) {
        reading = ((await res.json()) as { reading: LabelReading }).reading;
        source = "claude";
      }
      // Sonst (Fehler, Limit, nicht lesbar): unten mit der Texterkennung im Browser weiter.
    }
    if (!current()) return;
    if (!reading) {
      try {
        const text = await recognizeLabelText(image, (p) => {
          if (current()) setStep({ kind: "reading", barcode, progress: p });
        });
        reading = parseLabelText(text, lines);
      } catch {
        if (!current()) return;
        setError("Texterkennung hat nicht geklappt. Du kannst die Angaben selbst eintippen.");
        setStep({ kind: "confirm", barcode, reading: EMPTY_READING, source: "manual" });
        return;
      }
    }
    if (!current()) return;

    // Kein Strichcode gescannt? Dann den von der Banderole nehmen, falls er lesbar war.
    const code = barcode ?? (reading.barcode ? normalizeGtin(reading.barcode) : null);
    if (!barcode && code) {
      const existing = await fetch(`/api/yarns/${code}`).catch(() => null);
      if (!current()) return;
      if (existing?.ok) {
        setStep({ kind: "found", yarn: ((await existing.json()) as { yarn: Yarn }).yarn });
        return;
      }
    }
    // Garn aus dem Garnkatalog? Dann fragen, statt alles abtippen zu lassen.
    if (reading.brand && reading.name) {
      const p = new URLSearchParams({ brand: reading.brand, name: reading.name, colorCode: reading.colorCode ?? "" });
      const treffer = await katalogSuche(p);
      if (!current()) return;
      if (treffer.length) {
        setStep({ kind: "katalog", barcode: code, treffer, gelesen: { reading, source } });
        return;
      }
    }
    setStep({ kind: "confirm", barcode: code, reading, source });
  }

  /** Ein Garn aus dem Katalog übernehmen: Angaben aus dem Shop, Partie (falls gelesen) bleibt. */
  const ausKatalog = (barcode: string | null, g: KatalogGarn, gelesen: LabelReading | null) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Quelle nicht ins Formular
    const { sourceUrl, ...felder } = g;
    setError(null);
    setStep({ kind: "confirm", barcode, reading: { ...EMPTY_READING, ...felder, dyeLot: gelesen?.dyeLot ?? null }, source: "katalog" });
  };

  const reset = (neueFarbeVon: YarnLine | null = null) => {
    run.current++;
    setError(null);
    setFotoLiest(false);
    setFotoFehler(null);
    setManualCode("");
    setTorch(false);
    setPhotoUrl(null);
    setWeitere(neueFarbeVon);
    setKnaeuel(1);
    setStep({ kind: "scan" });
  };
  const manuell = (barcode: string | null) => {
    setError(null);
    setPhotoUrl(null);
    setStep({ kind: "confirm", barcode, reading: EMPTY_READING, source: "manual", ohneStrichcode: barcode == null });
  };

  /** Ins eigene Material: Knäuel und Partie gehören der Person, die Angaben kommen aus dem Formular bzw. der Datenbank. */
  async function insMaterial(yarn: Yarn, anzahl: number, partie: string | null, ohneStrichcode = false): Promise<string | null> {
    const r = await garnHinzufuegen({
      barcode: ohneStrichcode ? null : yarn.barcode || null,
      brand: yarn.brand,
      name: yarn.name,
      colorName: yarn.colorName,
      colorCode: yarn.colorCode,
      colorHex: yarn.colorHex ?? farbeAusName(yarn.colorName),
      weightClass: yarn.weightClass,
      grams: yarn.grams,
      meters: yarn.meters,
      fiber: yarn.fiber,
      needleMm: yarn.needleMm,
      skeins: anzahl,
      dyeLot: partie,
    });
    if (!r.ok) return r.fehler;
    setStep({ kind: "saved", info: { yarn, stashId: r.daten!.id, zusammengelegt: r.daten!.zusammengelegt, knaeuel: anzahl, vorrat: r.daten!.vorrat } });
    fetchLines().then(setLines);
    return null;
  }

  /** Direkt im Klick nach der Kamera fragen: so zeigen auch strenge Browser (z. B. Safari) den Erlauben-Dialog. */
  async function erlaubeKamera() {
    setAsking(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia(VIDEO);
      stream.getTracks().forEach((t) => t.stop());
      setCameraProblem(null);
      setCameraKey((k) => k + 1);
    } catch (err) {
      setCameraProblem(toCameraProblem(err));
    } finally {
      setAsking(false);
    }
  }

  const leererRahmen = (
    <div className="flex flex-1 items-center justify-center">
      <Icon name="scan" size={160} className="text-white/50" />
    </div>
  );

  switch (step.kind) {
    case "scan":
    case "looking-up":
      return (
        <KameraScreen
          titel={weitere ? "Weitere Farbe" : "Garn scannen"}
          links={
            weitere ? (
              <button type="button" aria-label="Schliessen" onClick={() => reset()} className="flex size-11 cursor-pointer items-center justify-center text-white">
                <Icon name="x" />
              </button>
            ) : (
              <Link href="/material" aria-label="Schliessen" className="flex size-11 items-center justify-center text-white">
                <Icon name="x" />
              </Link>
            )
          }
          rechts={
            torchSupported && (
              <button
                type="button"
                aria-label={torch ? "Licht aus" : "Licht an"}
                aria-pressed={torch}
                onClick={() => setTorch((t) => !t)}
                className={`flex size-11 cursor-pointer items-center justify-center rounded-full ${torch ? "bg-white text-ink" : "text-white"}`}
              >
                <Icon name="flash" size={22} />
              </button>
            )
          }
          kamera={
            step.kind === "scan" && !cameraProblem ? (
              <BarcodeCamera key={cameraKey} onDetected={lookUp} onUnavailable={setCameraProblem} onTorchSupport={setTorchSupported} torch={torch} />
            ) : (
              leererRahmen
            )
          }
        >
          {step.kind === "looking-up" || fotoLiest ? (
            <p className="flex items-center gap-2 py-6 text-base leading-6" role="status">
              <Spinner /> {step.kind === "looking-up" ? `Suche ${step.barcode} …` : "Strichcode wird gelesen …"}
            </p>
          ) : (
            <>
              {cameraProblem ? (
                <>
                  <p role="alert" className="text-center text-base leading-6 text-text-sekundaer">
                    {cameraProblem.text}
                  </p>
                  <FotoButton stil="primaer" onPhoto={strichcodeFoto}>
                    Strichcode fotografieren
                  </FotoButton>
                  {fotoFehler && (
                    <p role="alert" className="text-center text-sm leading-5 text-status-fehler">
                      {fotoFehler}
                    </p>
                  )}
                  {cameraProblem.erneut && (
                    <Button stil="sekundaer" className="w-full" laedt={asking} onClick={erlaubeKamera}>
                      Kamera erlauben
                    </Button>
                  )}
                  {cameraProblem.hilfe && <p className="text-center text-sm leading-5 text-text-hinweis">{cameraProblem.hilfe}</p>}
                </>
              ) : (
                <p className="text-center text-sm leading-5 text-text-sekundaer">
                  {weitere
                    ? `Neue Farbe von ${weitere.name}: Strichcode in den Rahmen halten. Alle anderen Angaben werden übernommen.`
                    : "Strichcode in den Rahmen halten – wird automatisch erkannt."}
                </p>
              )}
              <form
                className="flex w-full items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  lookUp(manualCode);
                }}
              >
                <Feld label="Oder Strichcode eintippen" fehler={error}>
                  <input
                    className={`${eingabeClass(!!error)} font-mono`}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="z. B. 4012184210997"
                    value={manualCode}
                    onChange={(e) => {
                      setManualCode(e.target.value);
                      setError(null);
                    }}
                  />
                </Feld>
                <Button type="submit" stil="sekundaer" className={`shrink-0 px-5 ${error ? "mb-7" : ""}`}>
                  Suchen
                </Button>
              </form>
              <FotoButton stil="sekundaer" onPhoto={(f) => readPhoto(f, null)}>
                Banderole fotografieren
              </FotoButton>
              {!weitere && (
                <Button stil="text" className="w-full" onClick={() => manuell(null)}>
                  Ohne Strichcode erfassen
                </Button>
              )}
            </>
          )}
        </KameraScreen>
      );

    case "unknown":
      return (
        <KameraScreen
          titel="Garn scannen"
          links={
            <button type="button" aria-label="Zurück zum Scannen" onClick={() => reset(weitere)} className="flex size-11 cursor-pointer items-center justify-center text-white">
              <Icon name="x" />
            </button>
          }
          kamera={leererRahmen}
        >
          <Icon name="warn" size={28} />
          <h2 className="text-center text-lg leading-[26px] font-semibold">{step.barcode ? "Dieses Garn kennen wir noch nicht" : "Code nicht erkannt"}</h2>
          <p className="text-center text-sm leading-5 text-text-sekundaer">
            {step.barcode
              ? "Fotografiere die Banderole – wir lesen Garn, Lauflänge und Nadel für dich aus."
              : "Mehr Licht oder näher ran – oder fotografier die Banderole."}
          </p>
          {error && (
            <p role="alert" className="w-full rounded-md bg-grau-100 p-3 text-sm leading-5">
              ⚠ {error}
            </p>
          )}
          <FotoButton stil="primaer" onPhoto={(f) => readPhoto(f, step.barcode)}>
            Banderole fotografieren
          </FotoButton>
          <Button stil="sekundaer" className="w-full" onClick={() => setStep({ kind: "katalog", barcode: step.barcode, treffer: [], gelesen: null })}>
            Garn in der Liste suchen
          </Button>
          <Button stil="text" className="w-full" onClick={() => manuell(step.barcode)}>
            Manuell erfassen
          </Button>
        </KameraScreen>
      );

    case "katalog":
      return (
        <KatalogWahl
          barcode={step.barcode}
          start={step.treffer}
          ausBanderole={!!step.gelesen}
          onWahl={(g) => ausKatalog(step.barcode, g, step.gelesen?.reading ?? null)}
          onKeines={() =>
            step.gelesen
              ? setStep({ kind: "confirm", barcode: step.barcode, reading: step.gelesen.reading, source: step.gelesen.source })
              : manuell(step.barcode)
          }
          onZurueck={() => setStep({ kind: "unknown", barcode: step.barcode })}
        />
      );

    case "reading": {
      const prozent = step.progress === null ? null : Math.round(step.progress * 100);
      return (
        <main className="flex min-h-dvh flex-col bg-white" aria-live="polite">
          <div className="flex flex-col items-center gap-5 rounded-b-xl bg-grau-100 px-4 pt-4 pb-7">
            <h1 className="text-base leading-6 font-semibold">Banderole wird gelesen</h1>
            <div className="flex items-center gap-6">
              <div className="flex size-[104px] items-center justify-center rounded-full border-4 border-ink bg-white">
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-semibold">{prozent === null ? "…" : `${prozent} %`}</span>
                  <span className="text-xs text-text-hinweis">gelesen</span>
                </div>
              </div>
              <div className="platzhalter-kreuz size-[104px] overflow-hidden rounded-full">
                {photoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- lokales Foto (blob:)
                  <img src={photoUrl} alt="Foto der Banderole" className="size-full object-cover" />
                )}
              </div>
            </div>
            <p className="text-center text-sm leading-5 text-text-sekundaer">
              {claudeAvailable ? "KI liest aus" : "Texterkennung im Browser"} – dauert ein paar Sekunden
            </p>
          </div>
          <ul className="flex flex-col gap-2 px-4 pt-4">
            <LeseSchritt text="Foto" fertig={!!photoUrl} />
            <LeseSchritt text="Text erkennen" laeuft={!!photoUrl} prozent={prozent} />
            <LeseSchritt text="Garn, Lauflänge, Nadel zuordnen" />
          </ul>
          <div className="mt-auto flex justify-center px-4 pt-6 pb-8">
            <Button
              stil="sekundaer"
              className="px-8"
              onClick={() => {
                run.current++;
                setStep({ kind: "unknown", barcode: step.barcode });
              }}
            >
              Abbrechen
            </Button>
          </div>
        </main>
      );
    }

    case "confirm":
      return (
        <>
          {error && (
            <p role="alert" className="bg-grau-100 px-4 py-3 text-sm leading-5">
              ⚠ {error}
            </p>
          )}
          <YarnForm
            key={`${step.barcode}-${step.ohneStrichcode}`}
            barcode={step.barcode}
            reading={step.reading}
            source={step.source}
            photoUrl={photoUrl}
            lines={lines}
            mitKnaeuel
            ohneStrichcode={step.ohneStrichcode}
            titel={step.ohneStrichcode ? "Garn erfassen" : undefined}
            hinweis={
              step.ohneStrichcode
                ? "Garn ohne Strichcode: Es landet nur in deinem Material, nicht in der gemeinsamen Wolldatenbank."
                : weitere
                  ? "Übernimmt alle Angaben – du erfasst nur die neue Farbe."
                  : undefined
            }
            onSaved={async (yarn, daten: GarnDaten) => {
              setError(null);
              const problem = await insMaterial(yarn, daten.knaeuel, daten.partie, step.ohneStrichcode);
              if (problem) setError(`Im Material speichern hat nicht geklappt: ${problem}`);
            }}
            onCancel={() => (step.ohneStrichcode && startOhneStrichcode ? history.back() : reset(weitere))}
          />
        </>
      );

    case "edit":
      return (
        <YarnForm
          bearbeiten
          farbtonStart={step.yarn.colorHex ?? null}
          barcode={step.yarn.barcode}
          reading={readingFromYarn(step.yarn)}
          source="manual"
          photoUrl={null}
          lines={lines}
          onSaved={(yarn) => {
            setStep({ kind: "updated", yarn });
            fetchLines().then(setLines);
          }}
          onCancel={() => setStep(step.zurueck)}
        />
      );

    case "found":
    case "updated":
    case "saved": {
      const y = step.kind === "saved" ? step.info.yarn : step.yarn;
      const farbe = formatFarbe(y.colorCode, y.colorName);
      const farbwert = y.colorHex ?? farbeAusName(y.colorName);
      const linie: YarnLine = { brand: y.brand, name: y.name, weightClass: y.weightClass, grams: y.grams, meters: y.meters, fiber: y.fiber, needleMm: y.needleMm };
      return (
        <main className="flex min-h-dvh flex-col bg-white">
          <div className="flex flex-col rounded-b-xl bg-grau-100 px-1 pt-1 pb-6">
            <Kopfzeile onZurueck={() => reset()} />
            <div className="flex justify-center">
              <span className="flex size-32 items-center justify-center rounded-full" style={{ background: farbwert ?? "#cccccc" }}>
                {!farbwert && <Icon name="bild" size={36} className="text-grau-500" />}
              </span>
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-6">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="text-2xl leading-8 font-bold">{y.name}</h2>
                {y.brand && <Tag>{y.brand}</Tag>}
              </div>
              {y.barcode && (
                <button
                  type="button"
                  aria-label="Angaben bearbeiten"
                  onClick={() => setStep({ kind: "edit", yarn: y, zurueck: step })}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-grau-300"
                >
                  <Icon name="edit" size={18} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {farbe && <Chip punkt={farbwert ?? undefined}>{farbe}</Chip>}
              {step.kind === "saved" && <Tag icon="check" umrandet>Gespeichert</Tag>}
              {step.kind === "updated" && <Tag icon="check" umrandet>Änderungen gespeichert</Tag>}
            </div>
            <dl className="bg-white divide-y divide-grau-200 rounded-lg px-3">
              <Fakt label="Farbe" wert={farbe} />
              {step.kind === "saved" && <Fakt label="Anzahl" wert={step.info.zusammengelegt ? `${zahl(step.info.knaeuel)} dazugezählt, jetzt ${zahl(step.info.vorrat)} Knäuel` : `${zahl(step.info.knaeuel)} Knäuel`} />}
              <Fakt label="Zusammensetzung" wert={formatFaser(y.fiber)} />
              <Fakt label={<BegriffErklaert wort="Garndicke" />} wert={formatGarndicke(y.weightClass)} />
              <Fakt label="Gewicht" wert={y.grams != null ? `${String(y.grams)} g / Knäuel` : null} />
              <Fakt label={<BegriffErklaert wort="Lauflänge" />} wert={y.meters != null ? `${String(y.meters)} m / Knäuel` : null} />
              <Fakt label="Nadelstärke" wert={formatNadel(y.needleMm)} />
              {y.barcode && <Fakt label="Strichcode" wert={<span className="font-mono text-text-sekundaer">{y.barcode}</span>} />}
            </dl>

            {step.kind === "saved" ? (
              <div className="mt-auto flex flex-col gap-2 pt-2">
                <Link href={`/material/garn/${step.info.stashId}`} className={buttonClass("primaer", "w-full")}>
                  Zum Garnprofil
                </Link>
                <Button stil="sekundaer" className="w-full" onClick={() => reset(linie)}>
                  Weitere Farbe erfassen
                </Button>
                <p className="text-center text-xs text-text-hinweis">Übernimmt alle Angaben – du erfasst nur die neue Farbe.</p>
                <Button stil="text" className="w-full" onClick={() => reset()}>
                  Nächstes Garn scannen
                </Button>
              </div>
            ) : (
              <div className="mt-auto flex flex-col gap-3 pt-2">
                {y.barcode && <SchonImMaterial barcode={y.barcode} dazu={knaeuel} />}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-text-sekundaer">Anzahl Knäuel</span>
                  <Stepper label="Anzahl Knäuel" wert={knaeuel} min={1} schritt={1} max={999} eintippen onChange={setKnaeuel} />
                </div>
                {error && <p role="alert" className="rounded-md bg-grau-100 p-3 text-sm">⚠ {error}</p>}
                <Button
                  className="w-full"
                  laedt={speichert}
                  onClick={async () => {
                    setSpeichert(true);
                    const problem = await insMaterial(y, knaeuel, null);
                    setSpeichert(false);
                    setError(problem);
                  }}
                >
                  Zu meinem Material hinzufügen
                </Button>
                <Button stil="text" className="w-full" onClick={() => reset(weitere)}>
                  Nächstes Garn scannen
                </Button>
              </div>
            )}
          </div>
        </main>
      );
    }
  }
}

function Fakt({ label, wert }: { label: React.ReactNode; wert: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <dt className="text-sm text-text-sekundaer">{label}</dt>
      <dd className="text-right text-sm font-semibold">{wert || <span className="font-normal text-text-hinweis">Keine Angabe</span>}</dd>
    </div>
  );
}

/** Dunkler Vollbild-Screen mit Kamera-Leiste oben und Bottom Sheet unten (Lo-Fi: Scan-Flow). */
function KameraScreen({
  titel,
  links,
  rechts,
  kamera,
  children,
}: {
  titel: string;
  links: React.ReactNode;
  rechts?: React.ReactNode;
  kamera: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col bg-hintergrund-kamera">
      <div className="relative z-10 flex items-center gap-1 px-2 pt-2">
        {links}
        <h1 className="flex-1 text-center text-base leading-6 font-semibold text-white">{titel}</h1>
        <div className="flex size-11 items-center justify-center">{rechts}</div>
      </div>
      <div className="relative flex min-h-56 flex-1 flex-col">{kamera}</div>
      <BottomSheet>{children}</BottomSheet>
    </main>
  );
}

async function katalogSuche(p: URLSearchParams): Promise<KatalogGarn[]> {
  const res = await fetch(`/api/garnkatalog?${p}`).catch(() => null);
  return res?.ok ? ((await res.json()) as { garne: KatalogGarn[] }).garne : [];
}

/**
 * «Ist es dieses Garn?»: Treffer aus dem Garnkatalog (Schweizer Shops, ohne Strichcode) plus Suchfeld.
 * Wer eines wählt und speichert, verknüpft den gescannten Strichcode mit dem Garn – für alle.
 */
function KatalogWahl({
  barcode,
  start,
  ausBanderole,
  onWahl,
  onKeines,
  onZurueck,
}: {
  barcode: string | null;
  start: KatalogGarn[];
  ausBanderole: boolean;
  onWahl: (g: KatalogGarn) => void;
  onKeines: () => void;
  onZurueck: () => void;
}) {
  const [q, setQ] = useState("");
  const [treffer, setTreffer] = useState<KatalogGarn[]>(start);
  const [sucht, setSucht] = useState(false);
  const [gesucht, setGesucht] = useState(false);
  const nr = useRef(0);

  useEffect(() => {
    const wort = q.trim();
    if (wort.length < 2) return;
    const id = ++nr.current;
    const t = setTimeout(async () => {
      setSucht(true);
      const garne = await katalogSuche(new URLSearchParams({ q: wort }));
      if (id !== nr.current) return;
      setTreffer(garne);
      setSucht(false);
      setGesucht(true);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <main className="flex min-h-dvh flex-col bg-hintergrund-seite">
      <Kopfzeile titel={ausBanderole && !gesucht ? "Ist es dieses Garn?" : "Garn suchen"} onZurueck={onZurueck} />
      <div className="flex flex-1 flex-col gap-3 px-4 pt-2 pb-6">
        <p className="text-sm leading-5 text-text-sekundaer">
          {ausBanderole && !gesucht
            ? "Diese Garne passen zur Banderole. Tipp das richtige an – du kannst danach alles prüfen."
            : "Garne aus Schweizer Shops. Suche nach Marke, Garn und Farbnummer, z. B. «Lang Merino 150 107»."}
          {barcode && " Beim Speichern merkt sich Yarnit den Strichcode für alle."}
        </p>
        <Feld label="Suchen">
          <input
            className={eingabeClass()}
            type="search"
            autoComplete="off"
            placeholder="Marke, Garn, Farbe"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </Feld>
        {sucht && (
          <p className="flex items-center gap-2 text-sm" role="status">
            <Spinner size={14} /> Suche …
          </p>
        )}
        <ul className="flex flex-col gap-2" aria-label="Treffer">
          {treffer.map((g) => (
            <li key={g.sourceUrl}>
              <button
                type="button"
                onClick={() => onWahl(g)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-grau-200 bg-white px-4 py-3 text-left"
              >
                <span className="size-6 shrink-0 rounded-full border border-grau-200" style={{ background: farbeAusName(g.colorName) ?? "#e5e5e5" }} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base leading-6 font-medium">
                    {g.brand} {g.name}
                  </span>
                  <span className="truncate text-sm leading-5 text-text-sekundaer">
                    {[formatFarbe(g.colorCode, g.colorName), g.meters && g.grams ? `${g.grams} g / ${g.meters} m` : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <Icon name="weiter" size={18} />
              </button>
            </li>
          ))}
        </ul>
        {gesucht && !sucht && treffer.length === 0 && <p className="text-sm leading-5 text-text-sekundaer">Nichts gefunden. Versuch es mit weniger Wörtern.</p>}
        <Button stil="text" className="mt-auto w-full" onClick={onKeines}>
          {ausBanderole ? "Keines davon – Angaben selbst prüfen" : "Nicht dabei – manuell erfassen"}
        </Button>
      </div>
    </main>
  );
}

/** Bekannte Garnlinien für Vorschläge und zum Erkennen von Marke/Name im Text. */
async function fetchLines(): Promise<YarnLine[]> {
  const res = await fetch("/api/yarns").catch(() => null);
  return res?.ok ? ((await res.json()) as { lines: YarnLine[] }).lines : [];
}

/** Sieht aus wie ein Button, öffnet aber Kamera bzw. Fotoauswahl. */
function FotoButton({ stil, onPhoto, children }: { stil: "primaer" | "sekundaer"; onPhoto: (file: File) => void; children: React.ReactNode }) {
  return (
    <label className={buttonClass(stil, "w-full text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink")}>
      {children}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPhoto(file);
        }}
      />
    </label>
  );
}

/** Eine Zeile in der Liste «Banderole wird gelesen». */
function LeseSchritt({ text, fertig, laeuft, prozent }: { text: string; fertig?: boolean; laeuft?: boolean; prozent?: number | null }) {
  const aktiv = fertig || laeuft;
  return (
    <li className="flex flex-col gap-2 rounded-lg bg-grau-100 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className={`size-1.5 rounded-full ${aktiv ? "bg-ink" : "bg-grau-400"}`} />
        <span className={`flex-1 text-sm leading-5 font-medium ${aktiv ? "" : "text-text-hinweis"}`}>{text}</span>
        {fertig ? (
          <span aria-label="fertig">✓</span>
        ) : laeuft ? (
          <span className="text-sm">{prozent == null ? <Spinner size={14} /> : `${prozent} %`}</span>
        ) : (
          <span className="text-sm text-text-hinweis">…</span>
        )}
      </div>
      {laeuft && !fertig && prozent != null && (
        <div className="h-1 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${prozent}%` }} />
        </div>
      )}
    </li>
  );
}


/** Hinweis vor dem Hinzufügen, wenn das Garn (gleicher Strichcode) schon im Material ist (Usability-Test P2-02). */
function SchonImMaterial({ barcode, dazu }: { barcode: string; dazu: number }) {
  const [vorrat, setVorrat] = useState<number | null>(null);
  useEffect(() => {
    let aktiv = true;
    vorratZuStrichcode(barcode).then((v) => aktiv && setVorrat(v), () => {});
    return () => {
      aktiv = false;
    };
  }, [barcode]);
  if (vorrat == null) return null;
  return (
    <p role="status" className="rounded-md bg-salbei-100 p-3 text-sm leading-5 text-ink">
      Schon in deinem Material: {zahl(vorrat)} Knäuel. Nach dem Hinzufügen: {zahl(vorrat + dazu)}.
    </p>
  );
}
