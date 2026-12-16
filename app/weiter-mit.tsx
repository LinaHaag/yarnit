import Link from "next/link";
import { Balken, buttonClass } from "@/app/ui/bausteine";
import { aktuellerAbschnitt, fortschritt } from "@/lib/rechnen";
import type { Projekt } from "@/lib/typen";

/**
 * Home «Weiter mit»: zuletzt bearbeitetes laufendes Projekt mit aktuellem Abschnitt und Fortschritt.
 * Gezählt und abgehakt wird im Projekt; der Rundenzähler auf Home gehört zu keinem Projekt (rundenzaehler.tsx).
 */
export default function WeiterMit({ projekt }: { projekt: Projekt }) {
  const stand = projekt.state;
  const a = aktuellerAbschnitt(projekt.sections, stand)?.abschnitt;
  const s = a ? stand[a.id] : undefined;
  const w = a ? Math.max(1, a.repeats ?? 1) : 1;
  const anteil = fortschritt(projekt.sections, stand);
  return (
    <section aria-labelledby="weiter-mit" className="flex flex-col gap-3 rounded-lg bg-grau-100 p-4">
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
          <span className="shrink-0 text-sm font-semibold whitespace-nowrap">{Math.round(anteil * 100)} %</span>
        </div>
      )}
      <Link href={a ? `/projekte/${projekt.id}/arbeiten` : `/projekte/${projekt.id}`} className={buttonClass("primaer", "w-full")}>
        Weiter
      </Link>
    </section>
  );
}
