import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { istInterneAdresse } from "@/lib/pattern-text";

const MAX_BYTES = 3 * 1024 * 1024;

/** Pattern erfassen: PDF-Text lesen und Links sicher abrufen (nur öffentliche Adressen). */

// ── PDF ────────────────────────────────────────────────────────────────────────────────────────────

export async function pdfText(daten: ArrayBuffer): Promise<{ text: string; seiten: number }> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(daten));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  return { text, seiten: totalPages };
}

/**
 * Titelbild aus dem PDF (Entscheid 16.12.2026: automatisch als Pattern-Bild, im Editor ersetzbar). Nimmt auf den ersten
 * zwei Seiten das Foto, das auf der Seite die grösste Fläche hat; Logos, Banner und kleine Bilder fallen weg.
 * Gibt JPEG (über sharp, max. 1600 px) oder, falls sharp fehlt, PNG zurück; null ohne passendes Bild.
 */
export async function pdfTitelbild(daten: ArrayBuffer): Promise<{ bytes: Uint8Array; typ: "image/jpeg" | "image/png" } | null> {
  const { extractImages, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(daten));
  let bestes: { data: Uint8Array; flaeche: number } | null = null;
  for (let s = 1; s <= Math.min(2, pdf.numPages); s++) {
    const bilder = await extractImages(pdf, s, { format: "png" }).catch(() => []);
    for (const b of bilder) {
      const flaeche = b.bounds.width * b.bounds.height;
      const verhaeltnis = Math.max(b.width, b.height) / Math.max(1, Math.min(b.width, b.height));
      if (b.width < 300 || b.height < 200 || verhaeltnis > 2.5 || flaeche < 120 * 120) continue;
      if (!bestes || flaeche > bestes.flaeche) bestes = { data: b.data, flaeche };
    }
    if (bestes) break;
  }
  if (!bestes) return null;
  try {
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(bestes.data).resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    return { bytes: new Uint8Array(jpeg), typ: "image/jpeg" };
  } catch {
    return bestes.data.byteLength <= 8 * 1024 * 1024 ? { bytes: bestes.data, typ: "image/png" } : null;
  }
}

// ── Links ──────────────────────────────────────────────────────────────────────────────────────────

async function pruefeZiel(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Nur http- und https-Links.");
  if (url.username || url.password) throw new Error("Links mit Zugangsdaten gehen nicht.");
  if (url.port && !["80", "443"].includes(url.port)) throw new Error("Dieser Link geht nicht.");
  const adressen = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
  if (!adressen.length || adressen.some((a) => istInterneAdresse(a.address))) throw new Error("Dieser Link geht nicht.");
}

/** Holt eine Seite: nur öffentliche Adressen, höchstens 3 Weiterleitungen, 8 s, 3 MB. */
export async function holen(adresse: string): Promise<{ url: URL; html: string; typ: string; daten?: ArrayBuffer }> {
  let url = new URL(adresse);
  for (let i = 0; i < 4; i++) {
    await pruefeZiel(url);
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; Yarnit/1.0)", "accept-language": "de,en;q=0.8" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      continue;
    }
    if (!res.ok) throw new Error("Die Seite antwortet nicht.");
    const typ = res.headers.get("content-type") ?? "";
    const laenge = Number(res.headers.get("content-length") ?? 0);
    if (laenge > MAX_BYTES * 4) throw new Error("Die Seite ist zu gross.");
    const daten = await gekappt(res, typ.includes("pdf") ? MAX_BYTES * 4 : MAX_BYTES);
    if (typ.includes("pdf")) return { url, html: "", typ, daten };
    return { url, html: new TextDecoder().decode(daten), typ };
  }
  throw new Error("Zu viele Weiterleitungen.");
}

async function gekappt(res: Response, max: number): Promise<ArrayBuffer> {
  const reader = res.body?.getReader();
  if (!reader) return new ArrayBuffer(0);
  const teile: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) {
      await reader.cancel();
      break;
    }
    teile.push(value);
  }
  const alles = new Uint8Array(Math.min(n, max));
  let o = 0;
  for (const t of teile) {
    alles.set(t.subarray(0, alles.length - o), o);
    o += t.length;
    if (o >= alles.length) break;
  }
  return alles.buffer;
}

