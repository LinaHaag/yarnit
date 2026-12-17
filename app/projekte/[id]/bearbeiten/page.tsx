import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bildLinks, einProjekt, meineGarne, sitzung } from "@/lib/daten";
import { zahl } from "@/lib/rechnen";
import ProjektBearbeiten from "./formular";

export const metadata: Metadata = { title: "Projekt bearbeiten – Yarnit" };
export const instant = false;

export default async function ProjektBearbeitenSeite({ params }: PageProps<"/projekte/[id]/bearbeiten">) {
  const { id } = await params;
  const { db } = await sitzung();
  const p = await einProjekt(db, id);
  if (!p) notFound();
  const [links, garne] = await Promise.all([bildLinks(db, [p.imagePath]), meineGarne(db)]);
  const deinGarn: Record<string, string> = {};
  for (const g of p.yarns) {
    const y = garne.find((x) => x.id === g.stashYarnId);
    if (y) deinGarn[g.id] = [y.name, y.colorName, `${zahl(y.skeins)} Knäuel`].filter(Boolean).join(" · ");
  }
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50">
        <ProjektBearbeiten projekt={p} deinGarn={deinGarn} bildUrl={p.imagePath ? (links[p.imagePath] ?? null) : null} />
      </div>
    </div>
  );
}
