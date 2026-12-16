/**
 * Bausteine im Lo-Fi-Stil (Figma «Yarn it!», Seite «Lo-Fi»): Graustufen, schwarze Hauptaktion, graue Felder.
 * Server-tauglich (keine Hooks). Interaktive Teile (Tab-Bar, Sheet, Zähler) liegen in ./interaktiv.tsx.
 */
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import {
  Camera, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CirclePlay, Clipboard, Ellipsis, ExternalLink,
  FileText, Flag, Folder, FolderPlus, Heart, House, Image as ImageIcon, Info, LayoutGrid, Link as LinkIcon, List, Minus,
  NotebookText, Pencil, PenLine, Plus, Ruler, ScanLine, Scissors, Search, SlidersHorizontal, Sparkles, StickyNote,
  Trash2, TriangleAlert, Undo2, Upload, User, Volleyball, X, Zap, BookOpen, Grid3x3, type LucideIcon,
} from "lucide-react";

const ICONS = {
  ai: Sparkles, back: ChevronLeft, edit: Pencil, flash: Zap, minus: Minus, more: Ellipsis, plus: Plus, scan: ScanLine,
  warn: TriangleAlert, x: X, home: House, projekte: NotebookText, garn: Volleyball, patterns: BookOpen, search: Search,
  herz: Heart, ordner: Folder, "ordner-plus": FolderPlus, filter: SlidersHorizontal, kamera: Camera, upload: Upload,
  link: LinkIcon, check: Check, weiter: ChevronRight, auf: ChevronUp, ab: ChevronDown, loeschen: Trash2, notiz: StickyNote,
  person: User, schere: Scissors, mass: Ruler, video: CirclePlay, datei: FileText, extern: ExternalLink, liste: List,
  kacheln: LayoutGrid, bild: ImageIcon, info: Info, ablage: Clipboard, zurueck: Undo2, flagge: Flag, nadel: PenLine,
  raster: Grid3x3,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

/** Icon in der aktuellen Textfarbe. Rein dekorativ (Text steht daneben oder im aria-label des Knopfs). */
export function Icon({ name, size = 24, className = "", gefuellt = false }: { name: IconName; size?: number; className?: string; gefuellt?: boolean }) {
  const C = ICONS[name];
  return <C aria-hidden size={size} strokeWidth={1.75} className={`shrink-0 ${className}`} fill={gefuellt ? "currentColor" : "none"} />;
}

// ── Knöpfe ──────────────────────────────────────────────────────────────────────────────────────────

type ButtonStil = "primaer" | "sekundaer" | "text";

const BUTTON_STIL: Record<ButtonStil, string> = {
  primaer: "bg-ink text-white hover:bg-marke-primaer-hover disabled:bg-grau-300 disabled:text-white",
  sekundaer: "border border-ink bg-white text-ink hover:bg-grau-50 disabled:border-grau-300 disabled:text-grau-500",
  text: "text-ink hover:bg-grau-100 disabled:text-grau-500",
};

export const buttonClass = (stil: ButtonStil = "primaer", extra = "") =>
  `inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-m px-5 py-3 text-base leading-5 font-semibold transition-colors disabled:cursor-not-allowed ${BUTTON_STIL[stil]} ${extra}`;

/** Knopf: Primär (eine Hauptaktion pro Screen), Sekundär (umrandet), Text. «Lädt» zeigt Spinner und sperrt doppeltes Tippen. */
export function Button({
  stil = "primaer",
  laedt = false,
  className = "",
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { stil?: ButtonStil; laedt?: boolean }) {
  return (
    <button {...rest} disabled={disabled || laedt} aria-busy={laedt || undefined} className={buttonClass(stil, className)}>
      {laedt ? (
        <>
          <Spinner />
          Lädt …
        </>
      ) : (
        children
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
  const klasse = `flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-grau-100 ${umrandet ? "border border-grau-300" : ""} ${className}`;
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

/** Eingabefeld mit sichtbarem Label und Hinweis. Fehler: dunkler Rahmen plus Text mit ⚠. */
export function Feld({ label, hinweis, fehler, children }: { label: string; hinweis?: ReactNode; fehler?: string | null; children: ReactNode }) {
  return (
    <label className="flex w-full flex-col gap-1.5">
      <span className="text-sm leading-5 text-text-sekundaer">{label}</span>
      {children}
      {fehler ? (
        <span className="flex items-start gap-1.5 text-sm leading-5 text-ink">
          <Icon name="warn" size={16} className="mt-0.5" /> {fehler}
        </span>
      ) : (
        hinweis && <span className="text-sm leading-5 text-text-hinweis">{hinweis}</span>
      )}
    </label>
  );
}

export const eingabeClass = (fehler?: boolean) =>
  `min-h-12 w-full rounded-m bg-grau-100 px-4 py-3 text-base leading-6 text-ink outline-none placeholder:text-text-hinweis focus:bg-white focus:ring-2 focus:ring-ink ${
    fehler ? "ring-2 ring-ink" : ""
  }`;

// ── Kleine Anzeigen ─────────────────────────────────────────────────────────────────────────────────

/** Grauer Tag, z. B. «Häkeln», «12 Knäuel». `dunkel`: schwarz (z. B. «Alles da», «Reicht»). */
export function Tag({ children, dunkel = false, icon, umrandet = false }: { children: ReactNode; dunkel?: boolean; icon?: IconName; umrandet?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-s px-2 py-0.5 text-xs leading-5 font-medium whitespace-nowrap ${
        dunkel ? "bg-ink text-white" : umrandet ? "border border-grau-300 text-text-sekundaer" : "bg-grau-100 text-text-sekundaer"
      }`}
    >
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

/** Älterer Name aus dem Scanner. Status immer mit Text, nie nur Farbe. */
export function Badge({ icon, children }: { typ?: string; icon?: IconName; children: ReactNode }) {
  return <Tag icon={icon} umrandet>{children}</Tag>;
}

/** Dunkler Chip, z. B. für die gewählte Farbe eines Garns. */
export function Chip({ children, punkt }: { children: ReactNode; punkt?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-sm leading-5 font-medium text-white">
      {punkt && <span className="size-3 rounded-full border border-white/50" style={{ background: punkt }} />}
      {children}
    </span>
  );
}

/** Farbpunkt eines Garns. Ohne Farbe: grauer Kreis mit Bild-Icon. */
export function Farbpunkt({ farbe, size = 20 }: { farbe?: string | null; size?: number }) {
  return farbe ? (
    <span aria-hidden className="shrink-0 rounded-full border border-black/10" style={{ width: size, height: size, background: farbe }} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-grau-200 text-grau-500" style={{ width: size, height: size }}>
      <Icon name="bild" size={Math.round(size * 0.6)} />
    </span>
  );
}

/** Mehrere Farbpunkte überlappend (Sammlungen, Material-Kachel auf Home). */
export function Farbpunkte({ farben, size = 22 }: { farben: (string | null)[]; size?: number }) {
  return (
    <span className="flex">
      {farben.slice(0, 4).map((f, i) => (
        <span key={i} className={i ? "-ml-2" : ""}>
          <span className="block rounded-full ring-2 ring-white">
            <Farbpunkt farbe={f ?? "#b3b3b3"} size={size} />
          </span>
        </span>
      ))}
    </span>
  );
}

/** Bild oder Platzhalter (graue Fläche mit Kreuz wie im Lo-Fi). */
export function Bild({ src, alt, className = "", icon }: { src?: string | null; alt: string; className?: string; icon?: IconName }) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element -- signierte Supabase-Links, kein Next-Image nötig
    return <img src={src} alt={alt} className={`object-cover ${className}`} />;
  if (icon)
    return (
      <span className={`flex items-center justify-center bg-grau-100 text-grau-500 ${className}`} aria-hidden>
        <Icon name={icon} size={28} />
      </span>
    );
  return <span aria-hidden className={`platzhalter-kreuz block ${className}`} />;
}

/** Fortschrittsbalken mit Text für Screenreader. */
export function Balken({ anteil, label }: { anteil: number; label: string }) {
  const p = Math.round(Math.max(0, Math.min(1, anteil)) * 100);
  return (
    <span role="progressbar" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} className="block h-1.5 w-full overflow-hidden rounded-full bg-grau-200">
      <span className="block h-full rounded-full bg-ink transition-[width]" style={{ width: `${p}%` }} />
    </span>
  );
}

export const prozent = (anteil: number) => `${Math.round(anteil * 100)} %`;

// ── Seitenaufbau ────────────────────────────────────────────────────────────────────────────────────

/** Kopfzeile einer Unterseite: Zurück links, Titel in der Mitte, rechts Aktionen. */
export function Kopfzeile({ titel, zurueck, rechts, onZurueck }: { titel?: string; zurueck?: string; rechts?: ReactNode; onZurueck?: () => void }) {
  return (
    <header className="flex min-h-14 items-center gap-1 px-2 py-1.5">
      {zurueck ? (
        <IconKnopf icon="back" label="Zurück" href={zurueck} />
      ) : onZurueck ? (
        <IconKnopf icon="back" label="Zurück" onClick={onZurueck} />
      ) : (
        <span className="size-11" />
      )}
      <h1 className="min-w-0 flex-1 truncate text-center text-base leading-6 font-semibold">{titel}</h1>
      <div className="flex min-w-11 items-center justify-end">{rechts}</div>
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
    <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-9 font-bold tracking-tight">{titel}</h1>
        {unter && <p className="text-sm text-text-sekundaer">{unter}</p>}
      </div>
      {rechts && <div className="flex shrink-0 items-center gap-1">{rechts}</div>}
    </div>
  );
}

/** Profil-Knopf oben rechts (Home, Projekte, Patterns). */
export function ProfilKnopf() {
  return (
    <Link href="/profil" aria-label="Profil" className="flex size-11 items-center justify-center rounded-full bg-grau-100 text-ink">
      <Icon name="person" size={20} />
    </Link>
  );
}

export function Abschnittstitel({ children, rechts, id }: { children: ReactNode; rechts?: ReactNode; id?: string }) {
  return (
    <div className="flex items-end justify-between gap-2 pt-2">
      <h2 id={id} className="text-lg leading-7 font-semibold">
        {children}
      </h2>
      {rechts}
    </div>
  );
}

/** Weisse Karte mit grauem Rand. */
export function Karte({ children, className = "", grau = false }: { children: ReactNode; className?: string; grau?: boolean }) {
  return <div className={`rounded-l ${grau ? "bg-grau-100" : "border border-grau-200 bg-white"} ${className}`}>{children}</div>;
}

/** Zeile in einer Liste: Label links, Wert rechts, optional Link mit Pfeil. */
export function Zeile({ label, wert, href, children, onClick }: { label: ReactNode; wert?: ReactNode; href?: string; children?: ReactNode; onClick?: () => void }) {
  const inhalt = (
    <>
      <span className="min-w-0 flex-1 text-base">{label}</span>
      {wert != null && <span className="truncate text-right text-sm font-medium text-ink">{wert}</span>}
      {children}
      {(href || onClick) && <Icon name="weiter" size={18} className="text-grau-500" />}
    </>
  );
  const klasse = "flex min-h-12 w-full items-center gap-2 border-b border-grau-200 py-3 text-left last:border-b-0";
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
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-grau-100 text-grau-500">
        <Icon name={icon} />
      </span>
      <p className="text-base font-semibold">{titel}</p>
      {text && <p className="text-sm text-text-sekundaer">{text}</p>}
      {children && <div className="flex w-full max-w-64 flex-col gap-2 pt-2">{children}</div>}
    </div>
  );
}

/** Hinweis in grauer Box mit Info-Icon. */
export function Hinweis({ children, icon = "info" }: { children: ReactNode; icon?: IconName }) {
  return (
    <p className="flex items-start gap-2 rounded-m bg-grau-100 px-3 py-2.5 text-sm leading-5 text-text-sekundaer">
      <Icon name={icon} size={16} className="mt-0.5" />
      <span>{children}</span>
    </p>
  );
}

/** Statuszeile oben (z. B. «Pattern gespeichert»). */
export function Bestaetigung({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mx-4 flex items-center gap-2 rounded-m bg-ink px-3 py-2.5 text-sm font-medium text-white">
      <Icon name="check" size={16} />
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
          <span className={`h-1 rounded-full ${i <= aktiv ? "bg-ink" : "bg-grau-200"}`} />
          <span className={`text-xs leading-4 ${i === aktiv ? "font-semibold text-ink" : "text-text-hinweis"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** Weisser Bereich mit Griff unten (Kamera-Screens und Sheets). */
export function BottomSheet({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-t-xl bg-white px-4 pt-2.5 pb-7">
      <span className="h-1 w-10 rounded-full bg-grau-300" aria-hidden />
      {children}
    </div>
  );
}
