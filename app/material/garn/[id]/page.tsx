import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Farbpunkt, Icon, IconKnopf, Kopfzeile, Tag } from "@/app/ui/bausteine";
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
  const links = await bildLinks(db, [y.photoPath]);
  const farben = garne.filter((g) => sortenKey(g) === sortenKey(y));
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
      <div className="flex flex-col gap-4 px-4 pb-8">
        <GarnFoto id={y.id} url={y.photoPath ? (links[y.photoPath] ?? null) : null} farbe={y.colorHex} />

        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl leading-8 font-bold">{y.name}</h1>
            {y.brand && <Tag>{y.brand}</Tag>}
          </div>
          <IconKnopf icon="edit" label="Angaben bearbeiten" href={`/material/garn/${y.id}/bearbeiten`} umrandet />
        </div>

        <div>
          <p className="pb-2 text-sm text-text-sekundaer">Farbe wechseln</p>
          <div className="ohne-scrollbalken -mx-4 flex gap-2 overflow-x-auto px-4">
            {farben.map((f) => (
              <Link
                key={f.id}
                href={`/material/garn/${f.id}`}
                aria-current={f.id === y.id ? "page" : undefined}
                className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm ${f.id === y.id ? "bg-gelb-300 font-semibold text-ink" : "bg-white ring-1 ring-sand-100 ring-inset"}`}
              >
                <Farbpunkt farbe={f.colorHex} size={14} />
                {[f.colorCode, f.colorName].filter(Boolean).join(" ") || "Ohne Farbname"}
              </Link>
            ))}
            <Link href={`/scan?weitere=${y.id}`} className="flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-dashed border-grau-400 px-3 text-sm">
              <Icon name="plus" size={14} /> Farbe
            </Link>
          </div>
        </div>

        <section aria-label="Menge" className="rounded-lg bg-grau-100 p-4">
          <p className="text-xs text-text-hinweis">Insgesamt</p>
          <p className="text-2xl font-bold">{zahl(y.skeins, 1)} Knäuel</p>
          <p className="flex gap-1.5 pt-1 text-xs">
            {y.grams != null && <span className="rounded-sm bg-white px-2 py-0.5">{gramm(gramsTotal(y))}</span>}
            {y.meters != null && <span className="rounded-sm bg-white px-2 py-0.5">{zahl(metersTotal(y), 0)} m</span>}
          </p>
          <div className="flex flex-col gap-2 pt-3">
            <KnaeuelZaehler id={y.id} knaeuel={y.skeins} />
          </div>
        </section>

        {verwendetIn.map(({ projekt, garn }) => (
          <Link key={`${projekt.id}-${garn.id}`} href={`/projekte/${projekt.id}`} className="flex items-center gap-3 rounded-lg bg-grau-100 px-4 py-3">
            <Icon name="more" size={18} />
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-text-hinweis">In Projekt verwendet{projekt.status === "fertig" ? " (fertig)" : ""}</span>
              <span className="block truncate font-medium">{projekt.name}</span>
            </span>
            {garn.grams != null && <span className="text-sm">{zahl(garn.grams, 0)} g</span>}
            <Icon name="weiter" size={18} />
          </Link>
        ))}

        <dl className="bg-white divide-y divide-grau-200 rounded-lg px-3">
          <Fakt label="Farbe" wert={farbe || null} />
          <Fakt label="Zusammensetzung" wert={formatFaser(y.fiber)} />
          <Fakt label="Garndicke" wert={formatGarndicke(y.weightClass)} />
          <Fakt label="Gewicht" wert={y.grams != null ? `${zahl(y.grams)} g / Knäuel` : null} />
          <Fakt label="Lauflänge" wert={y.meters != null ? `${zahl(y.meters)} m / Knäuel` : null} />
          <div className="flex flex-col gap-1.5 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm text-text-sekundaer">Nadelstärke</dt>
              <dd className="text-sm font-semibold">{mm(y.needleMm) ?? <span className="font-normal text-text-hinweis">Keine Angabe</span>}</dd>
            </div>
            {hast.length > 0 && (
              <span>
                <Tag dunkel>Du hast: {hast.map((h) => zahl(h)).join(" und ")} mm</Tag>
              </span>
            )}
          </div>
          {y.dyeLot && <Fakt label="Färbepartie" wert={y.dyeLot} />}
          {y.barcode && <Fakt label="Strichcode" wert={<span className="font-mono font-normal text-text-sekundaer">{y.barcode}</span>} />}
        </dl>

        <SammlungenWahl yarnId={y.id} sammlungen={sammlungen} drin={sammlungen.filter((s) => s.yarnIds.includes(y.id)).map((s) => s.id)} />

        <section aria-labelledby="passt-titel" className="flex flex-col gap-2">
          <div>
            <h2 id="passt-titel" className="text-lg font-semibold">Passt zu:</h2>
            <p className="text-xs text-text-hinweis">Aus deinen Patterns und laufenden Projekten, gleiche Garndicke. Mengen sind geschätzt.</p>
          </div>
          {y.weightClass == null ? (
            <p className="text-sm text-text-sekundaer">Ohne Garndicke können wir nichts vorschlagen. Ergänze die Nadelstärke unter «Angaben bearbeiten».</p>
          ) : passt.length === 0 ? (
            <p className="text-sm text-text-sekundaer">Noch nichts Passendes in deinen Patterns oder Projekten.</p>
          ) : (
            passt.map((x) => (
              <Link key={x.key} href={x.href} className="bg-white flex items-center gap-3 rounded-lg p-3">
                <span className="platzhalter-kreuz size-10 shrink-0 rounded-sm" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{x.titel}</span>
                  <Tag umrandet>{x.tag}</Tag>
                </span>
                <span className="text-right text-xs">
                  {x.treffer.menge === "reicht" && <span className="block font-semibold">Reicht ✓</span>}
                  {x.treffer.menge === "zu-wenig" && <span className="block font-semibold">Fehlt: ~{zahl(x.treffer.fehltMeter, 0)} m</span>}
                  {x.treffer.menge === "unbekannt" && <span className="block font-semibold">Gleiche Dicke</span>}
                  <span className="text-text-hinweis">{x.bedarf.meters ? `braucht ${zahl(x.bedarf.meters, 0)} m` : "Menge offen"}</span>
                </span>
              </Link>
            ))
          )}
        </section>
      </div>
    </Seite>
  );
}

function Fakt({ label, wert }: { label: string; wert: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <dt className="text-sm text-text-sekundaer">{label}</dt>
      <dd className="text-right text-sm font-semibold">{wert || <span className="font-normal text-text-hinweis">Keine Angabe</span>}</dd>
    </div>
  );
}
