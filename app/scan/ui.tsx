/**
 * Bausteine für den Scan-Flow im Stil «Hell & Klar» (weiss, Türkis für Hauptaktionen, Pastell für Inhalte).
 * Icons liegen als SVG in public/design und werden per CSS-Maske eingefärbt.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type IconName =
  | "ai" | "back" | "edit" | "flash" | "minus" | "more" | "plus" | "scan" | "warn" | "x";

/** Icon in der aktuellen Textfarbe (`currentColor`). */
export function Icon({ name, size = 24, className = "" }: { name: IconName; size?: number; className?: string }) {
  const url = `url(/design/icon-${name}.svg)`;
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ width: size, height: size, maskImage: url, WebkitMaskImage: url, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }}
    />
  );
}

type ButtonStil = "primaer" | "sekundaer" | "text";

const BUTTON_STIL: Record<ButtonStil, string> = {
  primaer: "bg-marke-primaer text-text-auf-primaer hover:bg-marke-primaer-hover disabled:bg-deaktiviert-flaeche disabled:text-deaktiviert-text",
  sekundaer:
    "border-[1.5px] border-line bg-hintergrund-flaeche text-text-primaer hover:bg-hintergrund-zart disabled:text-deaktiviert-text",
  text: "text-text-sekundaer hover:text-text-primaer disabled:text-deaktiviert-text",
};

export const buttonClass = (stil: ButtonStil = "primaer", extra = "") =>
  `inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-m px-6 py-3 text-base leading-5 font-semibold transition-colors ${BUTTON_STIL[stil]} ${extra}`;

/** Button: Primär (eine Hauptaktion pro Screen), Sekundär, Text. «Lädt» zeigt Spinner und sperrt doppeltes Tippen. */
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

/** Kreisel in der aktuellen Textfarbe. */
export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent"
      style={{ width: size, height: size }}
    />
  );
}

/** Eingabefeld mit sichtbarem Label und Hinweis. Fehler: roter Rahmen plus Text mit ⚠ und Lösung. */
export function Feld({
  label,
  hinweis,
  fehler,
  children,
}: {
  label: string;
  hinweis?: ReactNode;
  fehler?: string | null;
  children: ReactNode;
}) {
  return (
    <label className="flex w-full flex-col gap-1">
      <span className="text-sm leading-5 font-semibold text-text-primaer">{label}</span>
      {children}
      {fehler ? (
        <span className="text-sm leading-5 text-status-fehler">⚠ {fehler}</span>
      ) : (
        hinweis && <span className="text-sm leading-5 text-text-hinweis">{hinweis}</span>
      )}
    </label>
  );
}

export const eingabeClass = (fehler?: boolean) =>
  `min-h-12 w-full rounded-m bg-hintergrund-flaeche px-4 py-3 text-base leading-6 text-text-primaer outline-none placeholder:text-text-hinweis ${
    fehler ? "border-2 border-status-fehler" : "border border-rahmen-feld focus:border-2 focus:border-rahmen-fokus focus:px-[15px]"
  }`;

type BadgeTyp = "erfolg" | "warnung" | "fehler" | "info" | "ki";

const BADGE_TYP: Record<BadgeTyp, string> = {
  erfolg: "bg-status-erfolg-weich text-status-erfolg",
  warnung: "bg-status-warnung-weich text-status-warnung",
  fehler: "bg-status-fehler-weich text-status-fehler",
  info: "bg-tuerkis-weich text-text-primaer",
  ki: "bg-pink-weich text-text-primaer",
};

/** Badge: Status immer mit Icon und Text, nie nur Farbe. */
export function Badge({ typ, icon, children }: { typ: BadgeTyp; icon?: IconName; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-4 font-medium tracking-[0.2px] ${BADGE_TYP[typ]}`}>
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

/** Kopfzeile einer Unterseite: Zurück-Pfeil oben links, Trefferfläche 44 × 44 px. */
export function Kopf({ titel, onZurueck }: { titel: string; onZurueck: () => void }) {
  return (
    <header className="flex items-center gap-1 bg-hintergrund-seite px-1 py-2">
      <button type="button" aria-label="Zurück" onClick={onZurueck} className="flex size-11 cursor-pointer items-center justify-center rounded-full text-text-primaer">
        <Icon name="back" />
      </button>
      <h1 className="flex-1 text-center text-base leading-6 font-semibold text-text-primaer">{titel}</h1>
      <span className="size-11" />
    </header>
  );
}

export const SCHRITTE = ["Kamera", "Ergebnis", "Speichern"] as const;

/** Schritt-Anzeige: Kamera → Ergebnis → Speichern. */
export function Schritte({ aktiv }: { aktiv: 0 | 1 | 2 }) {
  return (
    <ol className="flex gap-1.5" aria-label="Fortschritt">
      {SCHRITTE.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col gap-1" aria-current={i === aktiv ? "step" : undefined}>
          <span className={`h-1 rounded-full ${i <= aktiv ? "bg-marke-primaer" : "bg-rahmen-standard"}`} />
          <span className={`text-xs leading-4 ${i === aktiv ? "font-semibold text-text-primaer" : "text-text-hinweis"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** Bottom Sheet auf dunklem Kamerabild, mit Griff. */
export function BottomSheet({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-t-xl bg-hintergrund-flaeche px-4 pt-2.5 pb-7">
      <span className="h-1 w-10 rounded-full bg-line" aria-hidden />
      {children}
    </div>
  );
}

/** Ring-Kennzahl: Zahl in einem farbigen Kreis, darunter ein Label (Konzept «Hell & Klar»). */
export function Ring({
  wert,
  label,
  farbe,
  anteil = 1,
  hell = false,
  size = 76,
}: {
  wert: string;
  label: string;
  /** CSS-Farbe des Rings, z. B. "var(--color-gelb)". */
  farbe: string;
  /** 0–1: wie viel vom Ring gefüllt ist (1 = ganz). */
  anteil?: number;
  /** Auf farbiger Fläche: weisser Ring und weisse Schrift. */
  hell?: boolean;
  size?: number;
}) {
  const r = size / 2 - 3;
  const u = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={3} stroke={hell ? "rgb(255 255 255 / 0.35)" : "var(--color-line)"} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            stroke={farbe}
            strokeDasharray={u}
            strokeDashoffset={u * (1 - Math.max(0, Math.min(1, anteil)))}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center text-lg font-medium ${hell ? "text-text-auf-dunkel" : "text-text-primaer"}`}>
          {wert}
        </span>
      </div>
      <span className={`text-xs leading-4 ${hell ? "text-text-auf-dunkel/85" : "text-text-hinweis"}`}>{label}</span>
    </div>
  );
}

/** Wollknäuel-Illustration (einfaches SVG), Farbe frei wählbar. */
export function Knaeuel({ size = 120, farbe = "#9a9ea8", className = "" }: { size?: number; farbe?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden className={className}>
      <circle cx="56" cy="56" r="44" fill={farbe} />
      <circle cx="56" cy="56" r="44" fill="url(#knaeuel-licht)" />
      <circle cx="56" cy="56" r="45.5" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" />
      <g fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="2.5" strokeLinecap="round">
        <path d="M20 40c20-8 48-6 70 10" />
        <path d="M14 58c24-10 56-6 82 12" />
        <path d="M22 82c18-8 40-8 60 2" />
        <path d="M40 14c-10 22-10 54 4 84" />
        <path d="M66 13c10 20 12 50-2 84" />
      </g>
      <path d="M92 84c8 6 10 14 20 18" fill="none" stroke={farbe} strokeWidth="3" strokeLinecap="round" />
      <defs>
        <radialGradient id="knaeuel-licht" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** Dunkler Pill-Chip, z. B. für die Farbe eines Garns. */
export function Chip({ children, punkt }: { children: ReactNode; punkt?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-s bg-ink px-3 py-1.5 text-sm leading-5 font-medium text-text-auf-dunkel">
      {punkt && <span className="size-3 rounded-full border border-white/40" style={{ background: punkt }} />}
      {children}
    </span>
  );
}
