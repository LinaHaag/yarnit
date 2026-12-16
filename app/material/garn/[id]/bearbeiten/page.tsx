import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { istUuid, meinGarn, sitzung } from "@/lib/daten";
import GarnBearbeiten from "./formular";

export const metadata: Metadata = { title: "Garn bearbeiten – Yarnit" };
export const instant = false;

/** Angaben eines eigenen Garns ändern (ohne Tab-Bar, wie das Erfassen). */
export default async function GarnBearbeitenSeite({ params }: PageProps<"/material/garn/[id]/bearbeiten">) {
  const { id } = await params;
  if (!istUuid(id)) notFound();
  const { db } = await sitzung();
  const garn = await meinGarn(db, id);
  if (!garn) notFound();
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50">
        <GarnBearbeiten garn={garn} />
      </div>
    </div>
  );
}
