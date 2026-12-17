/**
 * Bausteine im Hi-Fi-Stil (Figma «Yarn it!», Library-Seite): Creme-Flächen, weisse Karten, Tinte als Hauptaktion,
 * Gelb für Auswahl und Fortschritt. Namen und Props wie im Lo-Fi, damit die Seiten unverändert bleiben.
 * Server-tauglich (ausser useId keine Hooks). Interaktive Teile (Tab-Bar, Sheet, Zähler) liegen in ./interaktiv.tsx.
 */
import Link from "next/link";
import { Children, cloneElement, isValidElement, useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import {
  Camera, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CirclePlay, Clipboard, Ellipsis, ExternalLink,
  FileText, Flag, Folder, FolderPlus, Heart, House, Image as ImageIcon, Info, LayoutGrid, Link as LinkIcon, List, Minus,
  NotebookText, Pencil, Plus, Ruler, ScanLine, Scissors, Search, SlidersHorizontal, Sparkles, StickyNote,
  Trash2, TriangleAlert, Undo2, Mail, Upload, User, Volleyball, X, Zap, BookOpen, Grid3x3, createLucideIcon, type LucideIcon,
} from "lucide-react";

/** Häkelnadel (eigenes Icon im Lucide-Stil): schräger Schaft, Griffplatte, Haken oben rechts. */
const Haekelnadel = createLucideIcon("haekelnadel", [
  ["path", { d: "M4.5 19.5 18 6", key: "schaft" }],
  ["path", { d: "M18 6a1.4 1.4 0 0 0-2-2l-.7.7 1.3 1.3", key: "haken" }],
  ["path", { d: "M6 16l2 2 4-4-2-2z", key: "griff" }],
]);
/** Stricknadeln: zwei gekreuzte Nadeln mit Knopf oben. */
const Stricknadel = createLucideIcon("stricknadel", [
  ["circle", { cx: "5.5", cy: "5.5", r: "2", key: "knopf1" }],
  ["path", { d: "M7 7l12 12", key: "nadel1" }],
  ["circle", { cx: "18.5", cy: "5.5", r: "2", key: "knopf2" }],
  ["path", { d: "M17 7 5 19", key: "nadel2" }],
]);
/** Rundstricknadel: zwei Spitzen, unten mit dem Seil verbunden. */
const Rundstricknadel = createLucideIcon("rundstricknadel", [
  ["path", { d: "M7 3v8", key: "spitze1" }],
  ["path", { d: "M17 3v8", key: "spitze2" }],
  ["path", { d: "M5.5 11h3", key: "stopp1" }],
  ["path", { d: "M15.5 11h3", key: "stopp2" }],
  ["path", { d: "M7 11v2a5 5 0 0 0 10 0v-2", key: "seil" }],
]);
/** Nadelspiel: drei Nadeln im Dreieck, wie beim Stricken in der Runde. */
const Nadelspiel = createLucideIcon("nadelspiel", [
  ["path", { d: "M2 17h20", key: "n1" }],
  ["path", { d: "M5 21 13.5 3", key: "n2" }],
  ["path", { d: "M19 21 10.5 3", key: "n3" }],
]);
/** Seil für Rundstricknadeln: aufgerollt. */
const Seil = createLucideIcon("seil", [
  ["circle", { cx: "12", cy: "12", r: "7", key: "aussen" }],
  ["circle", { cx: "12", cy: "12", r: "3.5", key: "innen" }],
  ["path", { d: "M19 12h3", key: "ende" }],
]);

const ICONS = {
  ai: Sparkles, back: ChevronLeft, edit: Pencil, flash: Zap, minus: Minus, more: Ellipsis, plus: Plus, scan: ScanLine,
  warn: TriangleAlert, x: X, home: House, projekte: NotebookText, garn: Volleyball, patterns: BookOpen, search: Search,
  herz: Heart, ordner: Folder, "ordner-plus": FolderPlus, filter: SlidersHorizontal, kamera: Camera, upload: Upload,
  link: LinkIcon, check: Check, weiter: ChevronRight, auf: ChevronUp, ab: ChevronDown, loeschen: Trash2, notiz: StickyNote,
  person: User, schere: Scissors, mass: Ruler, video: CirclePlay, datei: FileText, extern: ExternalLink, liste: List,
  kacheln: LayoutGrid, bild: ImageIcon, info: Info, ablage: Clipboard, zurueck: Undo2, flagge: Flag, haekelnadel: Haekelnadel, stricknadel: Stricknadel, rundstricknadel: Rundstricknadel, nadelspiel: Nadelspiel, seil: Seil,
  raster: Grid3x3, mail: Mail,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

/**
 * Ein Icon pro Zubehör-Kategorie und Nadeltyp, überall gleich (Zubehör, Pattern, Projekt).
 * Nie den Stift nehmen: der heisst «bearbeiten».
 */
export const ZUBEHOER_ICON = {
  haekelnadel: "haekelnadel",
  stricknadel: "stricknadel",
  rundstricknadel: "rundstricknadel",
  nadelspiel: "nadelspiel",
  seil: "seil",
  sonstiges: "schere",
} as const satisfies Record<string, IconName>;

/** Icon in der aktuellen Textfarbe. Rein dekorativ (Text steht daneben oder im aria-label des Knopfs). */
export function Icon({ name, size = 24, className = "", gefuellt = false }: { name: IconName; size?: number; className?: string; gefuellt?: boolean }) {
  const C = ICONS[name];
  return <C aria-hidden size={size} strokeWidth={1.75} className={`shrink-0 ${className}`} fill={gefuellt ? "currentColor" : "none"} />;
}

// ── Knöpfe ──────────────────────────────────────────────────────────────────────────────────────────

type ButtonStil = "primaer" | "sekundaer" | "text";

const BUTTON_STIL: Record<ButtonStil, string> = {
  primaer: "bg-ink text-white hover:bg-ink-700 active:bg-ink-800 disabled:bg-sand-100 disabled:text-sand-600",
  sekundaer: "bg-white text-ink ring-1 ring-sand-100 ring-inset hover:bg-sand-100 active:bg-sand-300 disabled:text-sand-600",
  text: "text-ink hover:bg-sand-100 active:bg-sand-300 disabled:text-sand-600",
};

export const buttonClass = (stil: ButtonStil = "primaer", extra = "") =>
  `inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] leading-5 font-semibold transition-colors disabled:cursor-not-allowed ${BUTTON_STIL[stil]} ${extra}`;

/** Gelber Kreis mit Pfeil rechts im Primär-Knopf (Library «Button/Primary», Symbol=Rechts). */
export function KnopfPfeil() {
  return (
    <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-gelb-300 text-ink">
      <Icon name="weiter" size={18} />
    </span>
  );
}

/**
 * Knopf: Primär (eine Hauptaktion pro Screen), Sekundär (weiss), Text. «Lädt» zeigt Spinner und sperrt doppeltes Tippen.
 * `pfeil`: gelber Kreis mit Pfeil rechts, für «Weiter»-Aktionen.
 */
export function Button({
  stil = "primaer",
  laedt = false,
  pfeil = false,
  className = "",
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { stil?: ButtonStil; laedt?: boolean; pfeil?: boolean }) {
  return (
    <button {...rest} disabled={disabled || laedt} aria-busy={laedt || undefined} className={buttonClass(stil, `${pfeil ? "pr-2" : ""} ${className}`)}>
      {laedt ? (
        <>
          <Spinner />
          Lädt …
        </>
      ) : (
        <>
          {children}
          {pfeil && <KnopfPfeil />}
        </>
      )}
    </button>
  );
}

/** Runder Icon-Knopf (44 × 44 px Trefferfläche). */
export function IconKnopf({
  icon,
  label,
  href,
  onClick,
  umrandet = false,
  aktiv = false,
  className = "",
  type = "button",
}: {
  icon: IconName;
  label: string;
  href?: string;
  onClick?: () => void;
  umrandet?: boolean;
  aktiv?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const klasse = `flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-ink hover:bg-sand-100 active:bg-sand-300 ${umrandet ? "ring-1 ring-sand-100 ring-inset" : ""} ${aktiv && icon === "herz" ? "bg-pink-300 hover:bg-pink-300" : ""} ${className}`;
  const inhalt = <Icon name={icon} size={20} gefuellt={aktiv && icon === "herz"} />;
  return href ? (
    <Link href={href} aria-label={label} className={klasse}>
      {inhalt}
    </Link>
  ) : (
    <button type={type} aria-label={label} aria-pressed={icon === "herz" ? aktiv : undefined} onClick={onClick} className={klasse}>
      {inhalt}
    </button>
  );
}

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span aria-hidden className="inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent" style={{ width: size, height: size }} />
  );
}

// ── Felder ──────────────────────────────────────────────────────────────────────────────────────────

/** Eingabefeld mit sichtbarem Label und Hinweis. Fehler: roter Rahmen plus Text mit ⚠ (nie nur Farbe). */
export function Feld({ label, hinweis, fehler, pflicht = false, children }: { label: string; hinweis?: ReactNode; fehler?: string | null; pflicht?: boolean; children: ReactNode }) {
  // Fehler und Hinweis mit dem Feld verbinden, damit der Screenreader sie beim Feld vorliest (WCAG 3.3.1, Usability-Test P1-03).
  const id = useId();
  const text = fehler || hinweis ? `${id}-text` : undefined;
  // Das erste Eingabefeld bekommt die Verbindung (daneben kann z. B. eine <datalist> stehen).
  const istFeld = (k: ReactNode) => isValidElement(k) && ["input", "textarea", "select"].includes(k.type as string);
  const erstes = Children.toArray(children).findIndex(istFeld);
  const feld = Children.toArray(children).map((kind, i) =>
    i === erstes && isValidElement<Record<string, unknown>>(kind)
      ? cloneElement(kind, { "aria-describedby": text, "aria-invalid": fehler ? true : undefined, "aria-required": pflicht || undefined })
      : kind,
  );
  return (
    <label className="flex w-full flex-col gap-2">
      <span className="text-[13px] leading-[17px] font-medium text-ink">
        {label}
        {pflicht && <span aria-hidden> *</span>}
      </span>
      {feld}
      {fehler ? (
        <span id={text} className="flex items-start gap-1 text-xs leading-4 text-ziegel-600">
          <Icon name="warn" size={16} /> {fehler}
        </span>
      ) : (
        hinweis && <span id={text} className="text-xs leading-4 text-sand-800">{hinweis}</span>
      )}
    </label>
  );
}

/** Klassen für Eingabefelder. `creme`: für Felder in weissen Karten (Library «Feld», Variante Creme). In Sheets automatisch. */
export const eingabeClass = (fehler?: boolean, creme = false) =>
  `min-h-12 w-full rounded-md ${creme ? "bg-creme-50" : "bg-white in-[dialog]:bg-creme-50"} px-4 py-3 text-[15px] leading-5 text-ink outline-none placeholder:text-sand-700 focus:ring-2 focus:ring-ink ${
    fehler ? "ring-2 ring-ziegel-600" : "ring-1 ring-sand-100 ring-inset"
  }`;

// ── Kleine Anzeigen ─────────────────────────────────────────────────────────────────────────────────

/**
 * Tag, z. B. «Häkeln», «12 Knäuel» (Library «Tag»). `dunkel`: Status-Badge mit Salbei-Punkt (z. B. «Alles da», «Reicht»),
 * `umrandet`: Badge ohne Punkt. Standard ist Creme für weisse Karten; `weiss` für Tags direkt auf dem Creme-Hintergrund.
 */
export function Tag({
  children,
  dunkel = false,
  icon,
  umrandet = false,
  weiss = false,
}: {
  children: ReactNode;
  dunkel?: boolean;
  icon?: IconName;
  umrandet?: boolean;
  weiss?: boolean;
}) {
  const flaeche = weiss ? "bg-white" : "bg-creme-50";
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 px-2 py-1 text-xs leading-4 whitespace-nowrap schmal:whitespace-normal ${flaeche} ${
        dunkel || umrandet ? "gap-2 rounded-full px-3 font-semibold text-ink" : "rounded-sm font-medium text-sand-800"
      }`}
    >
      {dunkel && <span aria-hidden className="size-2 rounded-full bg-salbei-300" />}
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

/** Älterer Name aus dem Scanner. Status immer mit Text, nie nur Farbe. */
export function Badge({ icon, children }: { typ?: string; icon?: IconName; children: ReactNode }) {
  return <Tag icon={icon} umrandet>{children}</Tag>;
}

/** Gelber Chip, z. B. für die gewählte Farbe eines Garns. */
export function Chip({ children, punkt }: { children: ReactNode; punkt?: string }) {
  return (
    <span className="inline-flex min-h-9 items-center gap-2 rounded-full bg-gelb-300 px-4 py-1.5 text-[13px] leading-5 font-semibold text-ink">
      {punkt && <span className="size-5 rounded-full border border-black/10" style={{ background: punkt }} />}
      {children}
    </span>
  );
}

/** Farbpunkt eines Garns. Ohne Farbe: grauer Kreis mit Bild-Icon. */
export function Farbpunkt({ farbe, size = 20 }: { farbe?: string | null; size?: number }) {
  return farbe ? (
    <span aria-hidden className="shrink-0 rounded-full border border-black/10" style={{ width: size, height: size, background: farbe }} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-sand-100 text-sand-700" style={{ width: size, height: size }}>
      <Icon name="bild" size={Math.round(size * 0.6)} />
    </span>
  );
}

/** Klassen für einen Schalter (Library «Schalter»): `<input type="checkbox" role="switch" className={schalterClass} />`. */
export const schalterClass =
  "relative h-8 w-[52px] shrink-0 cursor-pointer appearance-none rounded-full bg-sand-600 transition-colors before:absolute before:top-1 before:left-1 before:size-6 before:rounded-full before:bg-white before:transition-transform checked:bg-ink checked:before:translate-x-5 checked:before:bg-gelb-300";

/** Garnkreis (Hi-Fi): zeigt das Foto des Garns, sonst die beim Erfassen gewählte Farbe. */
export function Garnkreis({ farbe, foto, size = 36 }: { farbe?: string | null; foto?: string | null; size?: number }) {
  if (foto)
    // eslint-disable-next-line @next/next/no-img-element -- signierter Supabase-Link
    return <img src={foto} alt="" aria-hidden className="shrink-0 rounded-full border border-black/10 object-cover" style={{ width: size, height: size }} />;
  return <Farbpunkt farbe={farbe} size={size} />;
}

/** Mehrere Farbpunkte überlappend (Sammlungen, Material-Kachel auf Home). */
export function Farbpunkte({ farben, size = 22, einzeln = false, max = 4 }: { farben: (string | null)[]; size?: number; einzeln?: boolean; max?: number }) {
  return (
    <span className={`flex ${einzeln ? "gap-2" : ""}`}>
      {farben.slice(0, max).map((f, i) => (
        <span key={i} className={i && !einzeln ? "-ml-2" : ""}>
          <span className="block rounded-full ring-2 ring-white">
            <Farbpunkt farbe={f ?? "#b3b3b3"} size={size} />
          </span>
        </span>
      ))}
    </span>
  );
}

/** Bild oder Platzhalter (ruhige Sandfläche, optional mit Icon). */
export function Bild({ src, alt, className = "", icon }: { src?: string | null; alt: string; className?: string; icon?: IconName }) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element -- signierte Supabase-Links, kein Next-Image nötig
    return <img src={src} alt={alt} className={`object-cover ${className}`} />;
  if (icon)
    return (
      <span className={`flex items-center justify-center bg-sand-100 text-sand-700 ${className}`} aria-hidden>
        <Icon name={icon} size={28} />
      </span>
    );
  return <span aria-hidden className={`platzhalter-kreuz block ${className}`} />;
}

/** Fortschrittsbalken mit Text für Screenreader. */
export function Balken({ anteil, label }: { anteil: number; label: string }) {
  const p = Math.round(Math.max(0, Math.min(1, anteil)) * 100);
  return (
    <span role="progressbar" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} className="block h-2 w-full overflow-hidden rounded-full bg-sand-100">
      <span className="block h-full rounded-full bg-gelb-300 transition-[width]" style={{ width: `${p}%` }} />
    </span>
  );
}

export const prozent = (anteil: number) => `${Math.round(anteil * 100)} %`;

// ── Seitenaufbau ────────────────────────────────────────────────────────────────────────────────────

/** Kopfzeile einer Unterseite: Zurück links, Titel in der Mitte, rechts Aktionen. */
export function Kopfzeile({ titel, zurueck, rechts, onZurueck }: { titel?: string; zurueck?: string; rechts?: ReactNode; onZurueck?: () => void }) {
  return (
    <header className="flex min-h-[60px] items-center gap-2 px-5 py-2 schmal:flex-wrap">
      {zurueck ? (
        <IconKnopf icon="back" label="Zurück" href={zurueck} />
      ) : onZurueck ? (
        <IconKnopf icon="back" label="Zurück" onClick={onZurueck} />
      ) : (
        <span className="size-11" />
      )}
      <h1 className="min-w-0 flex-1 truncate text-center text-[17px] leading-[22px] font-semibold schmal:order-last schmal:basis-full schmal:overflow-visible schmal:text-left schmal:whitespace-normal">{titel}</h1>
      <div className="flex min-w-11 items-center justify-end gap-2 schmal:ml-auto">{rechts}</div>
    </header>
  );
}

/** Älterer Name aus dem Scanner. */
export function Kopf({ titel, onZurueck }: { titel: string; onZurueck: () => void }) {
  return <Kopfzeile titel={titel} onZurueck={onZurueck} />;
}

/** Grosser Seitentitel auf Tab-Seiten («Material», «Patterns»), rechts z. B. Suche oder Profil. */
export function SeitenTitel({ titel, rechts, unter }: { titel: ReactNode; rechts?: ReactNode; unter?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-2">
      <div className="min-w-0">
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">{titel}</h1>
        {unter && <p className="pt-1 text-[13px] text-sand-800">{unter}</p>}
      </div>
      {rechts && <div className="flex shrink-0 items-center gap-2">{rechts}</div>}
    </div>
  );
}

/** Profil-Knopf oben rechts (Home, Projekte, Patterns). */
/** Rundes Profil-Symbol oben rechts. Mit `name` zeigt es die Initialen (wie im Hi-Fi), sonst ein Personen-Icon. */
export function ProfilKnopf({ name }: { name?: string }) {
  const kuerzel = (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <Link href="/profil" aria-label="Profil" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand-100 text-[15px] font-semibold text-ink">
      {kuerzel || <Icon name="person" size={20} />}
    </Link>
  );
}

export function Abschnittstitel({ children, rechts, id }: { children: ReactNode; rechts?: ReactNode; id?: string }) {
  return (
    <div className="flex items-end justify-between gap-2 pt-2">
      <h2 id={id} className="font-display text-[19px] leading-6 font-semibold">
        {children}
      </h2>
      {rechts}
    </div>
  );
}

/** Weisse Karte auf Creme (Radius 20, ohne Rand). `grau`: Sandfläche, z. B. für Hinweise. */
export function Karte({ children, className = "", grau = false }: { children: ReactNode; className?: string; grau?: boolean }) {
  return <div className={`rounded-lg ${grau ? "bg-sand-100" : "bg-white"} ${className}`}>{children}</div>;
}

/** Zeile in einer Liste: Label links, Wert rechts, optional Link mit Pfeil. */
export function Zeile({ label, wert, href, children, onClick }: { label: ReactNode; wert?: ReactNode; href?: string; children?: ReactNode; onClick?: () => void }) {
  const inhalt = (
    <>
      <span className="min-w-0 flex-1 text-[15px] font-semibold">{label}</span>
      {wert != null && <span className="truncate text-right text-[13px] text-sand-800">{wert}</span>}
      {children}
      {(href || onClick) && <Icon name="weiter" size={20} className="text-ink" />}
    </>
  );
  const klasse = "flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-left [a&]:hover:bg-sand-100";
  if (href)
    return (
      <Link href={href} className={klasse}>
        {inhalt}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={`${klasse} cursor-pointer`}>
        {inhalt}
      </button>
    );
  return <div className={klasse}>{inhalt}</div>;
}

/** Leerer Zustand: Kreis-Icon, Titel, Text, Knöpfe. */
export function Leer({ icon = "more", titel, text, children }: { icon?: IconName; titel: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-5 px-6 py-10 text-center">
      <span className="flex size-[72px] items-center justify-center rounded-full bg-pink-300 text-ink">
        <Icon name={icon} />
      </span>
      <div className="flex flex-col gap-2">
        <p className="font-display text-2xl leading-7 font-semibold">{titel}</p>
        {text && <p className="text-sm leading-5 text-sand-800">{text}</p>}
      </div>
      {children && <div className="flex w-full max-w-64 flex-col gap-2">{children}</div>}
    </div>
  );
}

/** Hinweis in grauer Box mit Info-Icon. */
export function Hinweis({ children, icon = "info" }: { children: ReactNode; icon?: IconName }) {
  return (
    <p className={`flex items-start gap-3 rounded-lg p-4 text-[13px] leading-[18px] text-sand-800 ${icon === "ai" ? "bg-blau-100" : "bg-sand-100"}`}>
      <Icon name={icon} size={20} className="text-ink" />
      <span>{children}</span>
    </p>
  );
}

/** Statuszeile oben (z. B. «Pattern gespeichert»). */
export function Bestaetigung({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mx-4 flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-[13px] leading-[18px] font-medium text-white">
      <Icon name="check" size={20} />
      {children}
    </p>
  );
}

/** Älterer Baustein aus dem Scanner: Schritt-Anzeige Kamera → Ergebnis → Speichern. */
export const SCHRITTE = ["Kamera", "Ergebnis", "Speichern"] as const;
export function Schritte({ aktiv, namen = SCHRITTE }: { aktiv: number; namen?: readonly string[] }) {
  return (
    <ol className="flex gap-1.5" aria-label="Fortschritt">
      {namen.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col gap-1" aria-current={i === aktiv ? "step" : undefined}>
          <span className={`h-1 rounded-full ${i <= aktiv ? "bg-ink" : "bg-sand-100"}`} />
          <span className={`text-xs leading-4 ${i === aktiv ? "font-semibold text-ink" : "text-text-hinweis"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** Weisser Bereich mit Griff unten (Kamera-Screens und Sheets). */
export function BottomSheet({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-t-xl bg-white px-5 pt-3 pb-8">
      <span className="h-1 w-10 rounded-full bg-sand-600" aria-hidden />
      {children}
    </div>
  );
}
