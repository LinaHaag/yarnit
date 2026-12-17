"use client";

import { useMemo, useSyncExternalStore } from "react";
import { HOECHSTENS, rueckgaengig, weiterzaehlen, zaehlerLesen, zaehlerSchluessel, zuruecksetzen, type HomeZaehler } from "@/lib/home-zaehler";
import { Icon } from "@/app/ui/bausteine";

const EREIGNIS = "yarnit:home-rundenzaehler";
/** Ersatz, wenn der Browser das Speichern verbietet: zählt dann bis zum Neuladen. */
const ohneSpeicher = new Map<string, string>();

function lesen(schluessel: string): string | null {
  try {
    return ohneSpeicher.get(schluessel) ?? window.localStorage.getItem(schluessel);
  } catch {
    return null;
  }
}

function schreiben(schluessel: string, z: HomeZaehler) {
  const text = JSON.stringify(z);
  try {
    window.localStorage.setItem(schluessel, text);
    ohneSpeicher.delete(schluessel);
  } catch {
    ohneSpeicher.set(schluessel, text);
  }
  window.dispatchEvent(new Event(EREIGNIS));
}

function abonnieren(neu: () => void) {
  window.addEventListener(EREIGNIS, neu);
  window.addEventListener("storage", neu); // andere Tabs
  return () => {
    window.removeEventListener(EREIGNIS, neu);
    window.removeEventListener("storage", neu);
  };
}

/** Home: Rundenzähler ohne Projekt, einzeln zurücksetzbar. Ändert nie einen Projekt-Fortschritt. */
export default function HomeRundenzaehler({ personId }: { personId: string }) {
  const schluessel = zaehlerSchluessel(personId);
  const text = useSyncExternalStore(abonnieren, () => lesen(schluessel), () => null);
  const z = useMemo(() => zaehlerLesen(text), [text]);
  // Vor jeder Änderung frisch lesen, damit schnelles Tippen und andere Tabs nichts verlieren.
  const aendern = (f: (z: HomeZaehler) => HomeZaehler) => schreiben(schluessel, f(zaehlerLesen(lesen(schluessel))));
  const zurueckholen = z.vorher !== null;
  const knopf = "flex cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:opacity-40";
  return (
    <section aria-labelledby="rundenzaehler" className="flex flex-col gap-3 rounded-lg bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 id="rundenzaehler" className="font-display text-[19px] leading-6 font-semibold">
          Rundenzähler
        </h2>
        <button
          type="button"
          disabled={!zurueckholen && z.runden === 0}
          onClick={() => aendern(zurueckholen ? rueckgaengig : zuruecksetzen)}
          className="-my-2 min-h-11 cursor-pointer text-sm font-medium text-ink disabled:cursor-default disabled:opacity-40"
        >
          {zurueckholen ? "Rückgängig" : "Zurücksetzen"}
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="flex items-baseline gap-2">
          <span className="font-display text-[60px] leading-[64px] font-bold tracking-[-0.03em] tabular-nums">{z.runden}</span>
          <span className="text-[13px] text-sand-800">{z.runden === 1 ? "Runde" : "Runden"}</span>
        </p>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Eine Runde weniger" disabled={z.runden === 0} onClick={() => aendern((a) => weiterzaehlen(a, -1))} className={`${knopf} size-11 bg-creme-50 hover:bg-sand-100`}>
            <Icon name="minus" size={20} />
          </button>
          <button type="button" aria-label="Eine Runde mehr" disabled={z.runden >= HOECHSTENS} onClick={() => aendern((a) => weiterzaehlen(a, 1))} className={`${knopf} size-16 bg-ink text-white hover:bg-ink-700`}>
            <Icon name="plus" size={26} />
          </button>
        </div>
      </div>
    </section>
  );
}
