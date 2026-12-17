/** Runden-/Reihenangabe am Zeilenanfang: «Rd 1:», «Runde 5-13», «R 3», «Row 12». Auch fürs Auslesen (pattern-text.ts). */
export const RUNDE = /^(?:rd|rde|rnd|runden?|r|reihen?|rows?|rounds?)\.?\s*(\d+)(?:\s*(?:-|–|bis)\s*(\d+))?(?!\d)/i;

/**
 * Anleitung pro Runde/Reihe aus dem Text eines Abschnitts. Jede Zeile, die mit einer Rundenangabe beginnt
 * («Rd 1:», «Runde 8–19», «R 3», «Row 12»), startet einen Eintrag; folgende Zeilen ohne Angabe gehören dazu.
 * Text vor der ersten Rundenangabe ist eine Einleitung (gilt für den ganzen Abschnitt).
 */
/** vorher: Hinweis, der vor dieser Runde zu tun ist («Change to black», «Körper füllen»). */
export type RundenEintrag = { von: number; bis: number; text: string; vorher?: string };

export function rundenAnleitung(text: string): { einleitung: string; runden: RundenEintrag[] } {
  const einleitung: string[] = [];
  const runden: RundenEintrag[] = [];
  // Hinweise zwischen zwei Runden gelten für die nächste («Change to black»); Fortsetzungen (klein, «[40]») für die vorige.
  let offen: string[] = [];
  for (const roh of text.split("\n")) {
    const zeile = roh.trim();
    if (!zeile) continue;
    const m = zeile.match(RUNDE);
    if (m) {
      const von = Number(m[1]);
      const bis = m[2] ? Math.max(von, Number(m[2])) : von;
      // Angabe und Trennzeichen abschneiden: «Rd 2: 6 inc (12)» → «6 inc (12)».
      const rest = zeile.slice(m[0].length).replace(/^\s*(?:\([^)]*\))?\s*[:.)–-]?\s*/, "");
      runden.push({ von, bis, text: rest || zeile, ...(offen.length ? { vorher: offen.join("\n") } : {}) });
      offen = [];
    } else if (!runden.length) {
      einleitung.push(zeile);
    } else if (!offen.length && /^[\p{Ll}[(]/u.test(zeile)) {
      runden[runden.length - 1].text += `\n${zeile}`;
    } else {
      offen.push(zeile);
    }
  }
  // Was nach der letzten Runde steht (Abschluss), gehört zu ihr.
  if (offen.length && runden.length) runden[runden.length - 1].text += `\n${offen.join("\n")}`;
  return { einleitung: einleitung.join("\n"), runden };
}

/** Der Eintrag für Runde `nr` (1-basiert) oder null, wenn der Text dazu nichts sagt. */
export function eintragFuer(runden: RundenEintrag[], nr: number): RundenEintrag | null {
  return runden.find((r) => nr >= r.von && nr <= r.bis) ?? null;
}

/** «Runde 3» oder «Runde 10 (8–19)» bzw. «Reihe …», je nachdem, wie der Abschnitt zählt. */
export function rundenName(text: string): "Runde" | "Reihe" {
  const erste = text.split("\n").map((z) => z.trim()).find((z) => RUNDE.test(z)) ?? "";
  return /^(?:r\b|r\.|reihen?|rows?)/i.test(erste) ? "Reihe" : "Runde";
}
