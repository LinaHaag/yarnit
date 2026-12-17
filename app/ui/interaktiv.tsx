"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./bausteine";
import { zahl } from "@/lib/rechnen";

// ── Tab-Bar ─────────────────────────────────────────────────────────────────────────────────────────

export type Tab = "home" | "projekte" | "material" | "patterns";

const TABS: { tab: Tab; href: string; label: string; icon: IconName }[] = [
  { tab: "home", href: "/", label: "Home", icon: "home" },
  { tab: "projekte", href: "/projekte", label: "Projekte", icon: "projekte" },
  { tab: "material", href: "/material", label: "Material", icon: "garn" },
  { tab: "patterns", href: "/patterns", label: "Patterns", icon: "patterns" },
];

function tabAusPfad(pfad: string): Tab | null {
  if (pfad === "/") return "home";
  for (const t of TABS) if (t.href !== "/" && pfad.startsWith(t.href)) return t.tab;
  return null;
}

/**
 * Eine Tab-Bar für alle Screens: Home – Projekte – Hinzufügen (+) – Material – Patterns.
 * Der aktive Tab ergibt sich aus der Adresse; im Profil ist keiner aktiv.
 */
export function TabBar() {
  const pfad = usePathname();
  const aktiv = tabAusPfad(pfad);
  const [plus, setPlus] = useState(false);
  const eintrag = (t: (typeof TABS)[number]) => {
    const an = aktiv === t.tab;
    return (
      <Link
        key={t.tab}
        href={t.href}
        aria-current={an ? "page" : undefined}
        className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs leading-4 schmal:min-h-11 ${an ? "font-semibold text-ink" : "font-medium text-sand-800"}`}
      >
        <Icon name={t.icon} size={24} />
        <span className="schmal:sr-only">{t.label}</span>
      </Link>
    );
  };
  return (
    <>
      <nav aria-label="Hauptnavigation" className="sticky bottom-0 z-20 mt-auto px-3 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))] niedrig:static niedrig:pb-3 schmal:px-1">
        <div className="flex items-center rounded-full bg-white px-3 py-2 shadow-tabbar schmal:px-1 schmal:py-1">
          {TABS.slice(0, 2).map(eintrag)}
          <span className="flex flex-1 justify-center">
            <button
              type="button"
              onClick={() => setPlus(true)}
              aria-haspopup="dialog"
              aria-label="Hinzufügen"
              className="flex size-[52px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-white hover:bg-ink-700 schmal:size-11"
            >
              <Icon name="plus" size={26} />
            </button>
          </span>
          {TABS.slice(2).map(eintrag)}
        </div>
      </nav>
      <Sheet offen={plus} onClose={() => setPlus(false)} titel="Hinzufügen">
        <HinzufuegenListe onWahl={() => setPlus(false)} />
      </Sheet>
    </>
  );
}

/** Inhalt des «+»-Sheets: Garn scannen, Pattern erfassen, Neues Projekt starten. */
function HinzufuegenListe({ onWahl }: { onWahl: () => void }) {
  const eintraege: { gruppe: string; href: string; icon: IconName; farbe: string; titel: string; text: string }[] = [
    { gruppe: "Garn", href: "/scan", icon: "scan", farbe: "bg-blau-300", titel: "Garn scannen", text: "Strichcode scannen oder Banderole fotografieren" },
    { gruppe: "Pattern", href: "/patterns/neu", icon: "plus", farbe: "bg-salbei-300", titel: "Pattern erfassen", text: "Foto aufnehmen, Datei oder Link einfügen" },
    { gruppe: "Projekt", href: "/projekte/neu", icon: "projekte", farbe: "bg-gelb-300", titel: "Neues Projekt starten", text: "Aus deiner Pattern-Bibliothek oder von Null an" },
  ];
  return (
    <ul className="flex flex-col gap-4">
      {eintraege.map((e) => (
        <li key={e.href} className="flex flex-col gap-2">
          <p className="text-xs leading-4 font-semibold tracking-[0.07em] text-sand-800 uppercase">{e.gruppe}</p>
          <Link href={e.href} onClick={onWahl} className="flex items-center gap-3 rounded-lg bg-creme-50 px-4 py-3 hover:bg-sand-100">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-ink ${e.farbe}`}>
              <Icon name={e.icon} size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{e.titel}</span>
              <span className="block text-xs text-sand-800">{e.text}</span>
            </span>
            <Icon name="weiter" size={20} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ── Bottom-Sheet als Dialog ─────────────────────────────────────────────────────────────────────────

/**
 * Bottom-Sheet über dem Screen (natives <dialog>: Fokus bleibt drin, Esc schliesst, Fokus kommt danach zurück).
 */
export function Sheet({
  offen,
  onClose,
  titel,
  children,
  fuss,
}: {
  offen: boolean;
  onClose: () => void;
  titel: string;
  children: ReactNode;
  fuss?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Schliessen beim Aufräumen soll onClose nicht auslösen (das «close»-Ereignis kommt erst später an).
  const intern = useRef(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (offen && !d.open) d.showModal();
    if (!offen && d.open) d.close();
    // Wird die Seite verlassen (Next hält die alte Seite versteckt am Leben), das Sheet schliessen. Sonst bleibt ein
    // unsichtbarer modaler Dialog offen und sperrt die neue Seite (Usability-Test P4-01).
    return () => {
      if (d.open) {
        intern.current = true;
        d.close();
      }
    };
  }, [offen]);
  return (
    <dialog
      ref={ref}
      onClose={() => {
        if (intern.current) {
          intern.current = false;
          return;
        }
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={titel}
      className="m-0 mx-auto mt-auto max-h-[90dvh] w-full max-w-[430px] overflow-hidden rounded-t-xl bg-white p-0 text-ink backdrop:bg-ink-900/50 open:flex open:flex-col"
    >
      <div className="flex justify-center pt-3" aria-hidden>
        <span className="h-1 w-10 rounded-full bg-sand-600" />
      </div>
      <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-2">
        <h2 className="font-display text-2xl leading-7 font-semibold">{titel}</h2>
        <button type="button" onClick={onClose} aria-label="Schliessen" className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-creme-50 hover:bg-sand-100">
          <Icon name="x" size={20} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-6">{offen && children}</div>
      {fuss && <div className="border-t border-sand-100 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{fuss}</div>}
    </dialog>
  );
}

// ── Zähler −/+ ──────────────────────────────────────────────────────────────────────────────────────

export function Stepper({
  wert,
  onChange,
  min = 0,
  max = 9999,
  schritt = 1,
  label,
  einheit,
  gross = false,
  eintippen = false,
}: {
  wert: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  schritt?: number;
  label: string;
  einheit?: string;
  gross?: boolean;
  /** Zahl in der Mitte auch eintippen (z. B. 1.5 oder 3.25 Knäuel), nicht nur mit +/-. */
  eintippen?: boolean;
}) {
  const knopf = gross ? "size-16" : "size-11";
  const [text, setText] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-3" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`${label} weniger`}
        disabled={wert <= min}
        onClick={() => {
          setText(null);
          onChange(Math.max(min, +(wert - schritt).toFixed(2)));
        }}
        className={`${knopf} flex cursor-pointer items-center justify-center rounded-full bg-creme-50 ring-1 ring-sand-100 ring-inset hover:bg-sand-100 disabled:opacity-40`}
      >
        <Icon name="minus" size={20} />
      </button>
      {eintippen ? (
        <input
          aria-label={label}
          inputMode="decimal"
          value={text ?? zahl(wert)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value.replace(/[’']/g, "").replace(",", "."));
            if (e.target.value.trim() && Number.isFinite(n) && n >= min && n <= max) onChange(Math.round(n * 100) / 100);
            else if (!e.target.value.trim()) onChange(min);
          }}
          onBlur={() => setText(null)}
          className="h-11 w-14 rounded-md bg-creme-50 text-center text-[15px] font-semibold tabular-nums outline-none focus:ring-2 focus:ring-ink"
        />
      ) : (
        <output aria-live="polite" className="min-w-6 text-center text-[15px] font-semibold tabular-nums">
          {zahl(wert)}
          {einheit && <span className="sr-only"> {einheit}</span>}
        </output>
      )}
      <button
        type="button"
        aria-label={`${label} mehr`}
        disabled={wert >= max}
        onClick={() => {
          setText(null);
          onChange(Math.min(max, +(wert + schritt).toFixed(2)));
        }}
        className={`${knopf} flex cursor-pointer items-center justify-center rounded-full bg-ink text-white hover:bg-ink-700 disabled:opacity-40`}
      >
        <Icon name="plus" size={gross ? 24 : 20} />
      </button>
    </span>
  );
}

// ── Auswahl-Chips ───────────────────────────────────────────────────────────────────────────────────

/** Chips, von denen einer gewählt ist (gelb). `leer`: nochmals antippen hebt die Wahl auf. */
export function ChipWahl<T extends string | number>({
  optionen,
  wert,
  onChange,
  label,
  leer = false,
}: {
  optionen: readonly { wert: T; label: string }[];
  wert: T | null;
  onChange: (w: T | null) => void;
  label: string;
  leer?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {optionen.map((o) => {
        const an = o.wert === wert;
        return (
          <button
            key={String(o.wert)}
            type="button"
            role="radio"
            aria-checked={an}
            onClick={() => onChange(an && leer ? null : o.wert)}
            className={`min-h-11 cursor-pointer rounded-full px-4 text-[13px] text-ink ${an ? "bg-gelb-300 font-semibold" : "bg-white font-medium ring-1 ring-sand-100 ring-inset hover:bg-sand-100 in-[dialog]:bg-creme-50 in-[dialog]:ring-0"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Umschalter mit zwei Teilen (Garn | Zubehör, Entdecken | Meine Patterns) als Links. */
export function Umschalter({ teile }: { teile: { label: string; href: string; aktiv: boolean }[] }) {
  return (
    <div className="mx-4 flex rounded-full bg-sand-100 p-1">
      {teile.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.aktiv ? "page" : undefined}
          className={`flex min-h-10 flex-1 items-center justify-center rounded-full text-sm ${t.aktiv ? "bg-white font-semibold text-ink shadow-umschalter" : "font-medium text-sand-800"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

/** Text, der nach ein paar Zeilen abgeschnitten ist, mit «Ganze Anleitung anzeigen». */
export function Aufklappen({ children, mehr = "Mehr anzeigen", weniger = "Weniger anzeigen", hoehe = 220 }: { children: ReactNode; mehr?: string; weniger?: string; hoehe?: number }) {
  const [offen, setOffen] = useState(false);
  return (
    <div>
      <div className="relative overflow-hidden" style={offen ? undefined : { maxHeight: hoehe }}>
        {children}
        {!offen && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-creme-50" />}
      </div>
      <button type="button" onClick={() => setOffen((o) => !o)} aria-expanded={offen} className="mt-1 flex min-h-11 cursor-pointer items-center gap-1 text-sm font-medium underline underline-offset-4">
        {offen ? weniger : mehr}
        <Icon name={offen ? "auf" : "ab"} size={16} />
      </button>
    </div>
  );
}
