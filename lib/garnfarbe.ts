/**
 * Ungefähre Farbe aus dem Farbnamen der Banderole, z. B. «Signal Red», «Salbei», «Dunkelblau meliert».
 * Farbnummern helfen nicht (jede Marke zählt anders), darum nur Wörter.
 * Nur für die Darstellung (Wollknäuel, Farbpunkt), wird nicht gespeichert.
 */

// Grundfarben und typische Wollfarben. Deutsch, Englisch, ein paar Französisch/Italienisch.
const FARBEN: Record<string, string> = {
  // Weiss, Grau, Schwarz
  weiss: "#f7f5f0", wollweiss: "#f1ead9", white: "#f7f5f0", blanc: "#f7f5f0", bianco: "#f7f5f0",
  natur: "#eee3cc", natural: "#eee3cc", ecru: "#ece0c4", creme: "#f1e6cc", cream: "#f1e6cc", ivory: "#f3ecd9",
  beige: "#d9c4a0", sand: "#d8c49c", taupe: "#9a8a7a", greige: "#b7ad9e",
  grau: "#9a9ea6", grey: "#9a9ea6", gray: "#9a9ea6", gris: "#9a9ea6", grigio: "#9a9ea6",
  silber: "#c3c7cc", silver: "#c3c7cc", anthrazit: "#45484f", charcoal: "#45484f", graphit: "#4b4e55",
  schwarz: "#26272b", black: "#26272b", noir: "#26272b", nero: "#26272b",
  // Braun
  braun: "#7a5236", brown: "#7a5236", schoko: "#5a3a28", chocolate: "#5a3a28", kaffee: "#6b4a33", coffee: "#6b4a33",
  mokka: "#6a4b3a", camel: "#b88a58", cognac: "#9a5a2c", karamell: "#b77a45", caramel: "#b77a45",
  rost: "#a8502c", rust: "#a8502c", zimt: "#a0623a", cinnamon: "#a0623a", haselnuss: "#9a7350", nougat: "#a07a5c",
  // Rot, Rosa
  rot: "#d0343c", red: "#d0343c", rouge: "#d0343c", rosso: "#d0343c", signal: "#d0343c", kirsch: "#b31f36",
  cherry: "#b31f36", bordeaux: "#7a1f30", burgund: "#7a1f30", burgundy: "#7a1f30", wein: "#7e2337", wine: "#7e2337",
  himbeer: "#c22a5a", raspberry: "#c22a5a", beere: "#9c2a5a", berry: "#9c2a5a", koralle: "#f07a62", coral: "#f07a62",
  lachs: "#f4a08a", salmon: "#f4a08a", rosa: "#f3a9c0", rose: "#f3a9c0", pink: "#ec6fa0", altrosa: "#d6a0a3",
  magenta: "#c8287a", fuchsia: "#d0308a", pfirsich: "#f6b893", peach: "#f6b893",
  // Orange, Gelb
  orange: "#f08a2c", kuerbis: "#e07428", pumpkin: "#e07428", apricot: "#f6ad74", mandarine: "#f28a30",
  gelb: "#f6d046", yellow: "#f6d046", jaune: "#f6d046", giallo: "#f6d046", zitrone: "#f4e04a", lemon: "#f4e04a",
  senf: "#c9a028", mustard: "#c9a028", ocker: "#c4902c", ochre: "#c4902c", curry: "#d0a030", gold: "#d1a83a",
  vanille: "#f3e3b0", vanilla: "#f3e3b0", honig: "#d9a43a", honey: "#d9a43a",
  // Grün
  gruen: "#5aa25a", green: "#5aa25a", vert: "#5aa25a", verde: "#5aa25a", mint: "#a8dcc4", salbei: "#9db39a",
  sage: "#9db39a", oliv: "#7d7d3a", olive: "#7d7d3a", khaki: "#a39a6a", moos: "#6b7a3a", moss: "#6b7a3a",
  tanne: "#2f5a45", pine: "#2f5a45", flasche: "#2a5a3a", smaragd: "#1f8a5a", emerald: "#1f8a5a", apfel: "#8cc44a",
  lime: "#b5d846", limette: "#b5d846", pistazie: "#b0c88a", pistachio: "#b0c88a", eukalyptus: "#8fb0a2", jade: "#4fa48a",
  // Blau, Türkis
  blau: "#3a6fc4", blue: "#3a6fc4", bleu: "#3a6fc4", blu: "#3a6fc4", himmel: "#8ec3ea", sky: "#8ec3ea",
  baby: "#b8d8f0", eis: "#cfe6f2", ice: "#cfe6f2", jeans: "#4d6d96", denim: "#4d6d96", marine: "#243a66",
  navy: "#243a66", royal: "#2d4fb0", kobalt: "#2347a8", cobalt: "#2347a8", petrol: "#1f6a78", teal: "#2a8a8a",
  tuerkis: "#3cc0c4", turquoise: "#3cc0c4", aqua: "#6fd0d4", ozean: "#2a6a9a", ocean: "#2a6a9a",
  // Lila
  lila: "#a46cc8", purple: "#8a4aa8", violett: "#7a4ab0", violet: "#7a4ab0", flieder: "#c3a6dc", lilac: "#c3a6dc",
  lavendel: "#b4a6dc", lavender: "#b4a6dc", aubergine: "#4a2a48", pflaume: "#6a2f5a", plum: "#6a2f5a", mauve: "#b08aa8",
};

const HELL = ["hell", "light", "pastell", "pastel", "pale", "zart", "baby"];
const DUNKEL = ["dunkel", "dark", "deep", "tief", "nacht", "night"];

const schluessel = Object.keys(FARBEN).sort((a, b) => b.length - a.length);

function normal(text: string) {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function mische(hex: string, mit: string, anteil: number) {
  const a = hex.match(/\w\w/g)!.map((x) => parseInt(x, 16));
  const b = mit.match(/\w\w/g)!.map((x) => parseInt(x, 16));
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * anteil).toString(16).padStart(2, "0")).join("");
}

/** Farbwert (#rrggbb) aus dem Farbnamen, oder null, wenn kein Farbwort erkannt wird. */
export function farbeAusName(name: string | null | undefined): string | null {
  if (!name) return null;
  const t = normal(name);
  // Das Farbwort, das am weitesten hinten steht, gewinnt («Rosa-Grau» ist eher grau), bei Gleichstand das längere.
  let treffer: { wort: string; pos: number } | null = null;
  // Farbwörter zählen nur am Anfang oder Ende eines Wortes («Dunkelblau», «Kirschrot»), nicht mittendrin («Beispiel»).
  for (const m of t.matchAll(/[a-z]+/g)) {
    const w = m[0];
    for (const wort of schluessel) {
      const pos = w.endsWith(wort) ? m.index + w.length - wort.length : w.startsWith(wort) ? m.index : -1;
      if (pos >= 0 && (!treffer || pos > treffer.pos)) treffer = { wort, pos };
    }
  }
  if (!treffer) return null;
  let farbe = FARBEN[treffer.wort];
  const rest = t.slice(0, treffer.pos) + t.slice(treffer.pos + treffer.wort.length);
  if (treffer.wort !== "baby" && HELL.some((w) => rest.includes(w))) farbe = mische(farbe, "#ffffff", 0.4);
  else if (DUNKEL.some((w) => rest.includes(w))) farbe = mische(farbe, "#000000", 0.35);
  return farbe;
}

/** Sehr heller Ton einer Garnfarbe, für Flächen hinter dem Knäuel. */
export const hellerTon = (hex: string) => mische(hex, "#ffffff", 0.82);

/**
 * Farbtöne zur Auswahl im Formular: typische Wollfarben, hell bis dunkel. Der Name ist nur für den Screenreader
 * (Entscheid 17.12.2026: in der Oberfläche keine Namen, die genaue Farbe zeigt das Foto).
 */
export const FARBTOENE = [
  ["#f7f5f0", "Weiss"], ["#eee3cc", "Natur"], ["#d9c4a0", "Beige"], ["#c3c7cc", "Silbergrau"], ["#9a9ea6", "Grau"],
  ["#45484f", "Anthrazit"], ["#26272b", "Schwarz"], ["#d0343c", "Rot"], ["#7a1f30", "Bordeaux"], ["#f3a9c0", "Rosa"],
  ["#ec6fa0", "Pink"], ["#f6b893", "Pfirsich"], ["#f07a62", "Koralle"], ["#f08a2c", "Orange"], ["#a8502c", "Rost"],
  ["#f6d046", "Gelb"], ["#c9a028", "Senf"], ["#b88a58", "Camel"], ["#7a5236", "Braun"], ["#a8dcc4", "Mint"],
  ["#9db39a", "Salbei"], ["#5aa25a", "Grün"], ["#7d7d3a", "Oliv"], ["#2f5a45", "Tannengrün"], ["#3cc0c4", "Türkis"],
  ["#1f6a78", "Petrol"], ["#8ec3ea", "Hellblau"], ["#3a6fc4", "Blau"], ["#243a66", "Marine"], ["#c3a6dc", "Flieder"],
  ["#7a4ab0", "Violett"], ["#4a2a48", "Aubergine"],
] as const;

/** Nur die Farbwerte der Farbtöne. */
export const FARBFELDER: readonly string[] = FARBTOENE.map(([hex]) => hex);

/** Name eines Farbtons aus der Auswahl, z. B. «Rot» (für Screenreader). */
export const farbtonName = (hex: string | null | undefined) => FARBTOENE.find(([h]) => h === hex?.toLowerCase())?.[1] ?? null;

/**
 * Grobe Farbfamilie eines Farbwerts («blau», «rot», «grau» …). Damit findet die Suche «blau» auch Garne, deren Farbname
 * englisch ist («Light Blue») oder gar kein Farbwort enthält, aber einen blauen Farbton hat (Usability-Test P2-04).
 */
export function farbfamilie(hex: string | null | undefined): string | null {
  const m = hex?.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return null;
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (s < 0.12 || d < 0.06) return l > 0.88 ? "weiss" : l < 0.2 ? "schwarz" : "grau";
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (l > 0.8 && h > 25 && h < 65) return "beige";
  if (h < 15 || h >= 345) return l > 0.7 ? "rosa" : "rot";
  if (h < 40) return l < 0.45 ? "braun" : "orange";
  if (h < 70) return l < 0.4 ? "braun" : "gelb";
  if (h < 170) return "grün";
  if (h < 255) return "blau";
  if (h < 300) return "lila";
  return "rosa";
}

/** Farbfamilie eines Suchworts («blau», «blue», «Hellblau»), oder null, wenn es kein Farbwort ist. */
export const farbfamilieAusWort = (wort: string) => farbfamilie(farbeAusName(wort));
