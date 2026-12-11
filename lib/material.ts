/** Materialien zur Auswahl bei der Zusammensetzung. Gleiche Namen wie die Texterkennung (lib/parse-label-text.ts). */
export const MATERIALIEN = [
  "Wolle", "Schurwolle", "Merino", "Baumwolle", "Polyamid", "Polyacryl", "Polyester", "Alpaka",
  "Mohair", "Kaschmir", "Seide", "Viskose", "Leinen", "Bambus", "Yak",
] as const;

export const istBekanntesMaterial = (m: string) => (MATERIALIEN as readonly string[]).includes(m);
