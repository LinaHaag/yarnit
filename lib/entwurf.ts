/**
 * Entwürfe im Browser (localStorage), damit Neuladen oder ein Absturz keine Eingaben löscht (Usability-Test P3-01, P4-02).
 * Nur auf diesem Gerät; nach 7 Tagen verfällt ein Entwurf.
 */
const HALTBAR_MS = 7 * 24 * 60 * 60 * 1000;

export const ENTWURF_PATTERN_NEU = "yarnit:entwurf:pattern-neu";
export const entwurfProjektNeu = (patternId: string | null) => `yarnit:entwurf:projekt-neu:${patternId ?? "ohne"}`;

export function entwurfLesen<T>(schluessel: string, jetzt = Date.now()): T | null {
  try {
    const text = window.localStorage.getItem(schluessel);
    if (!text) return null;
    const { wert, zeit } = JSON.parse(text) as { wert: T; zeit: number };
    if (typeof zeit !== "number" || jetzt - zeit > HALTBAR_MS) {
      window.localStorage.removeItem(schluessel);
      return null;
    }
    return wert;
  } catch {
    return null;
  }
}

export function entwurfSchreiben(schluessel: string, wert: unknown, jetzt = Date.now()) {
  try {
    window.localStorage.setItem(schluessel, JSON.stringify({ wert, zeit: jetzt }));
  } catch {
    // Speicher voll oder gesperrt (privates Fenster): dann eben ohne Entwurf.
  }
}

export function entwurfLoeschen(schluessel: string) {
  try {
    window.localStorage.removeItem(schluessel);
  } catch {}
}
