import Link from "next/link";
import { Balken, Bild, KnopfPfeil, buttonClass } from "@/app/ui/bausteine";
import { aktuellerAbschnitt, fortschritt } from "@/lib/rechnen";
import type { Projekt } from "@/lib/typen";

/** Gemeinsame Hülle der Karte «Weiter mit» (Hi-Fi «Karte/Weiter mit»). */
function Huelle({ children, id }: { children: React.ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="flex gap-4 rounded-lg bg-white p-4">
      {children}
    </section>
  );
}

const ueberschrift = "text-[11px] leading-[14px] font-semibold tracking-[0.07em] text-sand-800 uppercase";

/**
 * Home «Weiter mit»: zuletzt bearbeitetes laufendes Projekt mit aktuellem Abschnitt und Fortschritt.
 * Gezählt und abgehakt wird im Projekt; der Rundenzähler auf Home gehört zu keinem Projekt (rundenzaehler.tsx).
 */
export default function WeiterMit({ projekt, bild }: { projekt: Projekt; bild?: string | null }) {
  const stand = projekt.state;
  const a = aktuellerAbschnitt(projekt.sections, stand)?.abschnitt;
  const s = a ? stand[a.id] : undefined;
  const w = a ? Math.max(1, a.repeats ?? 1) : 1;
  const anteil = fortschritt(projekt.sections, stand);
  return (
    <Huelle id="weiter-mit">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-2">
          <p className={ueberschrift}>Weiter mit</p>
          <h2 id="weiter-mit" className="font-display text-2xl leading-7 font-semibold">
            <Link href={`/projekte/${projekt.id}`}>{projekt.name}</Link>
          </h2>
        </div>
        {a ? (
          <p className="flex flex-wrap gap-2">
            <span className="rounded-sm bg-creme-50 px-2 py-1 text-xs font-medium text-sand-800">{a.title}</span>
            {w > 1 && (
              <span className="rounded-sm bg-creme-50 px-2 py-1 text-xs font-medium text-sand-800">
                {Math.min(w, (s?.repeatsDone ?? 0) + 1)} von {w}
              </span>
            )}
          </p>
        ) : (
          <p className="text-[13px] text-sand-800">{projekt.sections.length ? "Alles abgehakt, Zeit zum Abschliessen?" : "Ohne Anleitung"}</p>
        )}
        {projekt.sections.length > 0 && (
          <div className="flex items-center gap-3">
            <Balken anteil={anteil} label="Fortschritt" />
            <span className="shrink-0 text-[13px] font-semibold whitespace-nowrap">{Math.round(anteil * 100)} %</span>
          </div>
        )}
        <Link href={a ? `/projekte/${projekt.id}/arbeiten` : `/projekte/${projekt.id}`} className={buttonClass("primaer", "self-start pr-2")}>
          Weiter
          <KnopfPfeil />
        </Link>
      </div>
      <Bild src={bild} alt="" icon="projekte" className="h-32 w-24 shrink-0 self-center rounded-lg" />
    </Huelle>
  );
}

/** «Weiter mit», solange es kein laufendes Projekt gibt. */
export function KeinProjekt() {
  return (
    <Huelle id="weiter-mit">
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex flex-col gap-2">
          <p className={ueberschrift}>Weiter mit</p>
          <h2 id="weiter-mit" className="font-display text-2xl leading-7 font-semibold">
            Noch kein Projekt
          </h2>
          <p className="text-[13px] leading-[18px] text-sand-800">Starte eines aus deinen Patterns oder von Null an.</p>
        </div>
        <Link href="/projekte/neu" className={buttonClass("primaer", "self-start pr-2")}>
          Neues Projekt beginnen
          <KnopfPfeil />
        </Link>
      </div>
    </Huelle>
  );
}
