/** Kurze Erklärungen für Fachbegriffe, für Anfängerinnen (Usability-Test P1-05). */
export const BEGRIFFE = {
  Lauflänge: "Wie viele Meter Faden ein Knäuel hat, z. B. 50 g = 125 m. Steht auf der Banderole. Viele Meter pro Gramm heisst dünnes Garn.",
  Garndicke: "Wie dick der Faden ist, von hauchdünn (Lace) bis extra dick (Jumbo). Patterns nennen sie oft englisch, z. B. DK = mittel-fein, für Nadeln um 4 mm.",
  Färbepartie: "Die Nummer der Färbung auf der Banderole («Partie», «Dye Lot»). Knäuel aus verschiedenen Partien sehen manchmal leicht anders aus: für ein Projekt darum am besten dieselbe nehmen.",
  Nadelstärke: "Der Durchmesser der Nadel in Millimetern. Die Banderole empfiehlt eine Spanne, z. B. 3.5–4.5 mm.",
} as const;
export type Begriff = keyof typeof BEGRIFFE;
