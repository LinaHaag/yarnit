import type { Metadata } from "next";
import Link from "next/link";
import { Icon, Kopfzeile, Tag, buttonClass } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { meineGarne, meineMasse, meineProjekte, sitzung, vorname } from "@/lib/daten";
import { gramm, zahl } from "@/lib/rechnen";
import { statistik } from "@/lib/statistik";

export const metadata: Metadata = { title: "Profil – Yarnit" };
export const instant = false;

/** 07 Profil: Name mit «Bearbeiten» (→ Konto), Garn-Geschichte aus echten Daten, Grössentabelle, Konto & Einstellungen. */
export default async function ProfilSeite() {
  const { person, db } = await sitzung();
  const [garne, projekte, masse] = await Promise.all([meineGarne(db), meineProjekte(db), meineMasse(db)]);
  const s = statistik(garne, projekte);
  const name = vorname(person) || "Ohne Namen";
  const initialen = name.split(/\s+/).map((t) => t[0]).join("").slice(0, 2).toUpperCase();
  const seit = s.seit ? new Intl.DateTimeFormat("de-CH", { month: "long", year: "numeric" }).format(new Date(s.seit)) : null;
  const erfasst = masse.filter((m) => m.valueCm != null).length;
  const leer = garne.length === 0 && projekte.length === 0;

  return (
    <Seite>
      <Kopfzeile titel="Profil" zurueck="/" />
      <div className="flex flex-col gap-4 px-4 pb-8">
        <div className="flex items-center gap-3">
          <span className="flex size-14 items-center justify-center rounded-full bg-grau-100 text-lg font-semibold">{initialen}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold">{name}</p>
            <p className="truncate text-sm text-text-sekundaer">{person.email}</p>
          </div>
          <Link href="/konto" className={buttonClass("sekundaer", "min-h-9 rounded-full px-3 text-sm")}>
            <Icon name="edit" size={14} /> Bearbeiten
          </Link>
        </div>

        <section aria-labelledby="geschichte" className="flex flex-col gap-3">
          <h2 id="geschichte" className="text-lg font-semibold">Deine Garn-Geschichte</h2>
          {leer ? (
            <p className="rounded-l bg-grau-100 p-4 text-sm text-text-sekundaer">
              Hier wächst deine Statistik, sobald du Garn erfasst und Projekte abschliesst. <Link href="/scan" className="font-medium text-ink underline">Erstes Garn scannen</Link>
            </p>
          ) : (
            <>
              <div className="rounded-l bg-grau-100 p-4">
                <p className="flex items-baseline gap-2">
                  <Icon name="garn" size={20} />
                  <span className="text-3xl font-bold">{gramm(s.verarbeitetG)}</span>
                </p>
                <p className="text-sm text-text-sekundaer">Garn verarbeitet – aus {s.abgeschlossen} {s.abgeschlossen === 1 ? "fertigen Projekt" : "fertigen Projekten"}</p>
                {s.verarbeitetM > 0 && (
                  <p className="pt-1 text-sm">
                    Aneinandergereiht rund {s.verarbeitetM >= 1000 ? `${zahl(s.verarbeitetM / 1000, 1)} km` : `${zahl(s.verarbeitetM, 0)} m`}
                    {s.fussballfelder >= 1 ? ` – so lang wie ${s.fussballfelder} ${s.fussballfelder === 1 ? "Fussballfeld" : "Fussballfelder"}.` : "."}
                  </p>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-2">
                <Kachel icon="garn" label="Knäuel im Vorrat" wert={zahl(s.vorratKnaeuel, 1)} unter={`${gramm(s.vorratG)} in ${s.farben} Farben`} />
                <Kachel icon="projekte" label="Projekte gestartet" wert={String(s.gestartet)} unter={seit ? `seit ${seit}` : "noch keins"} />
                <Kachel icon="check" label="Abgeschlossen" wert={String(s.abgeschlossen)} unter={`${Math.round(s.quote * 100)} % fertig gemacht`} />
                <Kachel icon="nadel" label="Gerade offen" wert={String(s.offen)} unter={s.offen === 1 ? "Projekt in Arbeit" : "Projekte in Arbeit"} />
              </dl>
              {s.gestartet > 0 && (
                <div className="rounded-l border border-grau-200 p-3">
                  <p className="flex justify-between pb-2 text-sm font-medium"><span>Deine Projekte</span><span>{s.gestartet}</span></p>
                  <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                    <span className="bg-ink" style={{ flex: s.abgeschlossen }} />
                    <span className="bg-grau-400" style={{ flex: s.offen }} />
                  </div>
                  <p className="flex gap-3 pt-2 text-xs text-text-sekundaer">
                    <span>● Abgeschlossen {s.abgeschlossen}</span>
                    <span className="text-grau-500">●</span><span className="-ml-2">In Arbeit {s.offen}</span>
                  </p>
                </div>
              )}
              {(s.lieblings.dicke || s.lieblings.technik || s.lieblings.farbe || s.lieblings.faser) && (
                <div className="rounded-l bg-grau-100 p-3">
                  <p className="pb-2 text-sm font-medium">Am liebsten</p>
                  <p className="flex flex-wrap gap-1.5">
                    {s.lieblings.dicke && <Tag umrandet>Garndicke {s.lieblings.dicke}</Tag>}
                    {s.lieblings.technik && <Tag umrandet>{s.lieblings.technik.name} {Math.round(s.lieblings.technik.anteil * 100)} %</Tag>}
                    {s.lieblings.farbe && <Tag umrandet>Lieblingsfarbe {s.lieblings.farbe}</Tag>}
                    {s.lieblings.faser && <Tag umrandet>{s.lieblings.faser}</Tag>}
                  </p>
                </div>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="fuer-projekte" className="flex flex-col gap-2">
          <h2 id="fuer-projekte" className="text-lg font-semibold">Für deine Projekte</h2>
          <Link href="/profil/masse" className="flex items-center gap-3 rounded-l border border-grau-200 p-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-grau-100"><Icon name="mass" size={18} /></span>
            <span className="flex-1">
              <span className="block font-medium">Grössentabelle</span>
              <span className="block text-xs text-text-hinweis">{erfasst} {erfasst === 1 ? "Mass" : "Masse"} erfasst</span>
            </span>
            <Icon name="weiter" size={18} />
          </Link>
          <Link href="/konto" className="flex min-h-12 items-center rounded-l border border-grau-200 px-3 text-sm">
            <span className="flex-1">Konto & Einstellungen</span>
            <Icon name="weiter" size={18} />
          </Link>
        </section>
      </div>
    </Seite>
  );
}

function Kachel({ icon, label, wert, unter }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; wert: string; unter: string }) {
  return (
    <div className="flex flex-col rounded-l border border-grau-200 p-3">
      <dt className="flex items-center gap-1.5 text-xs text-text-sekundaer"><Icon name={icon} size={14} /> {label}</dt>
      <dd className="text-2xl font-bold">{wert}</dd>
      <dd className="text-xs text-text-hinweis">{unter}</dd>
    </div>
  );
}
