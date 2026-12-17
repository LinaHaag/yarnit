"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { entwurfLesen, entwurfLoeschen, entwurfProjektNeu, entwurfSchreiben } from "@/lib/entwurf";
import { Bild, Button, Farbpunkt, Feld, Icon, IconKnopf, Tag, eingabeClass } from "@/app/ui/bausteine";
import { ChipWahl, Sheet } from "@/app/ui/interaktiv";
import { FehlerText } from "@/app/material/teile";
import { projektAnlegen } from "@/app/aktionen/projekte";
import { DICKE_KURZ, eigeneNadelnImBereich, passendeGarne, zahl } from "@/lib/rechnen";
import { TECHNIK_NAME, type Pattern, type PatternGarn, type StashYarn, type Technik, type Werkzeug } from "@/lib/typen";
import { GarnWahlListe } from "../teile";

type Wahl = PatternGarn & { stashYarnId: string | null };
const BUCHSTABEN = "ABCDEFGHIJKL";

/**
 * Projekt eröffnen (Lo-Fi «05 Patterns – 4 Projekt eröffnen», Variante B): 1 Name, 2 Material, 3 Kommentar.
 * Alles optional, «Projekt jetzt erstellen» geht jederzeit. Ohne Pattern: «Von Null an», nur der Name ist Pflicht.
 */
type Props = {
  patterns: Pattern[];
  start: Pattern | null;
  garne: StashYarn[];
  zubehoer: Werkzeug[];
  bilder: Record<string, string>;
};
type ProjektEntwurf = { patternId: string | null; schritt: 0 | 1 | 2 | 3; name: string; technik: Technik | null; wahl: Wahl[]; nadel: number | null; eigeneNadel: string; kommentar: string };
const nichts = () => () => {};

export default function ProjektEroeffnen(props: Props) {
  // Erst im Browser zeigen: nur dort liegt ein Entwurf von vorhin (Neuladen löscht so nichts mehr, Usability-Test P4-02).
  const imBrowser = useSyncExternalStore(nichts, () => true, () => false);
  return imBrowser ? <Eroeffnen {...props} /> : <main className="min-h-dvh" />;
}

function Eroeffnen({ patterns, start, garne, zubehoer, bilder }: Props) {
  const router = useRouter();
  const schluessel = entwurfProjektNeu(start?.id ?? null);
  const [alt] = useState(() => entwurfLesen<ProjektEntwurf>(schluessel));
  const [pattern, setPattern] = useState<Pattern | null>(() => (alt && alt.patternId !== (start?.id ?? null) ? (patterns.find((p) => p.id === alt.patternId) ?? start) : start));
  const [schritt, setSchritt] = useState<0 | 1 | 2 | 3>(alt?.schritt ?? (start ? 1 : 0));
  const [name, setName] = useState(alt?.name ?? "");
  const [technik, setTechnik] = useState<Technik | null>(alt?.technik ?? null);
  const [wahl, setWahl] = useState<Wahl[]>(() => alt?.wahl ?? vorschlag(start, garne));
  const [nadel, setNadel] = useState<number | null>(() => (alt ? alt.nadel : start ? (eigeneNadelnImBereich(start.needles, start.technique, zubehoer)[0] ?? null) : null));
  const [eigeneNadel, setEigeneNadel] = useState(alt?.eigeneNadel ?? "");
  const [kommentar, setKommentar] = useState(alt?.kommentar ?? "");
  const [wiederDa, setWiederDa] = useState(!!alt);
  const [sheet, setSheet] = useState<number | "neu" | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  // Neuladen mitten im Eröffnen löscht die Eingaben: der Browser fragt vorher nach (Usability-Test P4-02).
  const angefangen = schritt >= 2 || !!name.trim() || !!kommentar.trim();
  useEffect(() => {
    if (!angefangen || laeuft) return;
    const warnen = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warnen);
    return () => window.removeEventListener("beforeunload", warnen);
  }, [angefangen, laeuft]);
  useEffect(() => {
    if (laeuft) return;
    if (angefangen) entwurfSchreiben(schluessel, { patternId: pattern?.id ?? null, schritt, name, technik, wahl, nadel, eigeneNadel, kommentar } satisfies ProjektEntwurf);
  }, [schluessel, angefangen, laeuft, pattern, schritt, name, technik, wahl, nadel, eigeneNadel, kommentar]);
  const abbrechen = () => {
    entwurfLoeschen(schluessel);
    router.back();
  };

  const waehlePattern = (p: Pattern | null) => {
    setPattern(p);
    setWahl(vorschlag(p, garne));
    setNadel(p ? (eigeneNadelnImBereich(p.needles, p.technique, zubehoer)[0] ?? null) : null);
    setSchritt(1);
  };

  async function erstellen() {
    if (!pattern && !name.trim()) {
      setSchritt(1);
      return setFehler("Bitte gib dem Projekt einen Namen.");
    }
    const mm = eigeneNadel.trim() ? Number(eigeneNadel.replace(",", ".")) : nadel;
    setLaeuft(true);
    setFehler(null);
    const r = await projektAnlegen({
      patternId: pattern?.id ?? null,
      name: name.trim(),
      yarns: wahl,
      needles: null,
      chosenMm: mm && mm > 0 && mm <= 30 ? mm : null,
      comment: kommentar.trim() || null,
      technique: pattern ? null : technik,
    });
    if (!r.ok) {
      setLaeuft(false);
      return setFehler(r.fehler);
    }
    entwurfLoeschen(schluessel);
    router.replace(`/projekte/${r.daten!.id}?neu=1`);
  }

  const kopf = (zurueck: () => void, ueberspringen = true) => (
    <div className="flex items-center gap-2 px-5 py-2">
      <IconKnopf icon={schritt <= 1 ? "x" : "back"} label={schritt <= 1 ? "Abbrechen" : "Zurück"} onClick={zurueck} />
      <span className="flex flex-1 justify-center gap-1.5" aria-hidden>
        {schritt > 0 && [1, 2, 3].map((i) => <span key={i} className={`h-2 rounded-full ${i === schritt ? "w-6 bg-ink" : "w-2 bg-sand-600"}`} />)}
      </span>
      {ueberspringen && schritt > 0 ? (
        <Button stil="text" className="min-h-11 px-0 text-sm" onClick={erstellen} laedt={laeuft}>Überspringen</Button>
      ) : (
        <span className="size-11" />
      )}
    </div>
  );

  const fuss = (
    <div className="sticky bottom-0 mt-auto flex flex-col gap-1 bg-creme-50 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] niedrig:static">
      {wiederDa && (
        <p role="status" className="flex items-center gap-2 rounded-md bg-salbei-100 px-3 py-2 text-[13px]">
          <span className="flex-1">Deine Eingaben von vorhin sind wieder da.</span>
          <Button stil="text" className="min-h-11 px-2 text-[13px]" onClick={() => { entwurfLoeschen(schluessel); setWiederDa(false); setName(""); setKommentar(""); setEigeneNadel(""); setTechnik(null); waehlePattern(start); if (!start) setSchritt(0); }}>
            Neu beginnen
          </Button>
        </p>
      )}
      <FehlerText fehler={fehler} />
      {schritt < 3 ? (
        <>
          <Button className="w-full" onClick={() => { setFehler(null); if (!pattern && schritt === 1 && !name.trim()) return setFehler("Bitte gib dem Projekt einen Namen."); setSchritt((schritt + 1) as 2 | 3); }}>
            Weiter
          </Button>
          <Button stil="text" className="w-full" onClick={erstellen} laedt={laeuft}>Projekt jetzt erstellen</Button>
        </>
      ) : (
        <Button className="w-full" onClick={erstellen} laedt={laeuft}>Projekt erstellen</Button>
      )}
    </div>
  );

  const patternKarte = pattern && (
    <div className="flex items-center gap-3 rounded-lg bg-white p-2">
      <Bild src={pattern.imagePath ? bilder[pattern.imagePath] : null} alt="" icon={pattern.imagePath ? undefined : "patterns"} className="size-14 shrink-0 rounded-md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{pattern.title}</span>
        <span className="flex flex-wrap gap-1.5 pt-1">
          {pattern.technique && <Tag>{TECHNIK_NAME[pattern.technique]}</Tag>}
          {pattern.object && <Tag>{pattern.object}</Tag>}
          <Tag>aus Pattern</Tag>
        </span>
      </span>
    </div>
  );

  if (schritt === 0)
    return (
      <main className="flex min-h-dvh flex-col">
        <div className="flex items-center gap-2 px-5 py-2">
          <IconKnopf icon="back" label="Abbrechen" onClick={abbrechen} />
          <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">Neues Projekt</h1>
        </div>
        <div className="flex flex-col gap-3 px-5 pt-3 pb-8">
          <button type="button" onClick={() => waehlePattern(null)} className="flex min-h-20 cursor-pointer items-center gap-3 rounded-lg bg-white p-4 text-left hover:bg-sand-100">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gelb-300" aria-hidden><Icon name="plus" size={20} /></span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">Von Null an</span>
              <span className="block text-xs leading-[18px] text-sand-800">Name eingeben, Garn und Nadel wählen, Anleitung selbst schreiben</span>
            </span>
            <Icon name="weiter" size={20} />
          </button>
          <h2 className="font-display pt-3 text-[19px] leading-6 font-semibold">Aus deinen Patterns</h2>
          {patterns.length === 0 ? (
            <p className="text-sm text-sand-800">
              Noch keine eigenen oder gemerkten Patterns. <Link href="/patterns?tab=entdecken" className="underline">Patterns entdecken</Link> oder <Link href="/patterns/neu" className="underline">Pattern erfassen</Link>.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {patterns.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => waehlePattern(p)} className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-lg bg-white p-2 pr-4 text-left hover:bg-sand-100">
                    <Bild src={p.imagePath ? bilder[p.imagePath] : null} alt="" icon={p.imagePath ? undefined : "patterns"} className="size-14 shrink-0 rounded-md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.title}</span>
                      <span className="flex flex-wrap gap-1.5 pt-1">{p.technique && <Tag>{TECHNIK_NAME[p.technique]}</Tag>}{p.katalog && <Tag>Gemerkt</Tag>}</span>
                    </span>
                    <Icon name="weiter" size={20} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    );

  if (schritt === 1)
    return (
      <main className="flex min-h-dvh flex-col">
        {kopf(() => (start ? abbrechen() : setSchritt(0)), !!pattern)}
        <div className="flex flex-col gap-4 px-5 pt-3">
          <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">Wie soll dein Projekt heissen?</h1>
          <p className="-mt-1 flex gap-2"><Tag weiss>Schritt 1 von 3</Tag><Tag weiss>{pattern ? "alles optional" : "nur der Name ist Pflicht"}</Tag></p>
          {patternKarte}
          <Feld label="Projektname" hinweis={pattern ? "Leer lassen = Name vom Pattern" : undefined}>
            <input className={eingabeClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder={pattern?.title ?? "z. B. Mütze für Jan"} />
          </Feld>
          {!pattern && (
            <div>
              <p className="pb-2 text-sm font-semibold">Technik (optional)</p>
              <ChipWahl label="Technik" leer optionen={[{ wert: "haekeln", label: "Häkeln" }, { wert: "stricken", label: "Stricken" }] as const} wert={technik} onChange={setTechnik} />
            </div>
          )}
        </div>
        {fuss}
      </main>
    );

  if (schritt === 2) {
    const tech = pattern?.technique ?? technik;
    const eigene = pattern?.needles
      ? eigeneNadelnImBereich(pattern.needles, tech, zubehoer)
      : [...new Set(zubehoer.filter((w) => w.sizeMm && w.count > 0 && (tech === "haekeln" ? w.category === "haekelnadel" : tech === "stricken" ? w.category !== "haekelnadel" && w.category !== "sonstiges" : w.category !== "sonstiges")).map((w) => w.sizeMm!))].sort((a, b) => a - b);
    const nadelName = (pattern?.needles?.type ?? (tech === "stricken" ? "stricknadel" : "haekelnadel")) === "haekelnadel" ? "Häkelnadel" : "Stricknadel";
    return (
      <main className="flex min-h-dvh flex-col">
        {kopf(() => setSchritt(1))}
        <div className="flex flex-col gap-4 px-5 pt-3 pb-4">
          <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">Mit welchem Material?</h1>
          <p className="text-sm text-sand-800">{pattern ? "Vorschläge aus deinem Material. Du kannst alles später noch ändern." : "Wähle Garn aus deinem Material oder lass es leer."}</p>
          {wahl.map((g, i) => {
            const top = passendeGarne(g, garne).filter((t) => t.menge !== "zu-wenig").slice(0, 3);
            const gewaehlt = garne.find((y) => y.id === g.stashYarnId);
            return (
              <section key={g.id} aria-label={g.label} className="flex flex-col gap-3 rounded-lg bg-white p-4">
                <p className="flex flex-wrap items-center gap-1.5 text-sm">
                  <Tag dunkel>{g.label}</Tag>
                  {g.role && <Tag>{g.role}</Tag>}
                  {g.color && <Tag>{g.color}</Tag>}
                  {g.weightClass != null && <span className="text-xs text-sand-800">{DICKE_KURZ[g.weightClass]}{g.grams ? `, ${zahl(g.grams)} g` : ""}</span>}
                  {!pattern && <button type="button" aria-label={`${g.label} entfernen`} onClick={() => setWahl(wahl.filter((_, j) => j !== i))} className="ml-auto flex size-9 cursor-pointer items-center justify-center"><Icon name="x" size={14} /></button>}
                </p>
                <div className="flex flex-wrap gap-2 empty:hidden">
                  {(gewaehlt && !top.some((t) => t.yarn.id === gewaehlt.id) ? [gewaehlt, ...top.map((t) => t.yarn)] : top.map((t) => t.yarn)).map((y) => (
                    <button key={y.id} type="button" aria-pressed={g.stashYarnId === y.id} onClick={() => setWahl(wahl.map((x, j) => (j === i ? { ...x, stashYarnId: x.stashYarnId === y.id ? null : y.id } : x)))} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full py-1 pr-4 pl-1.5 text-[13px] ${g.stashYarnId === y.id ? "bg-gelb-300 font-semibold text-ink" : "bg-creme-50 hover:bg-sand-100"}`}>
                      <Farbpunkt farbe={y.colorHex} size={28} /> {y.colorName || y.name}
                    </button>
                  ))}
                </div>
                {gewaehlt && <p className="text-xs text-sand-800">Gewählt: {gewaehlt.brand} {gewaehlt.name}{gewaehlt.colorName ? ` – ${gewaehlt.colorName}` : ""}</p>}
                <button type="button" onClick={() => setSheet(i)} className="flex min-h-10 w-fit cursor-pointer items-center gap-1 text-sm font-medium underline underline-offset-4">Alle Garne anzeigen <Icon name="weiter" size={16} /></button>
              </section>
            );
          })}
          {!pattern && (
            <Button stil="sekundaer" onClick={() => setSheet("neu")} disabled={!garne.length}>
              <Icon name="plus" size={16} /> Garn aus deinem Material
            </Button>
          )}
          <section aria-label="Nadel" className="flex flex-col gap-3 rounded-lg bg-white p-4">
            <p className="flex flex-wrap items-center gap-1.5 text-sm">
              <Tag dunkel>{nadelName}</Tag>
              {pattern?.needles && <span className="text-xs text-sand-800">Pattern {zahl(pattern.needles.min)}{pattern.needles.max !== pattern.needles.min ? `–${zahl(pattern.needles.max)}` : ""} mm</span>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {eigene.map((mm) => (
                <button key={mm} type="button" aria-pressed={nadel === mm && !eigeneNadel} onClick={() => { setNadel(nadel === mm ? null : mm); setEigeneNadel(""); }} className={`min-h-11 cursor-pointer rounded-full px-4 text-[13px] ${nadel === mm && !eigeneNadel ? "bg-gelb-300 font-semibold text-ink" : "bg-creme-50 hover:bg-sand-100"}`}>
                  {zahl(mm)} mm
                </button>
              ))}
              <label className="flex min-h-11 items-center gap-1 rounded-full border border-dashed border-sand-600 px-4 text-[13px]">
                <span className="sr-only">Eigene Nadelgrösse in mm</span>
                <input className="w-14 bg-transparent outline-none" inputMode="decimal" value={eigeneNadel} onChange={(e) => setEigeneNadel(e.target.value)} placeholder="Eigene" />
                mm
              </label>
            </div>
            <p className="text-xs text-sand-800">{eigene.length ? "Grössen aus deinem Zubehör. Auswahl ist optional." : "Keine passende Nadel im Zubehör. Trag die Grösse ein, wenn du willst."}</p>
          </section>
        </div>
        {fuss}
        {sheet !== null && (
          <Sheet
            offen
            onClose={() => setSheet(null)}
            titel={sheet === "neu" ? "Garn wählen" : `${wahl[sheet].label}${wahl[sheet].role ? ` – ${wahl[sheet].role}` : ""}`}
          >
            <GarnWahlListe
              bedarf={sheet === "neu" ? { weightClass: null, meters: null } : wahl[sheet]}
              garne={garne}
              gewaehlt={sheet === "neu" ? null : wahl[sheet].stashYarnId}
              onWahl={(id) => {
                if (sheet === "neu") {
                  const y = garne.find((x) => x.id === id);
                  if (y) setWahl([...wahl, { id: Math.random().toString(36).slice(2, 10), label: `Garn ${BUCHSTABEN[wahl.length] ?? wahl.length + 1}`, role: null, weightClass: y.weightClass, grams: null, meters: null, stashYarnId: y.id }]);
                } else setWahl(wahl.map((x, j) => (j === sheet ? { ...x, stashYarnId: id } : x)));
                setSheet(null);
              }}
            />
          </Sheet>
        )}
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col">
      {kopf(() => setSchritt(2))}
      <div className="flex flex-col gap-4 px-5 pt-3">
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">Noch etwas notieren?</h1>
        <p className="-mt-1 flex gap-2"><Tag weiss>Schritt 3 von 3</Tag><Tag weiss>optional</Tag></p>
        {patternKarte}
        <Feld label="Kommentar">
          <textarea className={`${eingabeClass()} min-h-28 py-2`} value={kommentar} onChange={(e) => setKommentar(e.target.value)} placeholder="z. B. «Für Jan, Krempe doppelt»" />
        </Feld>
        {!pattern && <p className="text-sm text-sand-800">Die Anleitung schreibst du nach dem Erstellen über «Projekt und Anleitung bearbeiten». Ohne Anleitung gibt es keinen Fortschritt, das ist okay.</p>}
      </div>
      {fuss}
    </main>
  );
}

/** Erste Wahl pro Garn: das passende eigene Garn, das reicht (oder gleiche Dicke ohne Mengenangabe). */
function vorschlag(p: Pattern | null, garne: StashYarn[]): Wahl[] {
  if (!p) return [];
  const vergeben = new Set<string>();
  return p.yarns.map((g) => {
    const t = passendeGarne(g, garne).find((x) => x.menge !== "zu-wenig" && !vergeben.has(x.yarn.id));
    if (t) vergeben.add(t.yarn.id);
    return { ...g, stashYarnId: t?.yarn.id ?? null };
  });
}
