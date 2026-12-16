import type { Metadata } from "next";
import Link from "next/link";
import { Farbpunkte, Icon, ProfilKnopf } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import {
  bildLinks,
  meineGarne,
  meineProjekte,
  meinZubehoer,
  sitzung,
  vorname,
} from "@/lib/daten";
import HomeRundenzaehler from "./rundenzaehler";
import WeiterMit, { KeinProjekt } from "./weiter-mit";
import { zahl } from "@/lib/rechnen";

export const metadata: Metadata = { title: "Home – Yarnit" };

/** Liest die Sitzung aus den Cookies, wird bei jedem Aufruf neu gerendert. */
export const instant = false;

/** 01 Home: weiterarbeiten, Material, Scannen, Pattern hinzufügen, freier Rundenzähler. */
export default async function Home() {
  const { person, db } = await sitzung();
  const [garne, zubehoer, projekte] = await Promise.all([
    meineGarne(db),
    meinZubehoer(db),
    meineProjekte(db),
  ]);
  // Zuletzt bearbeitetes laufendes Projekt (Liste ist nach updated_at sortiert).
  const zuletzt = projekte.find((p) => p.status === "laufend");
  const knaeuel = garne.reduce((n, g) => n + g.skeins, 0);
  const nadeln = zubehoer
    .filter((w) => w.category !== "sonstiges" && w.category !== "seil")
    .reduce((n, w) => n + w.count, 0);
  const name = vorname(person).split(/\s+/)[0];
  const heute = new Intl.DateTimeFormat("de-CH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Zurich",
  }).format(new Date());

  const bilder = zuletzt?.imagePath ? await bildLinks(db, [zuletzt.imagePath]) : {};
  const farben = [...new Set(garne.map((g) => g.colorHex).filter((f): f is string => Boolean(f)))];
  const kachel = "flex items-center gap-3 rounded-lg bg-white p-4 text-[15px] leading-5 font-semibold hover:bg-sand-100";

  return (
    <Seite>
      <div className="flex items-start justify-between gap-2 px-5 pt-5">
        <div>
          <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">
            Hoi{name ? `, ${name}` : ""}
          </h1>
          <p className="pt-1 text-[13px] text-sand-800">{heute}</p>
        </div>
        <ProfilKnopf name={vorname(person)} />
      </div>

      <div className="flex flex-col gap-3 px-5 pt-4 pb-6">
        {zuletzt ? (
          <WeiterMit key={zuletzt.id + zuletzt.updatedAt} projekt={zuletzt} bild={zuletzt.imagePath ? bilder[zuletzt.imagePath] : null} />
        ) : (
          <KeinProjekt />
        )}

        <div className="grid grid-cols-2 gap-3">
          <Link href="/material" className="row-span-2 flex flex-col gap-3 rounded-lg bg-white p-4 hover:bg-sand-100">
            <span className="flex size-10 items-center justify-center rounded-full bg-pink-300" aria-hidden>
              <Icon name="garn" size={20} />
            </span>
            <span className="font-display pt-2 text-[19px] leading-6 font-semibold">Material</span>
            <span className="flex flex-wrap gap-2">
              <span className="rounded-sm bg-creme-50 px-2 py-1 text-xs font-medium text-sand-800">{zahl(knaeuel, 1)} Knäuel</span>
              <span className="rounded-sm bg-creme-50 px-2 py-1 text-xs font-medium text-sand-800">{nadeln} Nadeln</span>
            </span>
            {farben.length > 0 && (
              <span className="mt-auto pt-1">
                <Farbpunkte farben={farben} size={24} einzeln max={5} />
              </span>
            )}
          </Link>
          <Link href="/scan" className={kachel}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blau-300" aria-hidden>
              <Icon name="scan" size={20} />
            </span>
            Scannen
          </Link>
          <Link href="/patterns/neu" className={kachel}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-salbei-300" aria-hidden>
              <Icon name="plus" size={20} />
            </span>
            Pattern hinzufügen
          </Link>
        </div>

        <HomeRundenzaehler personId={person.id} />
      </div>
    </Seite>
  );
}
