import type { Metadata } from "next";
import Link from "next/link";
import { Farbpunkte, Icon, ProfilKnopf, buttonClass } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import {
  meineGarne,
  meineProjekte,
  meinZubehoer,
  sitzung,
  vorname,
} from "@/lib/daten";
import HomeRundenzaehler from "./rundenzaehler";
import WeiterMit from "./weiter-mit";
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
    .filter((w) => w.category !== "sonstiges")
    .reduce((n, w) => n + w.count, 0);
  const name = vorname(person).split(/\s+/)[0];
  const heute = new Intl.DateTimeFormat("de-CH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Zurich",
  }).format(new Date());

  return (
    <Seite>
      <div className="flex items-start justify-between px-4 pt-5">
        <div>
          <h1 className="text-[28px] leading-9 font-bold">
            Hoi{name ? `, ${name}` : ""}
          </h1>
          <p className="text-sm text-text-sekundaer">{heute}</p>
        </div>
        <ProfilKnopf />
      </div>

      <div className="flex flex-col gap-3 px-4 pt-4 pb-6">
        {zuletzt ? (
          <WeiterMit key={zuletzt.id + zuletzt.updatedAt} projekt={zuletzt} />
        ) : (
          <section
            aria-label="Weiter mit"
            className="rounded-l bg-grau-100 p-4"
          >
            <p className="text-xs font-semibold tracking-wide text-text-hinweis">
              WEITER MIT
            </p>
            <p className="pt-1 text-base font-semibold">Noch kein Projekt</p>
            <p className="text-sm text-text-sekundaer">
              Starte eines aus deinen Patterns oder von Null an.
            </p>
            <Link
              href="/projekte/neu"
              className={buttonClass("primaer", "mt-3")}
            >
              Neues Projekt beginnen
            </Link>
          </section>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/material"
            className="row-span-2 flex flex-col gap-2 rounded-l border border-grau-200 p-4"
          >
            <Icon name="garn" size={22} />
            <span className="font-semibold">Material</span>
            <span className="flex flex-wrap gap-1.5 text-xs text-text-sekundaer">
              <span className="rounded-s bg-grau-100 px-2 py-0.5">
                {zahl(knaeuel, 1)} Knäuel
              </span>
              <span className="rounded-s bg-grau-100 px-2 py-0.5">
                {nadeln} Nadeln
              </span>
            </span>
            <span className="mt-auto pt-2">
              <Farbpunkte
                farben={garne.slice(0, 4).map((g) => g.colorHex)}
                size={26}
              />
            </span>
          </Link>
          <Link
            href="/scan"
            className="flex flex-col gap-2 rounded-l border border-grau-200 p-4"
          >
            <Icon name="scan" size={22} />
            <span className="font-medium">Scannen</span>
          </Link>
          <Link
            href="/patterns/neu"
            className="flex flex-col gap-2 rounded-l border border-grau-200 p-4"
          >
            <Icon name="plus" size={22} />
            <span className="font-medium">Pattern hinzufügen</span>
          </Link>
        </div>

        <HomeRundenzaehler personId={person.id} />
      </div>
    </Seite>
  );
}
