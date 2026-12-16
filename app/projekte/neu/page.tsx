import type { Metadata } from "next";
import { allePatterns, bildLinks, einPattern, meineGarne, meineLikes, meinZubehoer, sitzung } from "@/lib/daten";
import ProjektEroeffnen from "./eroeffnen";

export const metadata: Metadata = { title: "Projekt starten – Yarnit" };
export const instant = false;

/** Vollbild ohne Tab-Bar. `?pattern=<id>`: aus diesem Pattern starten. */
export default async function ProjektNeuSeite({ searchParams }: PageProps<"/projekte/neu">) {
  const { pattern } = await searchParams;
  const { db } = await sitzung();
  const [patterns, likes, garne, zubehoer] = await Promise.all([allePatterns(db), meineLikes(db), meineGarne(db), meinZubehoer(db)]);
  const start = typeof pattern === "string" ? await einPattern(db, pattern) : null;
  const meine = patterns.filter((p) => !p.katalog || likes.has(p.id));
  const bilder = await bildLinks(db, [...meine.map((p) => p.imagePath), start?.imagePath]);
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50">
        <ProjektEroeffnen patterns={meine} start={start} garne={garne} zubehoer={zubehoer} bilder={bilder} />
      </div>
    </div>
  );
}
