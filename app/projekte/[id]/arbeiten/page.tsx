import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bildLinks, einProjekt, meineGarne, notizenZu, sitzung } from "@/lib/daten";
import Arbeitsmodus from "./arbeitsmodus";

export const metadata: Metadata = { title: "Arbeitsmodus – Yarnit" };
export const instant = false;

/** Vollbild ohne Tab-Bar. Im Querformat (Handy) die ganze Breite, zweispaltig (Usability-Test P4-03). */
export default async function ArbeitenSeite({ params }: PageProps<"/projekte/[id]/arbeiten">) {
  const { id } = await params;
  const { db } = await sitzung();
  const p = await einProjekt(db, id);
  if (!p) notFound();
  const [notizen, garne] = await Promise.all([notizenZu(db, p.id), meineGarne(db)]);
  const fotos = await bildLinks(db, notizen.map((n) => n.photoPath));
  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-[430px] flex-col bg-creme-50 landscape:max-lg:max-w-none">
        <Arbeitsmodus projekt={p} notizen={notizen} fotos={fotos} garne={garne} />
      </div>
    </div>
  );
}
