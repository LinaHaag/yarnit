"use client";

import { useCallback, useEffect, useState } from "react";
import BarcodeCamera from "./barcode-camera";
import YarnForm from "./yarn-form";
import YarnCard from "./yarn-card";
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
  | { kind: "saved"; yarn: Yarn };

export default function Scanner() {
  const [step, setStep] = useState<Step>({ kind: "scan" });
  const [error, setError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [claudeAvailable, setClaudeAvailable] = useState(false);
  const [lines, setLines] = useState<YarnLine[]>([]);

  useEffect(() => {
    fetch("/api/label-reading")
      .then((r) => r.json())
      .then((d: { claude: boolean }) => setClaudeAvailable(d.claude))
      .catch(() => {});
    fetchLines().then(setLines);
  }, []);

  const lookUp = useCallback(async (raw: string) => {
    const barcode = normalizeGtin(raw);
    if (!barcode) {
      setError("Das ist kein gültiger Strichcode.");
      return;
    }
    setError(null);
    setStep({ kind: "looking-up", barcode });
    const res = await fetch(`/api/yarns/${barcode}`);
    if (res.ok) {
      const { yarn } = (await res.json()) as { yarn: Yarn };
      setStep({ kind: "found", yarn });
    } else if (res.status === 404) {
      setStep({ kind: "unknown", barcode });
    } else {
      setError("Nachschlagen fehlgeschlagen.");
      setStep({ kind: "scan" });
    }
  }, []);

  async function readPhoto(file: File, barcode: string | null) {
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
    if (!reading) {
      try {
        const text = await recognizeLabelText(image, (p) => setStep({ kind: "reading", barcode, progress: p }));
        reading = parseLabelText(text, lines);
      } catch {
        setError("Texterkennung fehlgeschlagen. Du kannst die Angaben selbst eintippen.");
        setStep({ kind: "confirm", barcode, reading: EMPTY_READING, source: "manual" });
        return;
      }
    }

    // Kein Strichcode gescannt? Dann den von der Banderole nehmen, falls er lesbar war.
    const code = barcode ?? (reading.barcode ? normalizeGtin(reading.barcode) : null);
    if (!barcode && code) {
      const existing = await fetch(`/api/yarns/${code}`);
      if (existing.ok) {
        setStep({ kind: "found", yarn: ((await existing.json()) as { yarn: Yarn }).yarn });
        return;
      }
    }
    setStep({ kind: "confirm", barcode: code, reading, source });
  }

  const reset = () => {
    setError(null);
    setManualCode("");
    setStep({ kind: "scan" });
  };

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {step.kind === "scan" && (
        <>
          <p className="text-zinc-600">Halte den Strichcode der Banderole in den Rahmen.</p>
          <BarcodeCamera onDetected={lookUp} />
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              lookUp(manualCode);
            }}
          >
            <input
              className="flex-1 rounded-lg border border-zinc-300 px-3 py-2"
              inputMode="numeric"
              placeholder="Strichcode eintippen"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
            />
            <button className="rounded-lg bg-zinc-900 px-4 py-2 text-white">Suchen</button>
          </form>
          <PhotoButton label="Kein Strichcode? Banderole fotografieren" onPhoto={(f) => readPhoto(f, null)} secondary />
        </>
      )}

      {step.kind === "looking-up" && <p>Suche {step.barcode} …</p>}

      {step.kind === "found" && (
        <>
          <p className="font-medium text-emerald-700">Gefunden!</p>
          <YarnCard yarn={step.yarn} />
          <button className="rounded-lg border border-zinc-300 px-4 py-2" onClick={reset}>
            Nächstes Garn scannen
          </button>
        </>
      )}

      {step.kind === "unknown" && (
        <>
          <p>
            {step.barcode ? (
              <>
                Strichcode <span className="font-mono">{step.barcode}</span> kennen wir noch nicht.
              </>
            ) : (
              "Wir brauchen ein Foto der Banderole."
            )}{" "}
            Fotografiere die Banderole, dann füllen wir die Angaben für dich aus.
          </p>
          <PhotoButton label="Banderole fotografieren" onPhoto={(f) => readPhoto(f, step.barcode)} />
          <button
            className="rounded-lg border border-zinc-300 px-4 py-3"
            onClick={() => setStep({ kind: "confirm", barcode: step.barcode, reading: EMPTY_READING, source: "manual" })}
          >
            Ohne Foto selbst ausfüllen
          </button>
          <button className="text-sm text-zinc-600 underline" onClick={reset}>
            Abbrechen
          </button>
        </>
      )}

      {step.kind === "reading" && (
        <div className="flex flex-col gap-2">
          <p>Banderole wird gelesen … das dauert ein paar Sekunden.</p>
          {step.progress !== null && (
            <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
              <div className="h-full bg-zinc-900 transition-all" style={{ width: `${Math.round(step.progress * 100)}%` }} />
            </div>
          )}
        </div>
      )}

      {step.kind === "confirm" && (
        <YarnForm
          barcode={step.barcode}
          reading={step.reading}
          source={step.source}
          lines={lines}
          onSaved={(yarn) => {
            setStep({ kind: "saved", yarn });
            fetchLines().then(setLines);
          }}
          onCancel={reset}
        />
      )}

      {step.kind === "saved" && (
        <>
          <p className="font-medium text-emerald-700">Gespeichert. Danke! Ab jetzt erkennen alle dieses Garn am Strichcode.</p>
          <YarnCard yarn={step.yarn} />
          <button className="rounded-lg bg-zinc-900 px-4 py-2 text-white" onClick={reset}>
            Nächstes Garn scannen
          </button>
        </>
      )}
    </div>
  );
}

/** Bekannte Garnlinien für Vorschläge und zum Erkennen von Marke/Name im Text. */
async function fetchLines(): Promise<YarnLine[]> {
  const res = await fetch("/api/yarns").catch(() => null);
  return res?.ok ? ((await res.json()) as { lines: YarnLine[] }).lines : [];
}

function PhotoButton({
  label,
  onPhoto,
  secondary,
}: {
  label: string;
  onPhoto: (file: File) => void;
  secondary?: boolean;
}) {
  return (
    <label
      className={
        secondary
          ? "cursor-pointer text-center text-sm text-zinc-600 underline"
          : "cursor-pointer rounded-lg bg-zinc-900 px-4 py-3 text-center text-white"
      }
    >
      {label}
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
