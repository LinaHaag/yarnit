import type { Metadata } from "next";
import { BegriffErklaert } from "@/app/ui/begriff";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Garnkreis, Icon, IconKnopf, Kopfzeile, Tag } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { formatFaser, formatGarndicke } from "@/app/scan/yarn-card";
import { allePatterns, bildLinks, istUuid, meineGarne, meineLikes, meineProjekte, meineSammlungen, meinZubehoer, sitzung } from "@/lib/daten";
import { eigeneNadelnFuerGarn, gramm, gramsTotal, metersTotal, mm, passendeGarne, sortenKey, zahl } from "@/lib/rechnen";
import { FavoritKnopf, GarnFoto, GarnMenue, KnaeuelZaehler, SammlungenWahl } from "../../teile";

export const metadata: Metadata = { title: "Garnprofil – Yarnit" };
export const instant = false;

/** Garnprofil einer Farbe (Lo-Fi «3 Garnprofil – eine Farbe»): Menge zuerst, Fakten als Liste, Nadel-Empfehlung, Passt zu. */
export default async function GarnSeite({ params }: PageProps<"/material/garn/[id]">) {
  const { id } = await params;
  if (!istUuid(id)) notFound();
  const { db } = await sitzung();
  const [garne, zubehoer, projekte, patterns, likes, sammlungen] = await Promise.all([
    meineGarne(db), meinZubehoer(db), meineProjekte(db), allePatterns(db), meineLikes(db), meineSammlungen(db),
  ]);
  const y = garne.find((g) => g.id === id);
  if (!y) notFound();
  const farben = garne.filter((g) => sortenKey(g) === sortenKey(y));
  const links = await bildLinks(db, farben.map((f) => f.photoPath));
  const hast = eigeneNadelnFuerGarn(y.needleMm, zubehoer);
  const verwendetIn = projekte.flatMap((p) => p.yarns.filter((g) => g.stashYarnId === y.id).map((g) => ({ projekt: p, garn: g })));
  const farbe = [y.colorCode, y.colorName].filter(Boolean).join(" ");

  // Passt zu: Garne aus eigenen und gemerkten Patterns sowie laufenden Projekten mit gleicher Garndicke.
  const passt = [
    ...patterns
      .filter((p) => !p.katalog || likes.has(p.id))
      .flatMap((p) => p.yarns.map((g) => ({ key: `p-${p.id}-${g.id}`, href: `/patterns/${p.id}`, titel: p.title, tag: p.katalog ? "Gemerkt" : "Pattern", bedarf: g }))),
    ...projekte
      .filter((p) => p.status === "laufend")
      .flatMap((p) => p.yarns.filter((g) => !g.stashYarnId || g.stashYarnId === y.id).map((g) => ({ key: `j-${p.id}-${g.id}`, href: `/projekte/${p.id}`, titel: p.name, tag: "Läuft gerade", bedarf: g }))),
  ]
    .map((x) => ({ ...x, treffer: passendeGarne(x.bedarf, [y])[0] }))
    .filter((x) => x.treffer);

  return (
    <Seite>
      <Kopfzeile zurueck="/material" rechts={<><FavoritKnopf id={y.id} favorit={y.favorite} /><GarnMenue id={y.id} sorteName={y.name} /></>} />
      <div className="flex flex-col gap-4 px-5 pb-8">
        <GarnFoto id={y.id} url={y.photoPath ? (links[y.photoPath] ?? null) : null} farbe={y.colorHex} />

        <div className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
            <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">{y.name}</h1>
            {y.brand && <span className="rounded-sm bg-white px-2 py-1 text-xs font-medium text-sand-800">{y.brand}</span>}
          </div>
          <IconKnopf icon="edit" label="Angaben bearbeiten" href={`/material/garn/${y.id}/bearbeiten`} umrandet />
        </div>

        <div>
          <p className="pb-2 text-[13px] font-medium text-sand-800">Farbe wechseln</p>
          <div className="ohne-scrollbalken -mx-5 flex gap-2 overflow-x-auto px-5">
            {farben.map((f) => (
              <Link
                key={f.id}
                href={`/material/garn/${f.id}`}
                aria-current={f.id === y.id ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full py-1 pr-4 pl-1.5 text-[13px] ${f.id === y.id ? "bg-gelb-300" : "bg-white hover:bg-sand-100"}`}
              >
                <Garnkreis farbe={f.colorHex} foto={f.photoPath ? links[f.photoPath] : null} size={28} />
                {f.colorCode && <span className="font-medium">{f.colorCode}</span>}
                <span className="font-semibold">{f.colorName || (f.colorCode ? "" : "Ohne Farbname")}</span>
              </Link>
            ))}
            <Link href={`/scan?weitere=${y.id}`} className="flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-dashed border-sand-600 px-4 text-[13px] font-semibold">
              <Icon name="plus" size={14} /> Farbe
            </Link>
          </div>
        </div>

        <section aria-label="Menge" className="flex flex-col gap-2 rounded-lg bg-white p-4">
          <p className="text-xs leading-4 font-semibold tracking-[0.07em] text-sand-800 uppercase">Insgesamt</p>
          <p className="font-display text-[30px] leading-9 font-bold tracking-tight">{zahl(y.skeins, 1)} Knäuel</p>
          <p className="flex gap-2 text-xs font-medium text-sand-800">
            {y.grams != null && <span className="rounded-sm bg-creme-50 px-2 py-1">{gramm(gramsTotal(y))}</span>}
            {y.meters != null && <span className="rounded-sm bg-creme-50 px-2 py-1">{zahl(metersTotal(y), 0)} m</span>}
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <KnaeuelZaehler id={y.id} knaeuel={y.skeins} />
          </div>
        </section>

        {verwendetIn.map(({ projekt, garn }) => (
          <Link key={`${projekt.id}-${garn.id}`} href={`/projekte/${projekt.id}`} className="flex items-center gap-3 rounded-lg bg-white px-4 py-3 hover:bg-sand-100">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-salbei-300" aria-hidden>
              <Icon name="projekte" size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{projekt.name}</span>
              <span className="block text-xs text-sand-800">
                In Projekt verwendet{projekt.status === "fertig" ? " (fertig)" : ""}
                {garn.grams != null ? `, ${zahl(garn.grams, 0)} g` : ""}
              </span>
            </span>
            <Icon name="weiter" size={20} />
          </Link>
        ))}

        <dl className="rounded-lg bg-white px-4 py-2">
          <Fakt label="Farbe" wert={farbe || null} />
          <Fakt label="Zusammensetzung" wert={formatFaser(y.fiber)} />
          <Fakt label={<BegriffErklaert wort="Garndicke" />} wert={formatGarndicke(y.weightClass)} />
          <Fakt label="Gewicht" wert={y.grams != null ? `${zahl(y.grams)} g / Knäuel` : null} />
          <Fakt label={<BegriffErklaert wort="Lauflänge" />} wert={y.meters != null ? `${zahl(y.meters)} m / Knäuel` : null} />
          <div className="flex flex-col gap-1.5 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[13px] text-sand-800">Nadelstärke</dt>
              <dd className="text-[13px] font-semibold">{mm(y.needleMm) ?? <span className="font-normal text-sand-700">Keine Angabe</span>}</dd>
            </div>
            {hast.length > 0 && (
              <span>
                <Tag dunkel>Du hast: {hast.map((h) => zahl(h)).join(" und ")} mm</Tag>
              </span>
            )}
          </div>
          {y.dyeLot && <Fakt label="Färbepartie" wert={y.dyeLot} />}
          {y.barcode && <Fakt label="Strichcode" wert={<span className="tabular-nums">{y.barcode}</span>} />}
        </dl>

        {y.note && (
          <section aria-labelledby="notiz-titel" className="flex flex-col gap-1 rounded-lg bg-white p-4">
            <h2 id="notiz-titel" className="text-xs text-sand-800">Deine Notiz</h2>
            <p className="text-[15px] whitespace-pre-line">{y.note}</p>
          </section>
        )}

        <SammlungenWahl yarnId={y.id} sammlungen={sammlungen} drin={sammlungen.filter((s) => s.yarnIds.includes(y.id)).map((s) => s.id)} />

        <section aria-labelledby="passt-titel" className="flex flex-col gap-2">
          <div>
            <h2 id="passt-titel" className="font-display text-2xl leading-7 font-semibold">Passt zu</h2>
            <p className="pt-1 text-[13px] text-sand-800">Aus deinen Patterns und laufenden Projekten, gleiche Garndicke. Mengen sind geschätzt.</p>
          </div>
          {y.weightClass == null ? (
            <p className="text-sm text-text-sekundaer">Ohne Garndicke können wir nichts vorschlagen. Ergänze die Nadelstärke unter «Angaben bearbeiten».</p>
          ) : passt.length === 0 ? (
            <p className="text-sm text-text-sekundaer">Noch nichts Passendes in deinen Patterns oder Projekten.</p>
          ) : (
            passt.map((x) => (
              <Link key={x.key} href={x.href} className="flex items-center gap-3 rounded-lg bg-white px-4 py-3 hover:bg-sand-100">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-creme-50" aria-hidden>
                  <Icon name="patterns" size={20} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <span className="block w-full truncate text-sm font-semibold">{x.titel}</span>
                  <span className="text-xs text-sand-800">{x.bedarf.meters ? `braucht ~${zahl(x.bedarf.meters, 0)} m` : "Menge offen"}</span>
                  <span className="rounded-sm bg-creme-50 px-2 py-1 text-xs font-medium text-sand-800">{x.tag}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-creme-50 px-3 py-1 text-xs font-semibold">
                  <span aria-hidden className={`size-2 rounded-full ${x.treffer.menge === "zu-wenig" ? "bg-pink-300" : "bg-salbei-300"}`} />
                  {x.treffer.menge === "reicht" && "Reicht"}
                  {x.treffer.menge === "zu-wenig" && `Fehlen ~${zahl(x.treffer.fehltMeter, 0)} m`}
                  {x.treffer.menge === "unbekannt" && "Gleiche Dicke"}
                </span>
              </Link>
            ))
          )}
        </section>
      </div>
    </Seite>
  );
}

function Fakt({ label, wert }: { label: React.ReactNode; wert: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <dt className="text-[13px] text-sand-800">{label}</dt>
      <dd className="text-right text-[13px] font-semibold">{wert || <span className="font-normal text-sand-700">Keine Angabe</span>}</dd>
    </div>
  );
}
