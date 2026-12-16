import type { Metadata } from "next";
import Link from "next/link";
import { Balken, Bild, Icon, Leer, ProfilKnopf, SeitenTitel, Tag, buttonClass } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { bildLinks, meineProjekte, sitzung, vorname } from "@/lib/daten";
import { aktuellerAbschnitt, fortschritt } from "@/lib/rechnen";
import { TECHNIK_NAME, type Projekt } from "@/lib/typen";

export const metadata: Metadata = { title: "Projekte – Yarnit" };
export const instant = false;

/** 06 Projekte, Variante B (Karussell): laufende Projekte zum Weitermachen, darunter alle Projekte (Laufend / Fertig). */
export default async function ProjekteSeite({ searchParams }: PageProps<"/projekte">) {
  const { status } = await searchParams;
  const fertigAnsicht = status === "fertig";
  const { db, person } = await sitzung();
  const projekte = await meineProjekte(db);
  const laufend = projekte.filter((p) => p.status === "laufend");
  const liste = projekte.filter((p) => p.status === (fertigAnsicht ? "fertig" : "laufend"));
  const bilder = await bildLinks(db, projekte.map((p) => p.imagePath));

  return (
    <Seite>
      <SeitenTitel titel="Projekte" rechts={<ProfilKnopf name={vorname(person)} />} />
      {projekte.length === 0 ? (
        <Leer icon="projekte" titel="Noch keine Projekte" text="Starte ein Projekt aus deinen Patterns oder von Null an, mit Anleitung zum Abhaken und Rundenzähler.">
          <Link href="/projekte/neu" className={buttonClass("primaer")}>Neues Projekt beginnen</Link>
          <Link href="/patterns" className={buttonClass("sekundaer")}>Patterns ansehen</Link>
        </Leer>
      ) : (
        <div className="flex flex-col gap-6 pt-2 pb-8">
          {laufend.length > 0 && (
            <section aria-labelledby="weiter">
              <h2 id="weiter" className="font-display text-[19px] leading-6 font-semibold px-5 pb-3">Weitermachen</h2>
              <ul className="ohne-scrollbalken flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-1">
                {laufend.map((p) => {
                  const f = fortschritt(p.sections, p.state);
                  return (
                    <li key={p.id} className="w-[78%] shrink-0 snap-start">
                      <Link href={`/projekte/${p.id}`} className="flex h-full flex-col gap-3 rounded-lg bg-white p-3 pb-4 hover:bg-sand-100">
                        <Bild src={p.imagePath ? bilder[p.imagePath] : null} alt="" icon={p.imagePath ? undefined : "projekte"} className="aspect-[4/3] w-full rounded-md" />
                        <span className="font-display line-clamp-1 px-1 text-2xl leading-7 font-semibold">{p.name}</span>
                        <StandTags p={p} />
                        {p.sections.length > 0 && (
                          <span className="flex items-center gap-3 px-1">
                            <Balken anteil={f} label={`Fortschritt ${p.name}`} />
                            <span className="shrink-0 text-[13px] font-semibold whitespace-nowrap">{Math.round(f * 100)} %</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section aria-labelledby="alle" className="flex flex-col gap-3 px-5">
            <div className="flex items-baseline justify-between">
              <h2 id="alle" className="font-display text-[19px] leading-6 font-semibold">Alle Projekte</h2>
              <span className="text-[13px] text-sand-800">{projekte.length}</span>
            </div>
            <nav aria-label="Status" className="flex gap-2">
              {[{ id: "laufend", label: "Laufend", href: "/projekte" }, { id: "fertig", label: "Fertig", href: "/projekte?status=fertig" }].map((c) => {
                const an = (c.id === "fertig") === fertigAnsicht;
                return (
                  <Link key={c.id} href={c.href} aria-current={an ? "page" : undefined} className={`flex min-h-11 items-center rounded-full px-4 text-[13px] ${an ? "bg-gelb-300 font-semibold text-ink" : "bg-white font-medium hover:bg-sand-100"}`}>
                    {c.label} {c.id === "fertig" ? projekte.length - laufend.length : laufend.length}
                  </Link>
                );
              })}
            </nav>
            {liste.length === 0 ? (
              <p className="py-4 text-sm text-sand-800">{fertigAnsicht ? "Noch kein Projekt abgeschlossen." : "Gerade kein laufendes Projekt."}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {liste.map((p) => {
                  const f = fortschritt(p.sections, p.state);
                  return (
                    <li key={p.id}>
                      <Link href={`/projekte/${p.id}`} className="flex min-h-16 items-center gap-3 rounded-lg bg-white p-2 pr-4 hover:bg-sand-100">
                        <Bild src={p.imagePath ? bilder[p.imagePath] : null} alt="" icon={p.imagePath ? undefined : "projekte"} className="size-14 shrink-0 rounded-md" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{p.name}</span>
                          <span className="flex flex-wrap gap-1.5 pt-1">
                            {p.technique && <Tag>{TECHNIK_NAME[p.technique]}</Tag>}
                            {p.status === "fertig" && <Tag dunkel>Fertig</Tag>}
                          </span>
                        </span>
                        {p.status !== "fertig" && p.sections.length > 0 && <span className="text-[13px] font-medium">{Math.round(f * 100)} %</span>}
                        <Icon name="weiter" size={20} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link href="/projekte/neu" className={buttonClass("sekundaer", "w-full")}>
              <Icon name="plus" size={20} /> Neues Projekt
            </Link>
          </section>
        </div>
      )}
    </Seite>
  );
}

/** Aktueller Abschnitt und Wiederholung als Tags (Karussell «Weitermachen»). */
function StandTags({ p }: { p: Projekt }) {
  const a = aktuellerAbschnitt(p.sections, p.state)?.abschnitt;
  if (!a) return <span className="px-1 text-[13px] text-sand-800">{p.sections.length ? "Alles abgehakt" : "Ohne Anleitung"}</span>;
  const w = Math.max(1, a.repeats ?? 1);
  const jetzt = Math.min(w, (p.state[a.id]?.repeatsDone ?? 0) + 1);
  return (
    <span className="flex flex-wrap gap-2 px-1">
      <Tag>{a.title}</Tag>
      {w > 1 && <Tag>{jetzt} von {w}</Tag>}
    </span>
  );
}
