import { isIP } from "node:net";
import { parseNadel } from "./garndicke";
import type { NadelTyp, PatternEingabe, Technik } from "./typen";

/**
 * Pattern erfassen ohne KI: aus Text (PDF, YouTube-Beschreibung, Webseite) einen Entwurf machen.
 * Erkannt werden nur einfache Dinge (Technik, Nadelgrösse); alles andere füllt die Person von Hand aus.
 * Reine Funktionen (ohne Netz), getestet in lib/pattern-text.test.ts.
 */

export type Entwurf = Partial<PatternEingabe> & { nichtLesbar?: string };

const MAX_TEXT = 20000;

/** Macht aus rohem Text einen Entwurf: eine Anleitung «Anleitung» mit dem ganzen Text, plus Technik und Nadeln. */
export function entwurfAusText(roh: string, grund: Partial<PatternEingabe>): Entwurf {
  const text = aufraeumen(roh).slice(0, MAX_TEXT);
  if (text.replace(/\s/g, "").length < 40) return { ...grund, nichtLesbar: "Hier finden wir keine lesbare Anleitung." };
  const technique = technikAus(text);
  return {
    ...grund,
    technique,
    needles: nadelnAus(text, technique),
    sections: [{ id: "a1", title: "Anleitung", text }],
  };
}

export function aufraeumen(t: string) {
  return t
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n /g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function technikAus(t: string): Technik | null {
  const h = (t.match(/häkel|crochet|haak/gi) ?? []).length;
  const s = (t.match(/strick|knit|brei/gi) ?? []).length;
  if (h === s) return null;
  return h > s ? "haekeln" : "stricken";
}

/** «Häkelnadel 4–5 mm», «Nadel Nr. 3,5», «4 mm hook»: erste Grössenangabe neben einem Nadel-Wort. */
export function nadelnAus(t: string, technik: Technik | null): PatternEingabe["needles"] {
  const m = t.match(/(?:nadel|hook|needle)[^\n\d]{0,25}(\d+(?:[.,]\d+)?(?:\s*(?:–|-|bis|to)\s*\d+(?:[.,]\d+)?)?)\s*mm/i)
    ?? t.match(/(\d+(?:[.,]\d+)?(?:\s*(?:–|-|bis|to)\s*\d+(?:[.,]\d+)?)?)\s*mm[^\n]{0,20}(?:nadel|hook|needle)/i);
  const n = m ? parseNadel(m[1].replace(/bis|to/i, "-")) : null;
  if (!n || n.max > 25) return null;
  const typ: NadelTyp = technik === "haekeln" || /häkel|hook|crochet/i.test(m![0]) ? "haekelnadel" : /rund|circular/i.test(t) ? "rundstricknadel" : "stricknadel";
  return { type: typ, min: n.min, max: n.max };
}

/** YouTube-Video-ID aus watch-, youtu.be- oder shorts-Links. */
export function youtubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") return url.pathname.slice(1, 12) || null;
  if (host === "youtube.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") return url.searchParams.get("v");
    const m = url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,})/);
    return m?.[1] ?? null;
  }
  return null;
}

/** Private, lokale und reservierte Adressen: dorthin ruft der Server nie etwas ab (Schutz vor SSRF). */
export function istInterneAdresse(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return istInterneAdresse(v.slice(7));
    return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb");
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

const entities = (s: string) =>
  s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));

export function meta(html: string, name: string): string | null {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, "i");
  const m = html.match(re);
  return m ? entities(m[1] ?? m[2]).trim() || null : null;
}

/** Sichtbarer Text einer Webseite (ohne Skripte, Navigation, Kopf- und Fusszeile). */
export function seitenText(html: string): string {
  const haupt = html.match(/<(?:article|main)\b[\s\S]*?<\/(?:article|main)>/i)?.[0] ?? html.match(/<body\b[\s\S]*<\/body>/i)?.[0] ?? html;
  return entities(
    haupt
      .replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|tr|section)>/gi, "\n")
      .replace(/<li\b[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, " "),
  );
}

/** YouTube: Beschreibung aus der Watch-Seite («shortDescription»), Titel aus den Meta-Angaben. */
export function youtubeAus(html: string): { titel: string | null; beschreibung: string | null; dauer: number | null; kanal: string | null } {
  const roh = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1];
  let beschreibung: string | null = null;
  if (roh) {
    try {
      beschreibung = JSON.parse(`"${roh}"`);
    } catch {
      beschreibung = null;
    }
  }
  const dauer = Number(html.match(/"lengthSeconds":"(\d+)"/)?.[1] ?? NaN);
  const kanal = html.match(/"ownerChannelName":"((?:[^"\\]|\\.)*)"/)?.[1] ?? null;
  return { titel: meta(html, "og:title") ?? meta(html, "title"), beschreibung: beschreibung ?? meta(html, "og:description"), dauer: Number.isFinite(dauer) ? dauer : null, kanal };
}
