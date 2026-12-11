"use client";

import { useEffect, useRef, useState } from "react";
import { BarcodeDetector, prepareZXingModule } from "barcode-detector/ponyfill";

let zxingPrepared = false;
function prepareOnce() {
  if (zxingPrepared) return;
  zxingPrepared = true;
  // .wasm von unserem Server statt vom CDN laden (siehe scripts/copy-zxing-wasm.mjs).
  prepareZXingModule({
    overrides: {
      locateFile: (file: string, prefix: string) => (file.endsWith(".wasm") ? `/zxing/${file}` : prefix + file),
    },
  });
}

type Props = { onDetected: (code: string) => void };

/** Kamerabild mit laufender Strichcode-Erkennung (EAN-13, EAN-8, UPC-A). */
export default function BarcodeCamera({ onDetected }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Dieser Browser gibt keinen Kamerazugriff (nur über https oder localhost möglich).");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        setError("Kein Zugriff auf die Kamera. Du kannst den Strichcode unten eintippen.");
        return;
      }
      if (stopped) return stream.getTracks().forEach((t) => t.stop());

      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play().catch(() => {});

      prepareOnce();
      const detector = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a"] });

      const tick = async () => {
        if (stopped) return;
        if (video.readyState >= 2) {
          try {
            const [hit] = await detector.detect(video);
            if (hit?.rawValue && !stopped) {
              onDetectedRef.current(hit.rawValue);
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

  if (error) {
    return <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>;
  }
  return (
    <div className="relative overflow-hidden rounded-xl bg-black">
      <video ref={videoRef} className="aspect-[4/3] w-full object-cover" muted playsInline />
      <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-white/80" />
    </div>
  );
}
