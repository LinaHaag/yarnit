import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bestaetigung, Bild, Garnkreis, Icon, KnopfPfeil, Kopfzeile, Tag, ZUBEHOER_ICON, buttonClass } from "@/app/ui/bausteine";
import { Aufklappen } from "@/app/ui/interaktiv";
import { BegriffErklaert } from "@/app/ui/begriff";
import { GARNDICKE } from "@/lib/garndicke";
import { Seite } from "@/app/ui/seite";
import { bildLinks, einPattern, istExternesBild, meineGarne, meineLikes, meineOrdner, meinZubehoer, sitzung } from "@/lib/daten";
import { DICKE_KURZ, eigeneNadelnText, gramm, passendeGarne, verfuegbarkeit, zahl } from "@/lib/rechnen";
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
  const links = await bildLinks(db, [p.imagePath, p.sourceFile, ...p.sourcePhotos, ...garne.map((g) => g.photoPath)]);
  const v = verfuegbarkeit(p, garne, zubehoer);
  const hast = eigeneNadelnText(p.needles, p.technique, zubehoer);
  const inOrdnern = ordner.filter((o) => o.patternIds.includes(p.id));

  return (
    <Seite>
      {neu === "1" && (
        <div className="pt-3">
          <Bestaetigung>Pattern gespeichert in «Meine Patterns»</Bestaetigung>
        </div>
      )}
      <Kopfzeile
        zurueck={p.katalog ? "/patterns?tab=entdecken" : "/patterns"}
        rechts={
          <>
            <OrdnerWahl patternId={p.id} titel={p.title} ordner={ordner} />
            {!p.katalog && <PatternMenue id={p.id} titel={p.title} />}
          </>
        }
      />
      <article className="flex flex-col gap-5 px-5 pb-8">
        {p.imagePath && links[p.imagePath] ? (
          <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-sand-100">
            {/* Unscharfer Hintergrund aus demselben Bild, davor das ganze Bild in der Mitte. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link */}
            <img src={links[p.imagePath]} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link */}
            <img src={links[p.imagePath]} alt={`Bild: ${p.title}`} className="relative h-full w-full object-contain" />
            {/* Verlinktes Bild: zeigen, woher es kommt (Seite des Originals). */}
            {istExternesBild(p.imagePath) && (
              <span className="absolute right-2 bottom-2 rounded-full bg-white/85 px-2 py-0.5 text-xs text-sand-800">
                Bild: {p.sourceUrl ? new URL(p.sourceUrl).hostname.replace(/^www\./, "") : "extern"}
              </span>
            )}
          </div>
        ) : p.katalog ? (
          <Bild alt="" icon="patterns" className="aspect-[3/2] w-full rounded-lg" />
        ) : null}
        <header className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            {!p.imagePath && !p.katalog && (
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-blau-300"><Icon name="patterns" size={24} /></span>
            )}
            <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">{p.title}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {p.technique && <Tag weiss>{TECHNIK_NAME[p.technique]}</Tag>}
            {p.object && <Tag weiss>{p.object}</Tag>}
            <Tag weiss>{p.katalog ? (p.sections.length > 0 ? "Beispiel-Pattern" : "Steckbrief") : "Hochgeladen"}</Tag>
            {inOrdnern.map((o) => (
              <Link key={o.id} href={`/patterns/ordner/${o.id}`}>
                <Tag icon="ordner" weiss>{o.name}</Tag>
              </Link>
            ))}
          </div>
          {v.allesDa ? (
            <p className="flex items-center gap-2 text-xs text-sand-800"><Tag dunkel weiss>Alles da</Tag> Garn und Nadel aus deinem Material</p>
          ) : v.fehlt?.art === "dicke-fehlt" ? (
            <p className="flex items-center gap-2 text-xs text-sand-800"><Tag umrandet weiss>Garndicke fehlt</Tag> Ergänze sie, dann sucht die App passendes Garn</p>
          ) : v.fehlt?.art === "kein-garn" ? (
            <p className="flex items-center gap-2 text-xs text-sand-800"><Tag umrandet weiss>Fehlt</Tag> Du hast kein passendes Garn registriert</p>
          ) : v.fehlt?.gramm ? (
            <p className="flex items-center gap-2 text-xs text-sand-800"><Tag umrandet weiss>~{zahl(v.fehlt.gramm, 0)} g fehlen</Tag> {v.fehlt.label} reicht noch nicht (geschätzt){v.nadelFehlt ? ", Nadel fehlt" : ""}</p>
          ) : v.nadelFehlt ? (
            // Garn reicht, nur die Nadel fehlt: trotzdem ein Status (Usability-Test P3-11).
            <p className="flex items-center gap-2 text-xs text-sand-800"><Tag umrandet weiss>Teilweise da</Tag> Garn reicht, die Nadel fehlt</p>
          ) : null}
        </header>

        {p.description && <p className="text-[15px] leading-[22px]">{p.description}</p>}

        {p.yarns.length > 0 && (
          <section aria-labelledby="garn" className="flex flex-col gap-3">
            <div>
              <h2 id="garn" className="font-display text-[19px] leading-6 font-semibold">Garn</h2>
              <p className="pt-1 text-[13px] text-sand-800">Laut Pattern, «Reicht» ist geschätzt</p>
            </div>
            {p.yarns.map((g) => (
              <GarnKarte key={g.id} g={g} garne={garne} fotos={links} />
            ))}
          </section>
        )}

        {p.needles && (
          <section aria-labelledby="nadeln" className="flex flex-col gap-3">
            <h2 id="nadeln" className="font-display text-[19px] leading-6 font-semibold">Nadeln</h2>
            <div className="flex flex-col gap-3 rounded-lg bg-white p-4">
             <div className="flex items-center gap-3">
              <Icon name={ZUBEHOER_ICON[p.needles.type]} size={20} />
              <span className="flex-1">
                <span className="block text-[15px] font-semibold">
                  {NADEL_NAME[p.needles.type]} {zahl(p.needles.min)}{p.needles.max !== p.needles.min ? `–${zahl(p.needles.max)}` : ""} mm
                </span>
                {p.needles.max !== p.needles.min && <span className="block text-xs text-sand-800">Nimm eine Grösse im Bereich</span>}
              </span>
             </div>
             <span>
              {hast ? <Tag dunkel>Hast du: {hast}</Tag> : <Tag umrandet>Nicht im Zubehör</Tag>}
             </span>
            </div>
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

        <Original p={p} links={links} />

        {p.info && (
          <section aria-labelledby="info" className="flex gap-3 rounded-lg bg-sand-100 p-4">
            <Icon name="info" size={20} />
            <div>
              <h2 id="info" className="pb-1 text-[13px] font-semibold">Abkürzungen und Hinweise</h2>
              <p className="text-[13px] leading-[18px] whitespace-pre-line text-sand-800">{p.info}</p>
            </div>
          </section>
        )}

        {p.katalog && p.sections.length === 0 && p.sourceUrl && (
          <section aria-labelledby="anleitung" className="flex flex-col gap-2">
            <h2 id="anleitung" className="font-display text-[19px] leading-6 font-semibold">Anleitung</h2>
            <p className="text-sm leading-5 text-sand-800">
              Die Anleitung gibt es beim Original. Öffne sie oben unter «Original» und lade sie dir dort herunter. Danach
              kannst du sie in «Meine Patterns» erfassen.
            </p>
          </section>
        )}

        {p.sections.length > 0 && (
          <section aria-labelledby="anleitung" className="flex flex-col gap-2">
            <h2 id="anleitung" className="font-display text-[19px] leading-6 font-semibold">Anleitung</h2>
            <Aufklappen mehr="Ganze Anleitung anzeigen" weniger="Weniger anzeigen" hoehe={260}>
              <AnleitungText abschnitte={p.sections} />
            </Aufklappen>
          </section>
        )}
      </article>

      <div className="sticky bottom-0 z-10 -mb-[100px] flex items-center gap-3 bg-creme-50 px-5 pt-3 pb-[112px] niedrig:static niedrig:mb-0 niedrig:pb-3 schmal:flex-wrap">
        <HerzKnopf id={p.id} titel={p.title} gemerkt={likes.has(p.id)} />
        <Link href={`/projekte/neu?pattern=${p.id}`} className={buttonClass("primaer", "min-w-0 flex-1 pr-2 schmal:basis-full")}>
          <span className="min-w-0 flex-1 text-center">Als Projekt starten</span>
          <KnopfPfeil />
        </Link>
      </div>
    </Seite>
  );
}

function GarnKarte({ g, garne, fotos }: { g: PatternGarn; garne: StashYarn[]; fotos: Record<string, string> }) {
  const treffer = passendeGarne(g, garne);
  const reicht = treffer.filter((t) => t.menge !== "zu-wenig");
  const zuWenig = treffer.filter((t) => t.menge === "zu-wenig");
  const zeile = (t: (typeof treffer)[number]) => (
    <li key={t.yarn.id}>
      <Link href={`/material/garn/${t.yarn.id}`} className="flex min-h-14 items-center gap-3 rounded-md bg-creme-50 px-3 py-2 hover:bg-sand-100">
        <Garnkreis farbe={t.yarn.colorHex} foto={t.yarn.photoPath ? fotos[t.yarn.photoPath] : null} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{t.yarn.name}</span>
          <span className="block truncate text-xs text-sand-800">
            {[t.yarn.colorName, t.yarn.grams != null ? gramm(t.yarn.grams * t.yarn.skeins) : null].filter(Boolean).join(", ")}
          </span>
        </span>
        {t.gleich && <Tag>{t.gleich === "farbe" ? "Gleiche Farbe" : "Gleiches Garn"}</Tag>}
        {t.menge === "reicht" && <Tag dunkel weiss>Reicht</Tag>}
        {t.menge === "zu-wenig" && (
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold">
            <span aria-hidden className="size-2 rounded-full bg-pink-300" />
            Fehlen ~{t.fehltGramm ? `${zahl(t.fehltGramm, 0)} g` : `${zahl(t.fehltMeter, 0)} m`}
          </span>
        )}
        <Icon name="weiter" size={20} />
      </Link>
    </li>
  );
  const liste = reicht.length ? reicht : zuWenig;
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-white p-4">
      <p className="flex items-center gap-3 text-[15px] font-semibold">
        <Icon name="garn" size={20} /> {g.label}{g.role ? ` – ${g.role}` : ""}
      </p>
      {/* Farbe nur zeigen, wenn das Pattern eine nennt (sonst ist sie Geschmackssache). */}
      {g.color && <p className="-mt-1 text-[13px] text-sand-800">Farbe: <span className="font-semibold text-ink">{g.color}</span></p>}
      <dl className="grid grid-cols-2 gap-3 text-xs text-sand-800">
        <div className="col-span-2"><dt><BegriffErklaert wort="Garndicke" text={`Dicke${g.weightEstimated ? " (geschätzt)" : ""}`} /></dt><dd className="pt-0.5 text-[15px] font-semibold text-ink">{g.weightClass != null ? <>{DICKE_KURZ[g.weightClass]} <span className="text-xs font-normal text-sand-800">· {GARNDICKE[g.weightClass].split(" · ")[0].toLowerCase()}</span></> : "–"}</dd></div>
        <div><dt>Menge</dt><dd className="pt-0.5 text-[15px] font-semibold text-ink">{g.grams ? `${zahl(g.grams)} g` : "–"}</dd></div>
        <div><dt><BegriffErklaert wort="Lauflänge" /></dt><dd className="pt-0.5 text-[15px] font-semibold text-ink">{g.meters ? `${zahl(g.meters, 0)} m` : "–"}</dd></div>
      </dl>
      {g.skeins ? (
        <p className="text-xs text-sand-800">
          {zahl(g.skeins)} Knäuel{g.skeinGrams || g.skeinMeters ? ` à ${[g.skeinGrams ? `${zahl(g.skeinGrams)} g` : null, g.skeinMeters ? `${zahl(g.skeinMeters, 0)} m` : null].filter(Boolean).join(" = ")}` : ""}
        </p>
      ) : null}
      <div className="flex flex-col gap-2">
        <p className="text-xs text-sand-800">Aus deinem Material{g.meters ? " (Menge geschätzt)" : ""}</p>
        {g.weightClass == null ? (
          <p className="text-[13px] text-sand-800">Ohne Garndicke im Pattern können wir nichts vorschlagen.</p>
        ) : treffer.length === 0 ? (
          <p className="text-[13px] text-sand-800">Fehlt: Du hast kein passendes Garn in dieser Dicke registriert.</p>
        ) : (
          <>
            {reicht.length === 0 && <p className="text-[13px]">Kein Garn reicht ganz. Passend, aber zu wenig:</p>}
            {!g.meters && <p className="text-xs text-sand-800">Das Pattern nennt keine Lauflänge, ob es reicht, sagen wir darum nicht.</p>}
            <ul className="flex flex-col gap-2">{liste.slice(0, 3).map(zeile)}</ul>
            {liste.length > 3 && (
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-medium group-open:hidden">{liste.length - 3} weitere anzeigen</summary>
                <ul className="flex flex-col gap-2">{liste.slice(3).map(zeile)}</ul>
              </details>
            )}
            {reicht.length > 0 && zuWenig.length > 0 && (
              <>
                <p className="pt-1 text-xs text-sand-800">Passt, aber zu wenig</p>
                <ul className="flex flex-col gap-2">{zuWenig.slice(0, 2).map(zeile)}</ul>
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
    <section aria-labelledby="original" className="flex flex-col gap-3">
      <h2 id="original" className="font-display text-[19px] leading-6 font-semibold">Original</h2>
      {p.sourceFile && links[p.sourceFile] && (
        <a href={links[p.sourceFile]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg bg-white p-4 hover:bg-sand-100">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-pink-300" aria-hidden><Icon name="datei" size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{p.sourceName ?? "Pattern.pdf"}</span>
            <span className="flex gap-2 pt-1">
              <Tag>PDF</Tag>
              {p.sourceMeta.seiten ? <Tag>{p.sourceMeta.seiten} Seiten</Tag> : null}
              {p.sourceMeta.bytes ? <Tag>{zahl(p.sourceMeta.bytes / 1024 / 1024, 1)} MB</Tag> : null}
            </span>
          </span>
          <Icon name="extern" size={20} />
        </a>
      )}
      {p.sourceUrl && (
        <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg bg-white p-4 hover:bg-sand-100">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-pink-300" aria-hidden><Icon name={p.sourceKind === "video" ? "video" : "link"} size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{p.sourceKind === "video" ? "YouTube-Video" : (p.sourceName ?? "Webseite")}</span>
            <span className="flex gap-2 pt-1">
              {minuten && <Tag>{minuten}</Tag>}
              <Tag>{new URL(p.sourceUrl).hostname.replace(/^www\./, "")}</Tag>
            </span>
          </span>
          <Icon name="extern" size={20} />
        </a>
      )}
      {p.sourcePhotos.length > 0 && (
        <ul className="ohne-scrollbalken -mx-5 flex gap-2 overflow-x-auto px-5">
          {p.sourcePhotos.map((f, i) =>
            links[f] ? (
              <li key={f} className="shrink-0">
                <a href={links[f]} target="_blank" rel="noopener noreferrer" aria-label={`Seite ${i + 1} öffnen`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link */}
                  <img src={links[f]} alt={`Seite ${i + 1}`} className="bg-white h-36 w-28 rounded-md object-cover" />
                </a>
              </li>
            ) : null,
          )}
        </ul>
      )}
    </section>
  );
}
