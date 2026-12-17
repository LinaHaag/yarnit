import type { Metadata } from "next";
import Link from "next/link";
import { Icon, SeitenTitel, Tag } from "@/app/ui/bausteine";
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
      <SeitenTitel titel="Profil" />
      <div className="flex flex-col gap-6 px-5 pb-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-white p-4">
          <span className="flex size-[72px] shrink-0 items-center justify-center rounded-full bg-sand-100 text-xl font-semibold">{initialen}</span>
          <div className="min-w-0 flex-1 basis-32">
            <p className="truncate text-[19px] font-semibold">{name}</p>
            <p className="truncate text-[13px] text-sand-800">{person.email}</p>
          </div>
          <Link href="/konto" className="flex min-h-11 items-center text-sm font-medium hover:underline">Bearbeiten</Link>
        </div>

        <section aria-labelledby="geschichte" className="flex flex-col gap-3">
          <h2 id="geschichte" className={H2}>Deine Garn-Geschichte</h2>
          {leer ? (
            <p className="rounded-lg bg-gelb-100 p-5 text-sm">
              Hier wächst deine Statistik, sobald du Garn erfasst und Projekte abschliesst. <Link href="/scan" className="font-semibold underline underline-offset-4">Erstes Garn scannen</Link>
            </p>
          ) : (
            <>
              <div className="flex flex-col gap-2 rounded-lg bg-gelb-100 p-5">
                <p className="font-display text-[60px] leading-[64px] font-bold tracking-tight">{gramm(s.verarbeitetG)}</p>
                <p className="text-[15px] font-semibold">Garn verarbeitet, aus {s.abgeschlossen} {s.abgeschlossen === 1 ? "fertigen Projekt" : "fertigen Projekten"}</p>
                {s.verarbeitetM > 0 && (
                  <p className="text-[13px] leading-[18px]">
                    Aneinandergereiht rund {s.verarbeitetM >= 1000 ? `${zahl(s.verarbeitetM / 1000, 1)} km` : `${zahl(s.verarbeitetM, 0)} m`}
                    {s.fussballfelder >= 1 ? `, so lang wie ${s.fussballfelder} ${s.fussballfelder === 1 ? "Fussballfeld" : "Fussballfelder"}` : ""}
                  </p>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-3">
                <Kachel icon="garn" farbe="bg-pink-300" label="Knäuel im Vorrat" wert={zahl(s.vorratKnaeuel, 1)} unter={`${gramm(s.vorratG)} in ${s.farben} Farben`} />
                <Kachel icon="projekte" farbe="bg-blau-300" label="Projekte gestartet" wert={String(s.gestartet)} unter={seit ? `seit ${seit}` : "noch keins"} />
                <Kachel icon="check" farbe="bg-salbei-300" label="Abgeschlossen" wert={String(s.abgeschlossen)} unter={`${Math.round(s.quote * 100)} % fertig gemacht`} />
                <Kachel icon="projekte" farbe="bg-gelb-300" label="Gerade offen" wert={String(s.offen)} unter={s.offen === 1 ? "Projekt in Arbeit" : "Projekte in Arbeit"} />
              </dl>
              {s.gestartet > 0 && (
                <div className="flex flex-col gap-3 rounded-lg bg-white p-4">
                  <p className="flex justify-between text-[15px] font-semibold"><span>Deine Projekte</span><span>{s.gestartet}</span></p>
                  <div className="flex h-3 gap-1 overflow-hidden" aria-hidden>
                    {s.abgeschlossen > 0 && <span className="rounded-full bg-gelb-300" style={{ flex: s.abgeschlossen }} />}
                    {s.offen > 0 && <span className="rounded-full bg-salbei-300" style={{ flex: s.offen }} />}
                  </div>
                  <p className="flex flex-wrap gap-2">
                    <span className="flex items-center gap-2 rounded-sm bg-creme-50 px-3 py-1.5 text-xs font-semibold"><span className="size-2 rounded-full bg-gelb-300" />Abgeschlossen {s.abgeschlossen}</span>
                    <span className="flex items-center gap-2 rounded-sm bg-creme-50 px-3 py-1.5 text-xs font-semibold"><span className="size-2 rounded-full bg-salbei-300" />In Arbeit {s.offen}</span>
                  </p>
                </div>
              )}
              {(s.lieblings.dicke || s.lieblings.technik || s.lieblings.farbe || s.lieblings.faser) && (
                <div className="flex flex-col gap-3 rounded-lg bg-white p-4">
                  <p className="text-[15px] font-semibold">Am liebsten</p>
                  <p className="flex flex-wrap gap-2">
                    {s.lieblings.dicke && <Tag>Garndicke {s.lieblings.dicke}</Tag>}
                    {s.lieblings.technik && <Tag>{s.lieblings.technik.name} {Math.round(s.lieblings.technik.anteil * 100)} %</Tag>}
                    {s.lieblings.farbe && <Tag>Lieblingsfarbe {s.lieblings.farbe}</Tag>}
                    {s.lieblings.faser && <Tag>{s.lieblings.faser}</Tag>}
                  </p>
                </div>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="fuer-projekte" className="flex flex-col gap-3">
          <h2 id="fuer-projekte" className={H2}>Für deine Projekte</h2>
          <Link href="/profil/masse" className="flex min-h-16 items-center gap-3 rounded-lg bg-white p-4 hover:bg-sand-100">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blau-300" aria-hidden><Icon name="mass" size={20} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Grössentabelle</span>
              <span className="block text-xs text-sand-800">{erfasst} {erfasst === 1 ? "Mass" : "Masse"} erfasst</span>
            </span>
            <Icon name="weiter" size={20} />
          </Link>
          <Link href="/konto" className="flex min-h-16 items-center gap-3 rounded-lg bg-white p-4 hover:bg-sand-100">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-creme-50" aria-hidden><Icon name="person" size={20} /></span>
            <span className="min-w-0 flex-1 text-[15px] font-semibold">Konto & Einstellungen</span>
            <Icon name="weiter" size={20} />
          </Link>
        </section>
      </div>
    </Seite>
  );
}

const H2 = "font-display text-[19px] leading-6 font-semibold";

function Kachel({ icon, farbe, label, wert, unter }: { icon: Parameters<typeof Icon>[0]["name"]; farbe: string; label: string; wert: string; unter: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-white p-4">
      <span className={`mb-2 flex size-8 items-center justify-center rounded-full ${farbe}`} aria-hidden><Icon name={icon} size={16} /></span>
      <dd className="font-display order-1 text-[30px] leading-9 font-bold">{wert}</dd>
      <dt className="order-2 text-[13px] font-semibold">{label}</dt>
      <dd className="order-3 text-xs text-sand-800">{unter}</dd>
    </div>
  );
}
