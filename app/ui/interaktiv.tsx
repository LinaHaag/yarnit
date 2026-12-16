"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./bausteine";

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
        className={`relative flex min-h-14 flex-1 flex-col items-center justify-end gap-1 pb-1 text-xs ${an ? "font-semibold text-ink" : "text-text-hinweis"}`}
      >
        {an && <span className="absolute top-0 h-0.5 w-6 rounded-full bg-ink" aria-hidden />}
        <Icon name={t.icon} size={22} />
        {t.label}
      </Link>
    );
  };
  return (
    <>
      <nav aria-label="Hauptnavigation" className="sticky bottom-0 z-20 mt-auto flex items-end border-t border-grau-200 bg-white px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {TABS.slice(0, 2).map(eintrag)}
        <button
          type="button"
          onClick={() => setPlus(true)}
          aria-haspopup="dialog"
          className="flex flex-1 cursor-pointer flex-col items-center gap-1 pb-1 text-xs text-text-hinweis"
        >
          <span className="-mt-7 flex size-14 items-center justify-center rounded-full bg-ink text-white shadow-md">
            <Icon name="plus" size={28} />
          </span>
          Hinzufügen
        </button>
        {TABS.slice(2).map(eintrag)}
      </nav>
      <Sheet offen={plus} onClose={() => setPlus(false)} titel="Hinzufügen">
        <HinzufuegenListe onWahl={() => setPlus(false)} />
      </Sheet>
    </>
  );
}

/** Inhalt des «+»-Sheets: Garn scannen, Pattern erfassen, Neues Projekt starten. */
function HinzufuegenListe({ onWahl }: { onWahl: () => void }) {
  const eintraege: { gruppe: string; href: string; icon: IconName; titel: string; text: string }[] = [
    { gruppe: "Garn", href: "/scan", icon: "garn", titel: "Garn scannen", text: "Strichcode scannen oder Banderole fotografieren" },
    { gruppe: "Pattern", href: "/patterns/neu", icon: "datei", titel: "Pattern erfassen", text: "Foto aufnehmen, Datei oder Link einfügen" },
    { gruppe: "Projekt", href: "/projekte/neu", icon: "nadel", titel: "Neues Projekt starten", text: "Aus deiner Pattern-Bibliothek oder von Null an" },
  ];
  return (
    <ul className="flex flex-col gap-1">
      {eintraege.map((e) => (
        <li key={e.href}>
          <p className="pt-2 text-xs text-text-hinweis">{e.gruppe}</p>
          <Link href={e.href} onClick={onWahl} className="flex items-center gap-3 py-2.5">
            <span className="flex size-11 items-center justify-center rounded-full bg-grau-100">
              <Icon name={e.icon} size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{e.titel}</span>
              <span className="block text-sm text-text-hinweis">{e.text}</span>
            </span>
            <Icon name="weiter" size={18} className="text-grau-500" />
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
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (offen && !d.open) d.showModal();
    if (!offen && d.open) d.close();
  }, [offen]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={titel}
      className="m-0 mx-auto mt-auto max-h-[90dvh] w-full max-w-[430px] overflow-hidden rounded-t-2xl bg-white p-0 text-ink backdrop:bg-black/40 open:flex open:flex-col"
    >
      <div className="flex justify-center pt-2.5" aria-hidden>
        <span className="h-1 w-10 rounded-full bg-grau-300" />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pt-2">
        <h2 className="text-lg font-semibold">{titel}</h2>
        <button type="button" onClick={onClose} aria-label="Schliessen" className="flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-grau-100">
          <Icon name="x" size={20} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">{offen && children}</div>
      {fuss && <div className="border-t border-grau-200 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{fuss}</div>}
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
}: {
  wert: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  schritt?: number;
  label: string;
  einheit?: string;
  gross?: boolean;
}) {
  const knopf = gross ? "size-12" : "size-9";
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-grau-300 p-0.5" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`${label} weniger`}
        disabled={wert <= min}
        onClick={() => onChange(Math.max(min, +(wert - schritt).toFixed(2)))}
        className={`${knopf} flex cursor-pointer items-center justify-center rounded-full hover:bg-grau-100 disabled:opacity-40`}
      >
        <Icon name="minus" size={16} />
      </button>
      <output aria-live="polite" className="min-w-8 text-center text-sm font-semibold tabular-nums">
        {String(wert).replace(".", ",")}
        {einheit && <span className="sr-only"> {einheit}</span>}
      </output>
      <button
        type="button"
        aria-label={`${label} mehr`}
        disabled={wert >= max}
        onClick={() => onChange(Math.min(max, +(wert + schritt).toFixed(2)))}
        className={`${knopf} flex cursor-pointer items-center justify-center rounded-full bg-ink text-white disabled:opacity-40`}
      >
        <Icon name="plus" size={16} />
      </button>
    </span>
  );
}

// ── Auswahl-Chips ───────────────────────────────────────────────────────────────────────────────────

/** Chips, von denen einer gewählt ist (schwarz). `leer`: nochmals antippen hebt die Wahl auf. */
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
            className={`min-h-9 cursor-pointer rounded-full px-3.5 text-sm ${an ? "bg-ink font-medium text-white" : "border border-grau-300 bg-white text-ink"}`}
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
    <div className="mx-4 flex rounded-m bg-grau-100 p-1">
      {teile.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.aktiv ? "page" : undefined}
          className={`flex min-h-10 flex-1 items-center justify-center rounded-s text-sm ${t.aktiv ? "bg-white font-semibold text-ink shadow-sm" : "text-text-hinweis"}`}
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
        {!offen && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white" />}
      </div>
      <button type="button" onClick={() => setOffen((o) => !o)} aria-expanded={offen} className="mt-1 flex min-h-11 cursor-pointer items-center gap-1 text-sm font-semibold">
        {offen ? weniger : mehr}
        <Icon name={offen ? "auf" : "ab"} size={16} />
      </button>
    </div>
  );
}
