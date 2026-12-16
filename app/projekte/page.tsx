import type { Metadata } from "next";
import Link from "next/link";
import { Balken, Bild, Icon, Leer, ProfilKnopf, SeitenTitel, Tag, buttonClass } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { bildLinks, meineProjekte, sitzung } from "@/lib/daten";
import { fortschritt, standText } from "@/lib/rechnen";
import { TECHNIK_NAME } from "@/lib/typen";

export const metadata: Metadata = { title: "Projekte – Yarnit" };
export const instant = false;

/** 06 Projekte, Variante B (Karussell): laufende Projekte zum Weitermachen, darunter alle Projekte (Laufend / Fertig). */
export default async function ProjekteSeite({ searchParams }: PageProps<"/projekte">) {
  const { status } = await searchParams;
  const fertigAnsicht = status === "fertig";
  const { db } = await sitzung();
  const projekte = await meineProjekte(db);
  const laufend = projekte.filter((p) => p.status === "laufend");
  const liste = projekte.filter((p) => p.status === (fertigAnsicht ? "fertig" : "laufend"));
  const bilder = await bildLinks(db, projekte.map((p) => p.imagePath));

  return (
    <Seite>
      <SeitenTitel titel="Projekte" rechts={<ProfilKnopf />} />
      {projekte.length === 0 ? (
        <Leer icon="nadel" titel="Noch keine Projekte" text="Starte ein Projekt aus deinen Patterns oder von Null an – mit Anleitung zum Abhaken und Rundenzähler.">
          <Link href="/projekte/neu" className={buttonClass("primaer")}>Neues Projekt beginnen</Link>
          <Link href="/patterns" className={buttonClass("sekundaer")}>Patterns ansehen</Link>
        </Leer>
      ) : (
        <div className="flex flex-col gap-5 pt-2 pb-8">
          {laufend.length > 0 && (
            <section aria-labelledby="weiter">
              <h2 id="weiter" className="px-4 pb-2 font-semibold">Weitermachen</h2>
              <ul className="ohne-scrollbalken flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
                {laufend.map((p) => {
                  const f = fortschritt(p.sections, p.state);
                  return (
                    <li key={p.id} className="w-[78%] shrink-0 snap-start">
                      <Link href={`/projekte/${p.id}`} className="bg-white flex h-full flex-col gap-2 rounded-lg p-3">
                        <Bild src={p.imagePath ? bilder[p.imagePath] : null} alt="" className="aspect-[16/10] w-full rounded-md" />
                        <span className="line-clamp-1 font-semibold">{p.name}</span>
                        <span className="line-clamp-1 text-sm text-text-sekundaer">{standText(p) ?? "Ohne Anleitung"}</span>
                        {p.sections.length > 0 && (
                          <span className="flex items-center gap-2">
                            <Balken anteil={f} label={`Fortschritt ${p.name}`} />
                            <span className="shrink-0 text-sm font-semibold whitespace-nowrap">{Math.round(f * 100)} %</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section aria-labelledby="alle" className="flex flex-col gap-2 px-4">
            <div className="flex items-baseline justify-between">
              <h2 id="alle" className="font-semibold">Alle Projekte</h2>
              <span className="text-sm text-text-hinweis">{projekte.length}</span>
            </div>
            <nav aria-label="Status" className="flex gap-2">
              {[{ id: "laufend", label: "Laufend", href: "/projekte" }, { id: "fertig", label: "Fertig", href: "/projekte?status=fertig" }].map((c) => {
                const an = (c.id === "fertig") === fertigAnsicht;
                return (
                  <Link key={c.id} href={c.href} aria-current={an ? "page" : undefined} className={`flex min-h-9 items-center rounded-full px-3.5 text-sm ${an ? "bg-gelb-300 font-semibold text-ink" : "bg-white ring-1 ring-sand-100 ring-inset"}`}>
                    {c.label} {c.id === "fertig" ? projekte.length - laufend.length : laufend.length}
                  </Link>
                );
              })}
            </nav>
            {liste.length === 0 ? (
              <p className="py-4 text-sm text-text-sekundaer">{fertigAnsicht ? "Noch kein Projekt abgeschlossen." : "Gerade kein laufendes Projekt."}</p>
            ) : (
              <ul>
                {liste.map((p) => {
                  const f = fortschritt(p.sections, p.state);
                  return (
                    <li key={p.id}>
                      <Link href={`/projekte/${p.id}`} className="bg-white flex min-h-16 items-center gap-3 border-b border-grau-200 py-2">
                        <Bild src={p.imagePath ? bilder[p.imagePath] : null} alt="" className="size-12 shrink-0 rounded-sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{p.name}</span>
                          <span className="flex flex-wrap gap-1 pt-0.5">
                            {p.technique && <Tag>{TECHNIK_NAME[p.technique]}</Tag>}
                            {p.status === "fertig" ? <Tag dunkel>Fertig</Tag> : p.sections.length > 0 && <Tag>{Math.round(f * 100)} %</Tag>}
                          </span>
                        </span>
                        <Icon name="weiter" size={18} className="text-grau-500" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link href="/projekte/neu" className={buttonClass("sekundaer", "mt-2 w-full")}>
              <Icon name="plus" size={16} /> Neues Projekt
            </Link>
          </section>
        </div>
      )}
    </Seite>
  );
}
