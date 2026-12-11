"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import BarcodeCamera, { VIDEO, cameraProblem as toCameraProblem, type CameraProblem } from "./barcode-camera";
import YarnForm, { barcodeProblem, readingFromYarn } from "./yarn-form";
import YarnCard, { formatFarbe } from "./yarn-card";
import { farbeAusName, hellerTon } from "@/lib/garnfarbe";
import { Badge, BottomSheet, Button, Chip, Feld, Icon, Knaeuel, Ring, Spinner, buttonClass, eingabeClass } from "./ui";
import { normalizeGtin } from "@/lib/gtin";
import { recognizeLabelText } from "@/lib/ocr-label";
import { parseLabelText } from "@/lib/parse-label-text";
import type { LabelReading, Yarn, YarnLine } from "@/lib/yarn-schema";

/** Woher die Werte im Formular kommen: bestimmt den Hinweis über dem Formular. */
export type ReadingSource = "claude" | "ocr" | "manual";

const EMPTY_READING: LabelReading = {
  brand: null, name: null, colorName: null, colorCode: null, dyeLot: null, weightClass: null,
  grams: null, meters: null, fiber: [], needleMm: null, barcode: null,
};

type Step =
  | { kind: "scan" }
  | { kind: "looking-up"; barcode: string }
  | { kind: "found"; yarn: Yarn }
  | { kind: "unknown"; barcode: string | null }
  | { kind: "reading"; barcode: string | null; progress: number | null }
  | { kind: "confirm"; barcode: string | null; reading: LabelReading; source: ReadingSource }
  | { kind: "saved"; yarn: Yarn }
  | { kind: "edit"; yarn: Yarn; from: "found" | "saved" }
  | { kind: "updated"; yarn: Yarn };

export default function Scanner() {
  const [step, setStep] = useState<Step>({ kind: "scan" });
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

  const lookUp = useCallback(async (raw: string) => {
    const barcode = normalizeGtin(raw);
    if (!barcode) {
      setError(barcodeProblem(raw));
      return;
    }
    setError(null);
    setStep({ kind: "looking-up", barcode });
    const res = await fetch(`/api/yarns/${barcode}`).catch(() => null);
    if (res?.ok) {
      const { yarn } = (await res.json()) as { yarn: Yarn };
      setStep({ kind: "found", yarn });
    } else if (res?.status === 404) {
      setStep({ kind: "unknown", barcode });
    } else {
      setError("Nachschlagen hat nicht geklappt. Bitte nochmals versuchen.");
      setStep({ kind: "scan" });
    }
  }, []);

  async function readPhoto(file: File, barcode: string | null) {
    const id = ++run.current;
    const current = () => id === run.current;
    setError(null);
    setStep({ kind: "reading", barcode, progress: null });
    let image: Blob;
    try {
      image = await shrinkImage(file);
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
    setStep({ kind: "confirm", barcode: code, reading, source });
  }

  const reset = () => {
    run.current++;
    setError(null);
    setManualCode("");
    setTorch(false);
    setPhotoUrl(null);
    setStep({ kind: "scan" });
  };
  const manuell = (barcode: string | null) => {
    setError(null);
    setPhotoUrl(null);
    setStep({ kind: "confirm", barcode, reading: EMPTY_READING, source: "manual" });
  };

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
      <Icon name="scan" size={200} className="text-text-auf-dunkel/40" />
    </div>
  );

  switch (step.kind) {
    case "scan":
    case "looking-up":
      return (
        <KameraScreen
          titel="Wolle scannen"
          links={
            <Link href="/" aria-label="Schliessen" className="flex size-11 items-center justify-center text-text-auf-dunkel">
              <Icon name="x" />
            </Link>
          }
          rechts={
            torchSupported && (
              <button
                type="button"
                aria-label={torch ? "Licht aus" : "Licht an"}
                aria-pressed={torch}
                onClick={() => setTorch((t) => !t)}
                className={`flex size-11 cursor-pointer items-center justify-center rounded-full text-text-auf-dunkel ${torch ? "bg-marke-primaer" : ""}`}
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
          {step.kind === "looking-up" ? (
            <p className="flex items-center gap-2 py-6 text-base leading-6 text-text-primaer" role="status">
              <Spinner /> Suche {step.barcode} …
            </p>
          ) : (
            <>
              {cameraProblem ? (
                <>
                  <p role="alert" className="text-center text-base leading-6 text-text-sekundaer">
                    {cameraProblem.text}
                  </p>
                  {cameraProblem.erneut && (
                    <Button className="w-full" laedt={asking} onClick={erlaubeKamera}>
                      Kamera erlauben
                    </Button>
                  )}
                  {cameraProblem.hilfe && <p className="text-center text-sm leading-5 text-text-hinweis">{cameraProblem.hilfe}</p>}
                </>
              ) : (
                <p className="text-center text-base leading-6 text-text-sekundaer">Halte den Strichcode der Banderole in den Rahmen.</p>
              )}
              <form
                className="flex w-full items-start gap-2"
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
                <Button type="submit" stil={cameraProblem?.erneut ? "sekundaer" : "primaer"} className="mt-6 shrink-0 px-5">
                  Suchen
                </Button>
              </form>
              <FotoButton stil="sekundaer" onPhoto={(f) => readPhoto(f, null)}>
                Banderole fotografieren
              </FotoButton>
            </>
          )}
        </KameraScreen>
      );

    case "unknown":
      return (
        <KameraScreen
          titel="Wolle scannen"
          links={
            <button type="button" aria-label="Zurück zum Scannen" onClick={reset} className="flex size-11 cursor-pointer items-center justify-center text-text-auf-dunkel">
              <Icon name="x" />
            </button>
          }
          kamera={leererRahmen}
        >
          <Icon name="warn" size={32} className="text-text-primaer" />
          <h2 className="text-center text-lg leading-[26px] font-semibold text-text-primaer">
            {step.barcode ? "Dieses Garn kennen wir noch nicht" : "Code nicht erkannt"}
          </h2>
          <p className="text-center text-base leading-6 text-text-sekundaer">
            {step.barcode ? (
              <>
                Strichcode <span className="font-mono">{step.barcode}</span> ist neu. Fotografier die Banderole, dann füllen wir die Angaben für dich aus.
              </>
            ) : (
              "Mehr Licht oder näher ran – oder fotografier die Banderole."
            )}
          </p>
          {error && (
            <p role="alert" className="w-full rounded-m bg-status-fehler-weich p-3 text-sm leading-5 text-status-fehler">
              ⚠ {error}
            </p>
          )}
          <FotoButton stil="primaer" onPhoto={(f) => readPhoto(f, step.barcode)}>
            Banderole fotografieren
          </FotoButton>
          <Button stil="sekundaer" className="w-full" onClick={() => manuell(step.barcode)}>
            Manuell erfassen
          </Button>
        </KameraScreen>
      );

    case "reading": {
      const prozent = step.progress === null ? null : Math.round(step.progress * 100);
      return (
        <main className="flex min-h-dvh flex-col bg-hintergrund-seite" aria-live="polite">
          <div className="flex flex-col items-center gap-5 rounded-b-xl bg-pink px-4 pt-2 pb-7">
            <div className="flex w-full items-center gap-1">
              <span className="size-11" />
              <h1 className="flex-1 text-center text-base leading-6 font-semibold text-text-primaer">Banderole wird gelesen</h1>
              <span className="size-11" />
            </div>
            <div className="flex items-center gap-6">
              <div className="flex size-[104px] items-center justify-center rounded-full bg-white">
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-medium text-text-primaer">{prozent === null ? "…" : `${prozent} %`}</span>
                  <span className="text-xs text-text-hinweis">gelesen</span>
                </div>
              </div>
              <div className="size-[104px] overflow-hidden rounded-full border-2 border-white/60 bg-white/20">
                {photoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- lokales Foto (blob:)
                  <img src={photoUrl} alt="Foto der Banderole" className="size-full object-cover" />
                )}
              </div>
            </div>
            <p className="text-center text-sm leading-5 text-text-primaer">
              {claudeAvailable ? "KI liest aus" : "Texterkennung im Browser"} · dauert ein paar Sekunden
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
              className="rounded-full px-8"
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
            <p role="alert" className="bg-status-warnung-weich px-4 py-3 text-sm leading-5 text-status-warnung">
              ⚠ {error}
            </p>
          )}
          <YarnForm
            barcode={step.barcode}
            reading={step.reading}
            source={step.source}
            photoUrl={photoUrl}
            lines={lines}
            onSaved={(yarn) => {
              setError(null);
              setStep({ kind: "saved", yarn });
              fetchLines().then(setLines);
            }}
            onCancel={reset}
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
          onCancel={() => setStep({ kind: step.from, yarn: step.yarn })}
        />
      );

    case "found":
    case "saved":
    case "updated": {
      const y = step.yarn;
      const farbe = formatFarbe(y.colorCode, y.colorName);
      const erkannt = y.colorHex ?? farbeAusName(y.colorName);
      const farbwert = erkannt ?? "#9a9ea8";
      const flaeche = erkannt ? hellerTon(erkannt) : "#f3ede3"; // ohne Farbe: beige
      return (
        <main className="flex min-h-dvh flex-col bg-hintergrund-seite">
          <div className="relative flex flex-col rounded-b-xl px-1 pt-2 pb-4" style={{ backgroundColor: flaeche }}>
            <div className="flex items-center">
              <button type="button" aria-label="Zurück zum Scannen" onClick={reset} className="flex size-11 cursor-pointer items-center justify-center rounded-full text-text-primaer">
                <Icon name="back" />
              </button>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Knaeuel size={132} farbe={farbwert} />
              {!erkannt && (
                <button
                  type="button"
                  onClick={() => setStep({ kind: "edit", yarn: y, from: step.kind === "found" ? "found" : "saved" })}
                  className="cursor-pointer rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-text-primaer"
                >
                  Farbe wählen
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-4 px-4 pt-3 pb-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs leading-4 text-text-hinweis">{y.brand}</span>
              <h2 className="text-[28px] leading-9 font-semibold text-text-primaer">{y.name}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {farbe && <Chip punkt={farbwert}>{farbe}</Chip>}
              {step.kind !== "found" && (
                <Badge typ="erfolg">✓ {step.kind === "saved" ? "Gespeichert · ab jetzt erkennen alle dieses Garn" : "Änderungen gespeichert"}</Badge>
              )}
            </div>
            <div className="flex justify-around py-1">
              <Ring wert={y.grams != null ? String(y.grams).replace(".", ",") : "–"} label="Gramm" farbe="var(--color-gelb)" anteil={y.grams != null ? 0.8 : 0} />
              <Ring wert={y.meters != null ? String(y.meters).replace(".", ",") : "–"} label="Meter" farbe="var(--color-tuerkis)" anteil={y.meters != null ? 0.8 : 0} />
              <Ring
                wert={y.needleMm ? String(y.needleMm.min === y.needleMm.max ? y.needleMm.min : `${y.needleMm.min}–${y.needleMm.max}`).replace(/\./g, ",") : "–"}
                label="mm Nadel"
                farbe="var(--color-pink)"
                anteil={y.needleMm ? 0.8 : 0}
              />
            </div>
            <YarnCard yarn={y} ohneKennzahlen />
            <Button stil="sekundaer" className="w-full" onClick={() => setStep({ kind: "edit", yarn: y, from: step.kind === "found" ? "found" : "saved" })}>
              <Icon name="edit" size={20} />
              Angaben bearbeiten
            </Button>
            <p className="text-center text-sm leading-5 text-text-hinweis">Stimmt etwas nicht? Du kannst es korrigieren.</p>
            <Button className="mt-auto w-full" onClick={reset}>
              Nächstes Garn scannen
            </Button>
          </div>
        </main>
      );
    }
  }
}

/** Dunkler Vollbild-Screen mit Kamera-Leiste oben und Bottom Sheet unten (Figma: Scan-Flow). */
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
        <h1 className="flex-1 text-center text-lg leading-[26px] font-semibold text-text-auf-dunkel">{titel}</h1>
        <div className="flex size-11 items-center justify-center">{rechts}</div>
      </div>
      <div className="relative flex min-h-64 flex-1 flex-col">{kamera}</div>
      <BottomSheet>{children}</BottomSheet>
    </main>
  );
}

/** Bekannte Garnlinien für Vorschläge und zum Erkennen von Marke/Name im Text. */
async function fetchLines(): Promise<YarnLine[]> {
  const res = await fetch("/api/yarns").catch(() => null);
  return res?.ok ? ((await res.json()) as { lines: YarnLine[] }).lines : [];
}

/** Sieht aus wie ein Button, öffnet aber Kamera bzw. Fotoauswahl. */
function FotoButton({
  stil,
  onPhoto,
  children,
}: {
  stil: "primaer" | "sekundaer";
  onPhoto: (file: File) => void;
  children: React.ReactNode;
}) {
  return (
    <label className={buttonClass(stil, "w-full text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-rahmen-fokus")}>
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

/** Verkleinert ein Foto auf max. 1600 px Kantenlänge als JPEG (unter dem 5-MB-Limit, schneller Upload). */
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Foto konnte nicht verarbeitet werden."))), "image/jpeg", 0.85),
  );
}

/** Eine Zeile in der Liste «Banderole wird gelesen». */
function LeseSchritt({ text, fertig, laeuft, prozent }: { text: string; fertig?: boolean; laeuft?: boolean; prozent?: number | null }) {
  const aktiv = fertig || laeuft;
  return (
    <li className="flex flex-col gap-2 rounded-l bg-surface-alt px-4 py-3">
      <div className="flex items-center gap-3">
        <span className={`size-1.5 rounded-full ${aktiv ? "bg-tuerkis" : "bg-ink-muted"}`} />
        <span className={`flex-1 text-sm leading-5 font-medium ${aktiv ? "text-text-primaer" : "text-text-hinweis"}`}>{text}</span>
        {fertig ? (
          <span className="text-text-marke" aria-label="fertig">✓</span>
        ) : laeuft ? (
          <span className="text-sm text-text-primaer">{prozent == null ? <Spinner size={14} /> : `${prozent} %`}</span>
        ) : (
          <span className="text-sm text-text-hinweis">…</span>
        )}
      </div>
      {laeuft && !fertig && prozent != null && (
        <div className="h-1 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-pink transition-all" style={{ width: `${prozent}%` }} />
        </div>
      )}
    </li>
  );
}
