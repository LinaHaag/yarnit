import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bildLinks, einPattern, sitzung } from "@/lib/daten";
import PatternBearbeiten from "./formular";

export const metadata: Metadata = { title: "Pattern bearbeiten – Yarnit" };
export const instant = false;

/** Eigenes Pattern bearbeiten. Beispiel-Patterns sind nur lesbar. */
export default async function PatternBearbeitenSeite({ params }: PageProps<"/patterns/[id]/bearbeiten">) {
  const { id } = await params;
  const { db } = await sitzung();
  const p = await einPattern(db, id);
  if (!p || p.katalog) notFound();
  const links = await bildLinks(db, [p.imagePath]);
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50">
        <PatternBearbeiten pattern={p} bildUrl={p.imagePath ? (links[p.imagePath] ?? null) : null} />
      </div>
    </div>
  );
}
