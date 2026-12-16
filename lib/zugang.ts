/**
 * Zugang nur für das Team. In ERLAUBTE_EMAILS stehen die erlaubten Adressen, mit Komma getrennt.
 * Leer oder nicht gesetzt = keine Beschränkung (dann zeigt «Entdecken» auch keine Hobbii-Bilder, siehe lib/daten.ts).
 * Die Adressen gehören in .env.local bzw. in die Vercel-Umgebung, nie in Git.
 */
export function erlaubteEmails(): Set<string> | null {
  const liste = (process.env.ERLAUBTE_EMAILS ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return liste.length > 0 ? new Set(liste) : null;
}

/** Ist der Zugang auf eine Liste beschränkt? */
export const zugangBeschraenkt = () => erlaubteEmails() !== null;

/** Darf diese Adresse rein? Ohne Liste: ja. */
export function darfRein(email: string | null | undefined): boolean {
  const liste = erlaubteEmails();
  if (!liste) return true;
  return Boolean(email) && liste.has(email!.trim().toLowerCase());
}

export const KEIN_ZUGANG = "Yarnit ist im Moment nur für unser Team offen.";
