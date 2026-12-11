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

