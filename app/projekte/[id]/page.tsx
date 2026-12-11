import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bestaetigung, Bild, Farbpunkt, Icon, Kopfzeile, Tag } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { bildLinks, einProjekt, meineGarne, meinZubehoer, notizenZu, sitzung } from "@/lib/daten";
import { eigeneNadelnImBereich, gramm, zahl } from "@/lib/rechnen";
import { TECHNIK_NAME } from "@/lib/typen";
import { GarnTauschen, ProjektAblauf, ProjektMenue } from "../teile";

export const metadata: Metadata = { title: "Projekt – Yarnit" };
export const instant = false;

const NADEL_NAME = { haekelnadel: "Häkelnadel", stricknadel: "Stricknadeln", rundstricknadel: "Rundstricknadel", nadelspiel: "Nadelspiel" } as const;

/** Projekt-Detail (Lo-Fi «Projekt – wie ein Pattern»): Aufbau wie das Pattern, dazu Fortschritt, «Du bist hier», dein Garn, Notizen. */
export default async function ProjektSeite({ params, searchParams }: PageProps<"/projekte/[id]">) {
  const { id } = await params;
  const { neu } = await searchParams;
  const { db } = await sitzung();
  const p = await einProjekt(db, id);
  if (!p) notFound();
  const [garne, zubehoer, notizen] = await Promise.all([meineGarne(db), meinZubehoer(db), notizenZu(db, p.id)]);
  const links = await bildLinks(db, [p.imagePath, p.sourceFile, ...p.sourcePhotos, ...notizen.map((n) => n.photoPath)]);
  const hast = eigeneNadelnImBereich(p.needles, p.technique, zubehoer);
  const minuten = p.sourceMeta.dauer ? `${Math.floor(p.sourceMeta.dauer / 60)}:${String(p.sourceMeta.dauer % 60).padStart(2, "0")}` : null;

  const mitte = (
    <div className="flex flex-col gap-4 px-4 pt-4">
      {p.comment && (
        <p className="flex items-start gap-2 rounded-l bg-grau-100 px-3 py-2.5 text-sm"><Icon name="notiz" size={16} className="mt-0.5 shrink-0" /> {p.comment}</p>
      )}
      <section aria-labelledby="dein-garn" className="flex flex-col gap-2">
        <h2 id="dein-garn" className="text-lg font-semibold">Dein Garn</h2>
        {p.yarns.length === 0 ? (
          <p className="text-sm text-text-sekundaer">Kein Garn erfasst. <Link href={`/projekte/${p.id}/bearbeiten`} className="underline">Garn hinzufügen</Link></p>
        ) : (
          <ul className="rounded-l border border-grau-200">
            {p.yarns.map((g) => {
              const y = garne.find((x) => x.id === g.stashYarnId);
              return (
                <li key={g.id} className="flex min-h-14 items-center gap-3 border-b border-grau-200 px-3 last:border-b-0">
                  <Farbpunkt farbe={y?.colorHex ?? null} size={20} />
                  {y ? (
                    <Link href={`/material/garn/${y.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{y.name}</span>
                      <span className="block text-xs text-text-hinweis">{y.colorName ? `${y.colorName} – ` : ""}{g.label}</span>
                    </Link>
                  ) : (
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{g.label}{g.role ? ` – ${g.role}` : ""}</span>
                      <span className="block text-xs text-text-hinweis">noch offen</span>
                    </span>
                  )}
                  {g.grams != null && <span className="rounded-s bg-grau-100 px-1.5 py-0.5 text-xs">{gramm(g.grams)}</span>}
                  {p.status === "laufend" && <GarnTauschen projektId={p.id} garn={g} garne={garne} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {p.needles && (
        <section aria-labelledby="nadeln" className="flex flex-col gap-2">
          <h2 id="nadeln" className="text-lg font-semibold">Nadeln</h2>
          <div className="flex items-center gap-3 rounded-l border border-grau-200 p-3">
            <Icon name="nadel" size={20} />
            <span className="flex-1">
              <span className="block text-sm font-semibold">
                {NADEL_NAME[p.needles.type]} {p.needles.chosenMm ? `${zahl(p.needles.chosenMm)} mm` : `${zahl(p.needles.min)}${p.needles.max !== p.needles.min ? `–${zahl(p.needles.max)}` : ""} mm`}
              </span>
              {p.needles.chosenMm ? (
                <span className="block text-xs text-text-hinweis">Pattern: {zahl(p.needles.min)}{p.needles.max !== p.needles.min ? `–${zahl(p.needles.max)}` : ""} mm</span>
              ) : p.needles.max !== p.needles.min ? (
                <span className="block text-xs text-text-hinweis">Nimm eine Grösse im Bereich</span>
              ) : null}
            </span>
            {hast.length > 0 && <Tag dunkel>Hast du: {hast.map((h) => zahl(h)).join(" und ")} mm</Tag>}
          </div>
        </section>
      )}

      {p.materials.length > 0 && (
        <section aria-labelledby="material">
          <h2 id="material" className="pb-1 text-sm text-text-sekundaer">Weiteres Material</h2>
          <ul>
            {p.materials.map((m, i) => (
              <li key={i} className="flex min-h-10 items-center gap-2 border-b border-grau-200 text-sm">
                <Icon name="plus" size={14} className="text-grau-500" />
                <span className="flex-1">{m.name}</span>
                {m.count != null && m.count > 1 && <span className="text-text-hinweis">{m.count} Stück</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(p.sourceUrl || p.sourceFile || p.sourcePhotos.length > 0 || p.patternId) && (
        <section aria-labelledby="original" className="flex flex-col gap-2">
          <h2 id="original" className="text-lg font-semibold">Original</h2>
          {p.sourceFile && links[p.sourceFile] && (
            <a href={links[p.sourceFile]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-l border border-grau-200 p-3">
              <Icon name="datei" size={20} /><span className="flex-1 truncate text-sm font-semibold">{p.sourceName ?? "Pattern.pdf"}</span><Icon name="extern" size={18} />
            </a>
          )}
          {p.sourceUrl && (
            <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-l border border-grau-200 p-3">
              <Icon name={p.sourceKind === "video" ? "video" : "link"} size={20} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.sourceKind === "video" ? "YouTube-Video" : (p.sourceName ?? "Webseite")}</span>
                <span className="flex gap-1 pt-0.5">{minuten && <Tag>{minuten}</Tag>}<Tag>{new URL(p.sourceUrl).hostname.replace(/^www\./, "")}</Tag></span>
              </span>
              <Icon name="extern" size={18} />
            </a>
          )}
          {p.sourcePhotos.length > 0 && (
            <ul className="ohne-scrollbalken -mx-4 flex gap-2 overflow-x-auto px-4">
              {p.sourcePhotos.map((f, i) => links[f] && (
                <li key={f} className="shrink-0">
                  <a href={links[f]} target="_blank" rel="noopener noreferrer" aria-label={`Seite ${i + 1} öffnen`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link */}
                    <img src={links[f]} alt={`Seite ${i + 1}`} className="h-36 w-28 rounded-m border border-grau-200 object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {p.patternId && <Link href={`/patterns/${p.patternId}`} className="flex min-h-11 items-center gap-2 text-sm font-medium"><Icon name="patterns" size={16} /> Zum Pattern</Link>}
        </section>
      )}
    </div>
  );

  return (
    <Seite>
      {neu === "1" && <div className="pt-3"><Bestaetigung>Projekt erstellt. Angaben kannst du jederzeit ergänzen.</Bestaetigung></div>}
      <Kopfzeile zurueck="/projekte" rechts={<ProjektMenue projekt={p} garne={garne} />} />
      <div className="flex flex-col gap-3 px-4 pb-3">
        {p.imagePath && links[p.imagePath] ? <Bild src={links[p.imagePath]} alt={`Bild: ${p.name}`} className="aspect-[4/3] w-full rounded-l" /> : null}
        <h1 className="text-2xl leading-8 font-bold">{p.name}</h1>
        <div className="flex flex-wrap gap-1">
          {p.technique && <Tag icon="nadel">{TECHNIK_NAME[p.technique]}</Tag>}
          {p.object && <Tag>{p.object}</Tag>}
          <Tag dunkel={p.status === "fertig"}>{p.status === "fertig" ? "Fertig" : "In Arbeit"}</Tag>
        </div>
      </div>
      <div className="pb-6">
        <ProjektAblauf projekt={p} notizen={notizen} fotos={links} mitte={mitte} info={p.info} />
      </div>
    </Seite>
  );
}
