import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bestaetigung, Bild, Farbpunkt, Icon, Kopfzeile, Tag, buttonClass } from "@/app/ui/bausteine";
import { Aufklappen } from "@/app/ui/interaktiv";
import { Seite } from "@/app/ui/seite";
import { bildLinks, einPattern, meineGarne, meineLikes, meineOrdner, meinZubehoer, sitzung } from "@/lib/daten";
import { DICKE_KURZ, eigeneNadelnImBereich, gramm, passendeGarne, verfuegbarkeit, zahl } from "@/lib/rechnen";
import { TECHNIK_NAME, type Pattern, type PatternGarn, type StashYarn } from "@/lib/typen";
import { HerzKnopf, OrdnerWahl, PatternMenue } from "../teile";
import { AnleitungText } from "../karte";

export const metadata: Metadata = { title: "Pattern – Yarnit" };
export const instant = false;

const NADEL_NAME = { haekelnadel: "Häkelnadel", stricknadel: "Stricknadeln", rundstricknadel: "Rundstricknadel", nadelspiel: "Nadelspiel" } as const;

/**
 * Pattern-Detail (Lo-Fi «05 Patterns – 3 Pattern-Detail»): Bild, Name, Technik, Objekt, Kurzbeschreibung, Garn mit
 * passenden Garnen aus dem Material, Nadeln mit «Hast du», weiteres Material, Original, Anleitung.
 */
export default async function PatternSeite({ params, searchParams }: PageProps<"/patterns/[id]">) {
  const { id } = await params;
  const { neu } = await searchParams;
  const { db } = await sitzung();
  const p = await einPattern(db, id);
  if (!p) notFound();
  const [likes, ordner, garne, zubehoer] = await Promise.all([meineLikes(db), meineOrdner(db), meineGarne(db), meinZubehoer(db)]);
  const links = await bildLinks(db, [p.imagePath, p.sourceFile, ...p.sourcePhotos]);
  const v = verfuegbarkeit(p, garne, zubehoer);
  const hast = eigeneNadelnImBereich(p.needles, p.technique, zubehoer);
  const inOrdnern = ordner.filter((o) => o.patternIds.includes(p.id));

  return (
    <Seite>
      {neu === "1" && (
        <div className="pt-3">
          <Bestaetigung>Pattern gespeichert in «Meine Patterns»</Bestaetigung>
        </div>
      )}
      <Kopfzeile
        zurueck={p.katalog ? "/patterns" : "/patterns?tab=meine"}
        rechts={
          <>
            <OrdnerWahl patternId={p.id} titel={p.title} ordner={ordner} />
            {!p.katalog && <PatternMenue id={p.id} titel={p.title} />}
          </>
        }
      />
      <article className="flex flex-col gap-4 px-4 pb-28">
        {p.imagePath ? (
          <Bild src={links[p.imagePath]} alt={`Bild: ${p.title}`} className="aspect-[4/3] w-full rounded-l" />
        ) : p.katalog ? (
          <Bild alt="" className="aspect-[4/3] w-full rounded-l" />
        ) : null}
        <header className="flex flex-col gap-2">
          <div className="flex items-start gap-3">
            {!p.imagePath && !p.katalog && (
              <span className="flex size-14 shrink-0 items-center justify-center rounded-l bg-grau-100"><Icon name="nadel" size={24} /></span>
            )}
            <h1 className="text-2xl leading-8 font-bold">{p.title}</h1>
          </div>
          <div className="flex flex-wrap gap-1">
            {p.technique && <Tag icon="nadel">{TECHNIK_NAME[p.technique]}</Tag>}
            {p.object && <Tag>{p.object}</Tag>}
            <Tag>{p.katalog ? "Beispiel-Pattern" : "Hochgeladen"}</Tag>
            {inOrdnern.map((o) => (
              <Link key={o.id} href={`/patterns/ordner/${o.id}`}>
                <Tag icon="ordner" umrandet>{o.name}</Tag>
              </Link>
            ))}
          </div>
          {v.allesDa ? (
            <p className="flex items-center gap-2 text-xs text-text-sekundaer"><Tag dunkel>Alles da</Tag> Garn und Nadel aus deinem Material</p>
          ) : v.fehlt?.gramm ? (
            <p className="flex items-center gap-2 text-xs text-text-sekundaer"><Tag umrandet>~{zahl(v.fehlt.gramm, 0)} g fehlen</Tag> {v.fehlt.label} reicht noch nicht (geschätzt)</p>
          ) : null}
        </header>

        {p.description && <p className="text-base leading-6">{p.description}</p>}

        {p.yarns.length > 0 && (
          <section aria-labelledby="garn" className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <h2 id="garn" className="text-lg font-semibold">Garn</h2>
              <span className="text-xs text-text-hinweis">laut Pattern</span>
            </div>
            {p.yarns.map((g) => (
              <GarnKarte key={g.id} g={g} garne={garne} />
            ))}
          </section>
        )}

        {p.needles && (
          <section aria-labelledby="nadeln" className="flex flex-col gap-2">
            <h2 id="nadeln" className="text-lg font-semibold">Nadeln</h2>
            <div className="flex items-center gap-3 rounded-l border border-grau-200 p-3">
              <Icon name="nadel" size={20} />
              <span className="flex-1">
                <span className="block text-sm font-semibold">
                  {NADEL_NAME[p.needles.type]} {zahl(p.needles.min)}{p.needles.max !== p.needles.min ? `–${zahl(p.needles.max)}` : ""} mm
                </span>
                {p.needles.max !== p.needles.min && <span className="block text-xs text-text-hinweis">Nimm eine Grösse im Bereich</span>}
              </span>
              {hast.length > 0 ? <Tag dunkel>Hast du: {hast.map((h) => zahl(h)).join(" und ")} mm</Tag> : <Tag umrandet>Nicht im Zubehör</Tag>}
            </div>
          </section>
        )}

        {p.materials.length > 0 && (
          <section aria-labelledby="material" className="flex flex-col">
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

        <Original p={p} links={links} />

        {p.info && (
          <section aria-labelledby="info" className="rounded-l bg-grau-100 p-3">
            <h2 id="info" className="pb-1 text-sm font-semibold">Gut zu wissen</h2>
            <p className="text-sm whitespace-pre-line">{p.info}</p>
          </section>
        )}

        {p.sections.length > 0 && (
          <section aria-labelledby="anleitung" className="flex flex-col gap-2">
            <h2 id="anleitung" className="text-lg font-semibold">Anleitung</h2>
            <Aufklappen mehr="Ganze Anleitung anzeigen" weniger="Weniger anzeigen" hoehe={260}>
              <AnleitungText abschnitte={p.sections} />
            </Aufklappen>
          </section>
        )}
      </article>

      <div className="sticky bottom-[76px] z-10 flex items-center gap-2 border-t border-grau-200 bg-white px-4 py-3">
        <HerzKnopf id={p.id} gemerkt={likes.has(p.id)} />
        <Link href={`/projekte/neu?pattern=${p.id}`} className={buttonClass("primaer", "flex-1")}>
          Als Projekt starten
        </Link>
      </div>
    </Seite>
  );
}

function GarnKarte({ g, garne }: { g: PatternGarn; garne: StashYarn[] }) {
  const treffer = passendeGarne(g, garne);
  const reicht = treffer.filter((t) => t.menge !== "zu-wenig");
  const zuWenig = treffer.filter((t) => t.menge === "zu-wenig");
  const zeile = (t: (typeof treffer)[number]) => (
    <li key={t.yarn.id}>
      <Link href={`/material/garn/${t.yarn.id}`} className="flex min-h-11 items-center gap-2 text-sm">
        <Farbpunkt farbe={t.yarn.colorHex} size={16} />
        <span className="min-w-0 flex-1 truncate">
          {t.yarn.name} <span className="text-text-hinweis">{t.yarn.colorName}</span>
        </span>
        {t.yarn.grams != null && <span className="rounded-s bg-grau-100 px-1.5 py-0.5 text-xs">{gramm(t.yarn.grams * t.yarn.skeins)}</span>}
        {t.menge === "reicht" && <Tag dunkel>Reicht</Tag>}
        {t.menge === "zu-wenig" && <Tag umrandet>fehlen ~{t.fehltGramm ? `${zahl(t.fehltGramm, 0)} g` : `${zahl(t.fehltMeter, 0)} m`}</Tag>}
        <Icon name="weiter" size={16} className="text-grau-500" />
      </Link>
    </li>
  );
  return (
    <div className="rounded-l border border-grau-200 p-3">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="garn" size={16} /> {g.label}{g.role ? ` – ${g.role}` : ""}
      </p>
      <dl className="grid grid-cols-3 gap-2 pt-2 text-xs text-text-hinweis">
        <div><dt>Dicke</dt><dd className="text-sm font-semibold text-ink">{g.weightClass != null ? DICKE_KURZ[g.weightClass] : "–"}</dd></div>
        <div className="border-l border-grau-200 pl-2"><dt>Menge</dt><dd className="text-sm font-semibold text-ink">{g.grams ? `${zahl(g.grams)} g` : "–"}</dd></div>
        <div className="border-l border-grau-200 pl-2"><dt>Lauflänge</dt><dd className="text-sm font-semibold text-ink">{g.meters ? `${zahl(g.meters, 0)} m` : "–"}</dd></div>
      </dl>
      <div className="pt-3">
        <p className="text-xs text-text-hinweis">Aus deiner Material-Library{g.meters ? " (Menge geschätzt)" : ""}</p>
        {g.weightClass == null ? (
          <p className="pt-1 text-sm text-text-sekundaer">Ohne Garndicke im Pattern können wir nichts vorschlagen.</p>
        ) : treffer.length === 0 ? (
          <p className="pt-1 text-sm text-text-sekundaer">Kein Garn in dieser Dicke in deinem Material.</p>
        ) : (
          <>
            {reicht.length === 0 && <p className="pt-1 text-sm">Kein Garn reicht ganz. Passend, aber zu wenig:</p>}
            {!g.meters && <p className="pt-1 text-xs text-text-hinweis">Das Pattern nennt keine Lauflänge – ob es reicht, sagen wir darum nicht.</p>}
            <ul>{(reicht.length ? reicht : zuWenig).slice(0, 3).map(zeile)}</ul>
            {(reicht.length ? reicht : zuWenig).length > 3 && (
              <details>
                <summary className="flex min-h-10 cursor-pointer items-center text-sm">{(reicht.length ? reicht : zuWenig).length - 3} weitere anzeigen</summary>
                <ul>{(reicht.length ? reicht : zuWenig).slice(3).map(zeile)}</ul>
              </details>
            )}
            {reicht.length > 0 && zuWenig.length > 0 && (
              <>
                <p className="pt-2 text-xs text-text-hinweis">Passt, aber zu wenig</p>
                <ul>{zuWenig.slice(0, 2).map(zeile)}</ul>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Original({ p, links }: { p: Pattern; links: Record<string, string> }) {
  if (p.sourceKind === "manuell") return null;
  const minuten = p.sourceMeta.dauer ? `${Math.floor(p.sourceMeta.dauer / 60)}:${String(p.sourceMeta.dauer % 60).padStart(2, "0")}` : null;
  return (
    <section aria-labelledby="original" className="flex flex-col gap-2">
      <h2 id="original" className="text-lg font-semibold">Original</h2>
      {p.sourceFile && links[p.sourceFile] && (
        <a href={links[p.sourceFile]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-l border border-grau-200 p-3">
          <Icon name="datei" size={20} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{p.sourceName ?? "Pattern.pdf"}</span>
            <span className="flex gap-1 pt-0.5">
              <Tag>PDF</Tag>
              {p.sourceMeta.seiten ? <Tag>{p.sourceMeta.seiten} Seiten</Tag> : null}
              {p.sourceMeta.bytes ? <Tag>{zahl(p.sourceMeta.bytes / 1024 / 1024, 1)} MB</Tag> : null}
            </span>
          </span>
          <Icon name="extern" size={18} />
        </a>
      )}
      {p.sourceUrl && (
        <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-l border border-grau-200 p-3">
          <Icon name={p.sourceKind === "video" ? "video" : "link"} size={20} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{p.sourceKind === "video" ? "YouTube-Video" : (p.sourceName ?? "Webseite")}</span>
            <span className="flex gap-1 pt-0.5">
              {minuten && <Tag>{minuten}</Tag>}
              <Tag>{new URL(p.sourceUrl).hostname.replace(/^www\./, "")}</Tag>
            </span>
          </span>
          <Icon name="extern" size={18} />
        </a>
      )}
      {p.sourcePhotos.length > 0 && (
        <ul className="ohne-scrollbalken -mx-4 flex gap-2 overflow-x-auto px-4">
          {p.sourcePhotos.map((f, i) =>
            links[f] ? (
              <li key={f} className="shrink-0">
                <a href={links[f]} target="_blank" rel="noopener noreferrer" aria-label={`Seite ${i + 1} öffnen`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link */}
                  <img src={links[f]} alt={`Seite ${i + 1}`} className="h-36 w-28 rounded-m border border-grau-200 object-cover" />
                </a>
              </li>
            ) : null,
          )}
        </ul>
      )}
    </section>
  );
}
