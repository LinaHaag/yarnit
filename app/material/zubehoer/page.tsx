import type { Metadata } from "next";
import Link from "next/link";
import { Icon, IconKnopf, Leer, SeitenTitel } from "@/app/ui/bausteine";
import { Umschalter } from "@/app/ui/interaktiv";
import { Seite } from "@/app/ui/seite";
import { meinZubehoer, sitzung } from "@/lib/daten";
import { zahl } from "@/lib/rechnen";
import { KATEGORIE_NAME, type Werkzeug, type ZubehoerKategorie } from "@/lib/typen";
import { ErfassenKnopf } from "./teile";

export const metadata: Metadata = { title: "Zubehör – Yarnit" };
export const instant = false;

const FILTER = [
  { id: "alle", label: "Alle" },
  { id: "haekeln", label: "Häkeln" },
  { id: "stricken", label: "Stricken" },
  { id: "sonstiges", label: "Sonstiges" },
] as const;

const ABSCHNITTE: { id: "haekeln" | "stricken"; titel: string; kategorien: ZubehoerKategorie[] }[] = [
  { id: "haekeln", titel: "Häkeln", kategorien: ["haekelnadel"] },
  { id: "stricken", titel: "Stricken", kategorien: ["stricknadel", "rundstricknadel", "nadelspiel"] },
];

/** 04 Material, Reiter «Zubehör»: Nadeln als Kategorien mit vorhandenen Grössen, Sonstiges einzeln. */
export default async function ZubehoerSeite({ searchParams }: PageProps<"/material/zubehoer">) {
  const { db } = await sitzung();
  const { f } = await searchParams;
  const filter = FILTER.some((x) => x.id === f) ? (f as (typeof FILTER)[number]["id"]) : "alle";
  const alles = await meinZubehoer(db);
  const sonstiges = alles.filter((w) => w.category === "sonstiges");

  return (
    <Seite>
      <SeitenTitel titel="Material" rechts={<IconKnopf icon="search" label="Garn suchen" href="/material?suche=1" umrandet />} />
      <Umschalter
        teile={[
          { label: "Garn", href: "/material", aktiv: false },
          { label: "Zubehör", href: "/material/zubehoer", aktiv: true },
        ]}
      />
      <nav aria-label="Filter" className="ohne-scrollbalken flex gap-2 overflow-x-auto px-4 pt-3">
        {FILTER.map((x) => (
          <Link
            key={x.id}
            href={x.id === "alle" ? "/material/zubehoer" : `/material/zubehoer?f=${x.id}`}
            aria-current={filter === x.id ? "page" : undefined}
            className={`flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-sm ${filter === x.id ? "bg-gelb-300 font-semibold text-ink" : "bg-white ring-1 ring-sand-100 ring-inset"}`}
          >
            {x.label}
          </Link>
        ))}
      </nav>

      {alles.length === 0 ? (
        <Leer icon="nadel" titel="Noch kein Zubehör" text="Erfasse deine Häkel- und Stricknadeln. Dann siehst du bei Patterns und Garnen, ob du die passende Grösse hast.">
          <ErfassenKnopf label="Zubehör erfassen" stil="breit" />
        </Leer>
      ) : (
        <div className="flex flex-col gap-5 px-4 pt-4 pb-24">
          {ABSCHNITTE.filter((a) => filter === "alle" || filter === a.id).map((a) => (
            <section key={a.id} aria-labelledby={`z-${a.id}`} className="flex flex-col gap-2">
              <h2 id={`z-${a.id}`} className="font-semibold">{a.titel}</h2>
              {a.kategorien.map((k) => (
                <KategorieKarte key={k} kategorie={k} nadeln={alles.filter((w) => w.category === k)} />
              ))}
            </section>
          ))}
          {(filter === "alle" || filter === "sonstiges") && (
            <section aria-labelledby="z-sonstiges" className="flex flex-col gap-2">
              <h2 id="z-sonstiges" className="font-semibold">Sonstiges</h2>
              {sonstiges.length > 0 && (
                <ul className="bg-white rounded-lg ">
                  {sonstiges.map((w) => (
                    <li key={w.id}>
                      <Link href={`/material/zubehoer/sonstiges/${w.id}`} className="bg-white flex min-h-14 items-center gap-3 border-b border-grau-200 px-3 last-of-type:border-b-0">
                        <span className="flex size-8 items-center justify-center rounded-sm bg-grau-100"><Icon name="datei" size={16} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{w.name}</span>
                          <span className="block text-xs text-text-hinweis">{unterzeile(w)}</span>
                        </span>
                        <Icon name="weiter" size={18} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <ErfassenKnopf start={{ category: "sonstiges" }} label="Eigenes Material oder Kategorie" stil="gestrichelt" />
            </section>
          )}
        </div>
      )}

      {alles.length > 0 && (
        <div className="pointer-events-none sticky bottom-28 z-10 -mt-16 flex justify-end px-4 [&>*]:pointer-events-auto">
          <ErfassenKnopf />
        </div>
      )}
    </Seite>
  );
}

function unterzeile(w: Werkzeug) {
  if (w.variants.length) return `${w.variants.length} ${w.variantKind === "groessen" ? "Grössen" : "Farben"}`;
  return `${w.count} Stück`;
}

function KategorieKarte({ kategorie, nadeln }: { kategorie: ZubehoerKategorie; nadeln: Werkzeug[] }) {
  const groessen = [...new Set(nadeln.filter((n) => n.count > 0).map((n) => n.sizeMm as number))].sort((a, b) => a - b);
  return (
    <Link href={`/material/zubehoer/${kategorie}`} className="bg-white flex flex-col gap-2 rounded-lg p-3">
      <span className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="nadel" size={16} /> {KATEGORIE_NAME[kategorie]}
        <Icon name="weiter" size={18} className="ml-auto" />
      </span>
      {groessen.length ? (
        <span className="flex flex-wrap items-center gap-1.5 text-xs">
          {groessen.map((g) => (
            <span key={g} className="rounded-sm bg-grau-100 px-2 py-1 font-medium">{zahl(g)}</span>
          ))}
          <span className="text-text-hinweis">mm</span>
        </span>
      ) : (
        <span className="text-xs text-text-hinweis">Noch keine erfasst</span>
      )}
    </Link>
  );
}
