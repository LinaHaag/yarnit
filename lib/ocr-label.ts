"use client";

import { createWorker, type Worker } from "tesseract.js";

/**
 * Texterkennung im Browser mit Tesseract.js. Kostenlos, kein Server, das Foto verlässt das Gerät nicht.
 * Alle Dateien kommen von unserem Server (public/tesseract, siehe scripts/copy-vendor-assets.mjs).
 * Beim ersten Mal lädt der Browser ca. 8 MB (Kern + deutsche und englische Sprachdaten), danach aus dem Cache.
 */

let workerPromise: Promise<Worker> | null = null;
let onProgress: ((p: number) => void) | null = null;

function getWorker(): Promise<Worker> {
  workerPromise ??= createWorker(["deu", "eng"], 1, {
    workerPath: "/tesseract/worker.min.js",
    corePath: "/tesseract/core",
    langPath: "/tesseract/lang",
    logger: (m) => {
      if (m.status === "recognizing text") onProgress?.(m.progress);
    },
  }).catch((err) => {
    workerPromise = null;
    throw err;
  });
  return workerPromise;
}

/** Erkennt den Text auf dem Foto. progress geht von 0 bis 1. */
export async function recognizeLabelText(image: Blob, progress?: (p: number) => void): Promise<string> {
  const worker = await getWorker();
  onProgress = progress ?? null;
  try {
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    onProgress = null;
  }
}
