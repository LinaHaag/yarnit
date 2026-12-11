"use client";

import Link from "next/link";
import { Balken, Button, buttonClass } from "@/app/ui/bausteine";
import { FehlerText } from "@/app/material/teile";
import { RundenZaehler, hauptAktion, useStand } from "@/app/projekte/teile";
import { abhaken, fortschritt, wiederholungFertig } from "@/lib/rechnen";
import type { Projekt } from "@/lib/typen";

/**
 * Home «Weiter mit»: zuletzt bearbeitetes laufendes Projekt mit dem aktuellen Abschnitt und Rundenzähler.
 * Zählen ändert den Fortschritt nicht; sind alle Wiederholungen gezählt, wird der Abschnitt abgehakt.
 */
export default function WeiterMit({ projekt }: { projekt: Projekt }) {
  const { stand, setze, fehler, aktuell } = useStand(projekt);
  const a = aktuell?.abschnitt;
  const s = a ? stand[a.id] : undefined;
  const w = a ? Math.max(1, a.repeats ?? 1) : 1;
  const anteil = fortschritt(projekt.sections, stand);
  return (
    <section aria-labelledby="weiter-mit" className="flex flex-col gap-3 rounded-l bg-grau-100 p-4">
      <div>
        <p className="text-xs font-semibold tracking-wide text-text-hinweis">WEITER MIT</p>
        <h2 id="weiter-mit" className="text-lg font-semibold">
          <Link href={`/projekte/${projekt.id}`}>{projekt.name}</Link>
        </h2>
        {a ? (
          <p className="text-sm text-text-sekundaer">
            {a.title}{w > 1 ? `, ${a.repeatLabel || "Wiederholung"} ${Math.min(w, (s?.repeatsDone ?? 0) + 1)} von ${w}` : ""}
          </p>
        ) : (
          <p className="text-sm text-text-sekundaer">{projekt.sections.length ? "Alles abgehakt – Zeit zum Abschliessen?" : "Ohne Anleitung"}</p>
        )}
      </div>
      {projekt.sections.length > 0 && (
        <div className="flex items-center gap-2">
          <Balken anteil={anteil} label="Fortschritt" />
          <span className="text-sm font-semibold">{Math.round(anteil * 100)} %</span>
        </div>
      )}
      {a && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-m bg-white p-2">
          <RundenZaehler a={a} s={s} onChange={(n) => setze(a, n)} />
          <Button stil="sekundaer" className="min-h-10 px-3 text-sm" onClick={() => setze(a, w > 1 ? wiederholungFertig(a, s) : abhaken(a, s, true))}>
            {hauptAktion(a, s)}
          </Button>
        </div>
      )}
      <FehlerText fehler={fehler} />
      <Link href={a ? `/projekte/${projekt.id}/arbeiten` : `/projekte/${projekt.id}`} className={buttonClass("primaer", "w-full")}>
        Weiter
      </Link>
    </section>
  );
}
