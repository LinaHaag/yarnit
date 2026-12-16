/**
 * Rundenzähler auf Home: zählt für sich, ohne Projekt. Der Stand liegt im Browser (localStorage),
 * getrennt pro Person, und gilt darum nur auf diesem Gerät.
 */
export type HomeZaehler = { runden: number; /** Stand vor dem Zurücksetzen, für «Rückgängig». */ vorher: number | null };

export const LEER: HomeZaehler = { runden: 0, vorher: null };
export const HOECHSTENS = 9999;

export const zaehlerSchluessel = (personId: string) => `yarnit:home-rundenzaehler:${personId}`;

/** Gespeicherten Text lesen; alles Unbrauchbare wird zu 0. */
export function zaehlerLesen(text: string | null): HomeZaehler {
  const gueltig = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= HOECHSTENS;
  try {
    const z = JSON.parse(text ?? "null") as Partial<HomeZaehler> | null;
    if (!z || !gueltig(z.runden)) return LEER;
    return { runden: z.runden, vorher: gueltig(z.vorher) ? z.vorher : null };
  } catch {
    return LEER;
  }
}

/** Weiterzählen beendet das Angebot «Rückgängig». */
export const weiterzaehlen = (z: HomeZaehler, schritt: 1 | -1): HomeZaehler => ({
  runden: Math.min(HOECHSTENS, Math.max(0, z.runden + schritt)),
  vorher: null,
});

export const zuruecksetzen = (z: HomeZaehler): HomeZaehler => ({ runden: 0, vorher: z.runden });

export const rueckgaengig = (z: HomeZaehler): HomeZaehler => ({ runden: z.vorher ?? z.runden, vorher: null });
