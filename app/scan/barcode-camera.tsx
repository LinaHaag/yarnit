"use client";

import { useEffect, useRef, useState } from "react";
import { BarcodeDetector, prepareZXingModule } from "barcode-detector/ponyfill";
import { Icon } from "@/app/ui/bausteine";

let zxingPrepared = false;
function prepareOnce() {
  if (zxingPrepared) return;
  zxingPrepared = true;
  // .wasm von unserem Server statt vom CDN laden (siehe scripts/copy-vendor-assets.mjs).
  prepareZXingModule({
    overrides: {
      locateFile: (file: string, prefix: string) => (file.endsWith(".wasm") ? `/zxing/${file}` : prefix + file),
    },
  });
}

/** Warum die Kamera nicht läuft. `erneut`: ob ein Knopf «Kamera erlauben» Sinn ergibt. */
export type CameraProblem = { text: string; erneut: boolean; hilfe?: string };

const FORMATE = ["ean_13", "ean_8", "upc_a"] as const;

/**
 * Strichcode aus einem Foto lesen: für Browser ohne Live-Kamera (z. B. App-Browser auf dem iPhone) und
 * für Fotos der Banderole. `null`, wenn keiner erkannt wird.
 */
export async function strichcodeAusFoto(bild: Blob): Promise<string | null> {
  prepareOnce();
  try {
    const treffer = await new BarcodeDetector({ formats: [...FORMATE] }).detect(bild);
    return treffer.find((t) => t.rawValue)?.rawValue ?? null;
  } catch {
    return null;
  }
}

/** iPhone/iPad in einem App-Browser (Instagram, Facebook, Google-App, eingebettete Ansichten): dort fehlt oft die Live-Kamera. */
export function appBrowserAufIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) && (!/Safari\//.test(ua) || /FBAN|FBAV|Instagram|GSA\/|Line\//.test(ua));
}

export const VIDEO: MediaStreamConstraints = { video: { facingMode: { ideal: "environment" } }, audio: false };

const SAFARI_TIPP = "Live scannen geht in Safari: über «…» oder «Teilen» → «In Safari öffnen».";

/** Übersetzt einen getUserMedia-Fehler in eine verständliche Meldung. */
export function cameraProblem(err: unknown): CameraProblem {
  const name = (err as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return {
      text: "Yarnit darf die Kamera noch nicht benutzen.",
      erneut: true,
      hilfe: appBrowserAufIos()
        ? SAFARI_TIPP
        : "Fragt der Browser nicht nach? Erlaube die Kamera in den Website-Einstellungen (Symbol links neben der Adresse) und lade die Seite neu.",
    };
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return { text: "Keine Kamera gefunden. Du kannst den Strichcode eintippen.", erneut: false };
  if (name === "NotReadableError")
    return { text: "Die Kamera wird gerade von einer anderen App benutzt. Schliess sie und tippe auf «Kamera erlauben».", erneut: true };
  return { text: "Kein Zugriff auf die Kamera. Tippe auf «Kamera erlauben» oder gib den Strichcode ein.", erneut: true };
}

type Props = {
  onDetected: (code: string) => void;
  /** Kamera nicht verfügbar: Grund für die Anzeige im Bottom Sheet. */
  onUnavailable: (problem: CameraProblem) => void;
  /** Ob das Gerät eine Taschenlampe hat (nur dann zeigen wir den Blitz-Knopf). */
  onTorchSupport: (supported: boolean) => void;
  torch: boolean;
};

/** Kamerabild mit laufender Strichcode-Erkennung (EAN-13, EAN-8, UPC-A) und Scan-Rahmen. */
export default function BarcodeCamera({ onDetected, onUnavailable, onTorchSupport, torch }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const callbacks = useRef({ onDetected, onUnavailable, onTorchSupport });
  const [running, setRunning] = useState(false);

  useEffect(() => {
    callbacks.current = { onDetected, onUnavailable, onTorchSupport };
  }, [onDetected, onUnavailable, onTorchSupport]);

  useEffect(() => {
    const track = trackRef.current;
    if (!running || !track) return;
    track.applyConstraints({ advanced: [{ torch } as MediaTrackConstraintSet] }).catch(() => {});
  }, [torch, running]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        callbacks.current.onUnavailable({
          text: "In diesem Browser geht Live-Scannen nicht. Fotografiere den Strichcode oder tippe ihn ein.",
          erneut: false,
          hilfe: appBrowserAufIos() ? SAFARI_TIPP : undefined,
        });
        return;
      }
      try {
        // Fragt beim ersten Mal direkt nach der Erlaubnis.
        stream = await navigator.mediaDevices.getUserMedia(VIDEO);
      } catch (err) {
        callbacks.current.onUnavailable(cameraProblem(err));
        return;
      }
      if (stopped) return stream.getTracks().forEach((t) => t.stop());

      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play().catch(() => {});
      const track = stream.getVideoTracks()[0] ?? null;
      trackRef.current = track;
      const caps = (track?.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean };
      callbacks.current.onTorchSupport(!!caps.torch);
      setRunning(true);

      prepareOnce();
      const detector = new BarcodeDetector({ formats: [...FORMATE] });

      const tick = async () => {
        if (stopped) return;
        if (video.readyState >= 2) {
          try {
            const [hit] = await detector.detect(video);
            if (hit?.rawValue && !stopped) {
              callbacks.current.onDetected(hit.rawValue);
              return;
            }
          } catch {
            // Einzelne Frames dürfen fehlschlagen.
          }
        }
        timer = setTimeout(tick, 250);
      };
      tick();
    }

    start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden">
      <video
        ref={videoRef}
        className={`absolute inset-0 size-full object-cover transition-opacity ${running ? "opacity-100" : "opacity-0"}`}
        muted
        playsInline
      />
      <Icon name="scan" size={200} className="relative text-text-auf-dunkel" />
    </div>
  );
}
