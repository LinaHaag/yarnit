import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bestaetigung, Bild, Garnkreis, Icon, Kopfzeile, Tag, ZUBEHOER_ICON } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { bildLinks, einProjekt, meineGarne, meinZubehoer, notizenZu, sitzung } from "@/lib/daten";
import { NADEL_NAME, eigeneNadelnText, garnBezeichnung, gramm, nadelBezeichnung, zahl } from "@/lib/rechnen";
import { TECHNIK_NAME } from "@/lib/typen";
import { GarnTauschen, ProjektAblauf, ProjektMenue } from "../teile";

export const metadata: Metadata = { title: "Projekt – Yarnit" };
export const instant = false;


/** Projekt-Detail (Lo-Fi «Projekt – wie ein Pattern»): Aufbau wie das Pattern, dazu Fortschritt, «Du bist hier», dein Garn, Notizen. */
export default async function ProjektSeite({ params, searchParams }: PageProps<"/projekte/[id]">) {
  const { id } = await params;
  const { neu } = await searchParams;
  const { db } = await sitzung();
  const p = await einProjekt(db, id);
  if (!p) notFound();
  const [garne, zubehoer, notizen] = await Promise.all([meineGarne(db), meinZubehoer(db), notizenZu(db, p.id)]);
  const links = await bildLinks(db, [p.imagePath, p.sourceFile, ...p.sourcePhotos, ...notizen.map((n) => n.photoPath), ...garne.map((g) => g.photoPath)]);
  const hast = eigeneNadelnText(p.needles, p.technique, zubehoer);
  const minuten = p.sourceMeta.dauer ? `${Math.floor(p.sourceMeta.dauer / 60)}:${String(p.sourceMeta.dauer % 60).padStart(2, "0")}` : null;

  const mitte = (
    <div className="flex flex-col gap-5 px-5 pt-5">
      {p.comment && (
        <p className="flex items-start gap-3 rounded-lg bg-sand-100 p-4 text-[13px] leading-[18px]"><Icon name="notiz" size={20} className="shrink-0" /> {p.comment}</p>
      )}
      <section aria-labelledby="dein-garn" className="flex flex-col gap-3">
        <h2 id="dein-garn" className="font-display text-[19px] leading-6 font-semibold">Dein Garn</h2>
        {p.yarns.length === 0 ? (
          <p className="text-sm text-sand-800">Kein Garn erfasst. <Link href={`/projekte/${p.id}/bearbeiten`} className="underline">Garn hinzufügen</Link></p>
        ) : (
          <ul className="flex flex-col gap-2">
            {p.yarns.map((g) => {
              const y = garne.find((x) => x.id === g.stashYarnId);
              return (
                <li key={g.id} className="flex min-h-16 items-center gap-3 rounded-lg bg-white px-4 py-3">
                  <Garnkreis farbe={y?.colorHex ?? null} foto={y?.photoPath ? links[y.photoPath] : null} size={36} />
                  {y ? (
                    <Link href={`/material/garn/${y.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{y.name}</span>
                      <span className="block text-xs text-sand-800">{y.colorName ? `${y.colorName}, ` : ""}{g.label}</span>
                    </Link>
                  ) : (
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{g.label}{garnBezeichnung(g) ? ` – ${garnBezeichnung(g)}` : ""}</span>
                      <span className="block text-xs text-sand-800">noch offen</span>
                    </span>
                  )}
                  {g.grams != null && <span className="text-[13px] text-sand-800">{gramm(g.grams)}</span>}
                  {p.status === "laufend" && <GarnTauschen projektId={p.id} garn={g} garne={garne} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {p.needles && (
        <section aria-labelledby="nadeln" className="flex flex-col gap-3">
          <h2 id="nadeln" className="font-display text-[19px] leading-6 font-semibold">Nadeln</h2>
          <div className="flex flex-col gap-3 rounded-lg bg-white p-4">
           <div className="flex items-center gap-3">
            <Icon name={ZUBEHOER_ICON[p.needles.type]} size={20} />
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">
                {NADEL_NAME[p.needles.type]} {p.needles.chosenMm ? `${zahl(p.needles.chosenMm)} mm` : `${zahl(p.needles.min)}${p.needles.max !== p.needles.min ? `–${zahl(p.needles.max)}` : ""} mm`}
              </span>
              {p.needles.chosenMm ? (
                <span className="block text-xs text-sand-800">Pattern: {zahl(p.needles.min)}{p.needles.max !== p.needles.min ? `–${zahl(p.needles.max)}` : ""} mm</span>
              ) : p.needles.max !== p.needles.min ? (
                <span className="block text-xs text-sand-800">Nimm eine Grösse im Bereich</span>
              ) : null}
              {p.needles.cableCm && <span className="block text-xs text-sand-800">Seil {p.needles.cableCm} cm</span>}
            </span>
           </div>
            {hast && <span><Tag dunkel>Hast du: {hast}</Tag></span>}
          </div>
          {(p.needles.weitere ?? []).map((n, i) => {
            const auch = eigeneNadelnText(n, p.technique, zubehoer);
            return (
              <div key={i} className="flex flex-col gap-3 rounded-lg bg-white p-4">
                <div className="flex items-center gap-3">
                  <Icon name={ZUBEHOER_ICON[n.type]} size={20} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{nadelBezeichnung(n)}</span>
                    {n.note && <span className="block text-xs text-sand-800">{n.note}</span>}
                  </span>
                </div>
                <span>{auch ? <Tag dunkel>Hast du: {auch}</Tag> : <Tag umrandet>Nicht im Zubehör</Tag>}</span>
              </div>
            );
          })}
        </section>
      )}

      {p.materials.length > 0 && (
        <section aria-labelledby="material" className="flex flex-col gap-2 rounded-lg bg-white p-4">
          <h2 id="material" className="text-xs text-sand-800">Weiteres Material</h2>
          <ul className="flex flex-col gap-2">
            {p.materials.map((m, i) => (
              <li key={i} className="flex min-h-10 items-center gap-3 text-[15px] font-semibold">
                <span className="flex-1">{m.name}</span>
                {m.count != null && m.count > 1 && <span className="text-[13px] font-normal text-sand-800">{m.count} Stück</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(p.sourceUrl || p.sourceFile || p.sourcePhotos.length > 0 || p.patternId) && (
        <section aria-labelledby="original" className="flex flex-col gap-3">
          <h2 id="original" className="font-display text-[19px] leading-6 font-semibold">Original</h2>
          {p.sourceFile && links[p.sourceFile] && (
            <a href={links[p.sourceFile]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg bg-white p-4 hover:bg-sand-100">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-pink-300" aria-hidden><Icon name="datei" size={20} /></span><span className="flex-1 truncate text-sm font-semibold">{p.sourceName ?? "Pattern.pdf"}</span><Icon name="extern" size={20} />
            </a>
          )}
          {p.sourceUrl && (
            <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg bg-white p-4 hover:bg-sand-100">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-pink-300" aria-hidden><Icon name={p.sourceKind === "video" ? "video" : "link"} size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.sourceKind === "video" ? "YouTube-Video" : (p.sourceName ?? "Webseite")}</span>
                <span className="flex gap-2 pt-1">{minuten && <Tag>{minuten}</Tag>}<Tag>{new URL(p.sourceUrl).hostname.replace(/^www\./, "")}</Tag></span>
              </span>
              <Icon name="extern" size={20} />
            </a>
          )}
          {p.sourcePhotos.length > 0 && (
            <ul className="ohne-scrollbalken -mx-5 flex gap-2 overflow-x-auto px-5">
              {p.sourcePhotos.map((f, i) => links[f] && (
                <li key={f} className="shrink-0">
                  <a href={links[f]} target="_blank" rel="noopener noreferrer" aria-label={`Seite ${i + 1} öffnen`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link */}
                    <img src={links[f]} alt={`Seite ${i + 1}`} className="bg-white h-36 w-28 rounded-md object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {p.patternId && <Link href={`/patterns/${p.patternId}`} className="flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4"><Icon name="patterns" size={20} /> Zum Pattern</Link>}
        </section>
      )}
    </div>
  );

  return (
    <Seite>
      {neu === "1" && <div className="pt-3"><Bestaetigung>Projekt erstellt. Angaben kannst du jederzeit ergänzen.</Bestaetigung></div>}
      <Kopfzeile zurueck="/projekte" rechts={<ProjektMenue projekt={p} garne={garne} />} />
      <div className="flex flex-col gap-3 px-5 pb-3">
        {p.imagePath && links[p.imagePath] ? <Bild src={links[p.imagePath]} alt={`Bild: ${p.name}`} className="aspect-[3/2] w-full rounded-lg" /> : null}
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">{p.name}</h1>
        <div className="flex flex-wrap gap-2">
          {p.technique && <Tag weiss>{TECHNIK_NAME[p.technique]}</Tag>}
          {p.object && <Tag weiss>{p.object}</Tag>}
          <Tag weiss dunkel={p.status === "fertig"}>{p.status === "fertig" ? "Fertig" : "In Arbeit"}</Tag>
        </div>
      </div>
      <div className="pb-6">
        <ProjektAblauf projekt={p} notizen={notizen} fotos={links} mitte={mitte} info={p.info} />
      </div>
    </Seite>
  );
}
