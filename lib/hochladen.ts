/**
 * Hochladen aus dem Browser: Fotos werden vorher auf max. 1600 px verkleinert (JPEG), PDFs gehen unverändert.
 * Gibt den Pfad im privaten Bucket zurück, den die Aktionen dann speichern.
 */
export type Hochgeladen = { pfad: string; url: string | null; name: string; bytes: number };

export async function hochladen(datei: File | Blob, zweck: "garn" | "zubehoer" | "pattern" | "projekt" | "notiz", name = "datei"): Promise<Hochgeladen> {
  const body = new FormData();
  const istBild = datei.type.startsWith("image/");
  const inhalt = istBild ? await verkleinern(datei) : datei;
  body.append("datei", inhalt, datei instanceof File ? datei.name : name);
  body.append("zweck", zweck);
  const res = await fetch("/api/upload", { method: "POST", body }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  if (!res?.ok) throw new Error(data.error ?? "Hochladen hat nicht geklappt. Versuch es nochmal.");
  return data as Hochgeladen;
}

/** Verkleinert ein Foto auf max. 1600 px Kantenlänge als JPEG. */
export async function verkleinern(file: Blob, max = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Foto konnte nicht verarbeitet werden."))), "image/jpeg", 0.85),
  );
}
