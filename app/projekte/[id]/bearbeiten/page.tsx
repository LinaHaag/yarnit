import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bildLinks, einProjekt, sitzung } from "@/lib/daten";
import ProjektBearbeiten from "./formular";

export const metadata: Metadata = { title: "Projekt bearbeiten – Yarnit" };
export const instant = false;

export default async function ProjektBearbeitenSeite({ params }: PageProps<"/projekte/[id]/bearbeiten">) {
  const { id } = await params;
  const { db } = await sitzung();
  const p = await einProjekt(db, id);
  if (!p) notFound();
  const links = await bildLinks(db, [p.imagePath]);
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50">
        <ProjektBearbeiten projekt={p} bildUrl={p.imagePath ? (links[p.imagePath] ?? null) : null} />
      </div>
    </div>
  );
}
