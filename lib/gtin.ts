/**
 * Strichcodes auf Wollbanderolen sind GTINs (EAN-13, EAN-8 oder UPC-A).
 * Wir speichern sie normalisiert: nur Ziffern, UPC-A (12) mit führender 0 als EAN-13.
 */

/** Gibt den normalisierten Code zurück, oder null, wenn er keine gültige GTIN ist. */
export function normalizeGtin(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (![8, 12, 13, 14].includes(digits.length)) return null;
  if (!hasValidCheckDigit(digits)) return null;
  if (digits.length === 12) return "0" + digits;
  if (digits.length === 14 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function hasValidCheckDigit(digits: string): boolean {
  const body = digits.slice(0, -1);
  const check = Number(digits.at(-1));
  let sum = 0;
  // Von rechts: Gewicht 3, 1, 3, 1, …
  for (let i = 0; i < body.length; i++) {
    const n = Number(body[body.length - 1 - i]);
    sum += i % 2 === 0 ? n * 3 : n;
  }
  return (10 - (sum % 10)) % 10 === check;
}
