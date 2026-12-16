"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
export default function ProjektEroeffnen({
  patterns,
  start,
  garne,
  zubehoer,
  bilder,
}: {
  patterns: Pattern[];
  start: Pattern | null;
  garne: StashYarn[];
  zubehoer: Werkzeug[];
  bilder: Record<string, string>;
}) {
  const router = useRouter();
  const [pattern, setPattern] = useState<Pattern | null>(start);
  const [schritt, setSchritt] = useState<0 | 1 | 2 | 3>(start ? 1 : 0);
  const [name, setName] = useState("");
  const [technik, setTechnik] = useState<Technik | null>(null);
  const [wahl, setWahl] = useState<Wahl[]>(() => vorschlag(start, garne));
  const [nadel, setNadel] = useState<number | null>(() => (start ? (eigeneNadelnImBereich(start.needles, start.technique, zubehoer)[0] ?? null) : null));
  const [eigeneNadel, setEigeneNadel] = useState("");
  const [kommentar, setKommentar] = useState("");
  const [sheet, setSheet] = useState<number | "neu" | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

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
    router.replace(`/projekte/${r.daten!.id}?neu=1`);
  }

  const kopf = (zurueck: () => void, ueberspringen = true) => (
    <div className="flex items-center gap-1 px-1 pt-1">
      <IconKnopf icon={schritt <= 1 ? "x" : "back"} label={schritt <= 1 ? "Abbrechen" : "Zurück"} onClick={zurueck} />
      <span className="flex flex-1 justify-center gap-1.5" aria-hidden>
        {schritt > 0 && [1, 2, 3].map((i) => <span key={i} className={`h-1.5 rounded-full ${i === schritt ? "w-5 bg-ink" : "w-1.5 bg-grau-300"}`} />)}
      </span>
      {ueberspringen && schritt > 0 ? (
        <Button stil="text" className="min-h-11 px-3 text-sm" onClick={erstellen} laedt={laeuft}>Überspringen</Button>
      ) : (
        <span className="size-11" />
      )}
    </div>
  );

  const fuss = (
    <div className="sticky bottom-0 mt-auto flex flex-col gap-1 border-t border-sand-100 bg-creme-50 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
    <div className="flex items-center gap-3 rounded-lg bg-grau-100 p-2.5">
      <Bild src={pattern.imagePath ? bilder[pattern.imagePath] : null} alt="" className="size-12 shrink-0 rounded-sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{pattern.title}</span>
        <span className="flex flex-wrap gap-1 pt-0.5">
          {pattern.technique && <Tag>{TECHNIK_NAME[pattern.technique]}</Tag>}
          {pattern.object && <Tag>{pattern.object}</Tag>}
          <Tag umrandet>aus Pattern</Tag>
        </span>
      </span>
    </div>
  );

  if (schritt === 0)
    return (
      <main className="flex min-h-dvh flex-col">
        <div className="flex items-center gap-1 px-1 pt-1">
          <IconKnopf icon="x" label="Abbrechen" onClick={() => router.back()} />
          <h1 className="flex-1 pr-11 text-center text-base font-semibold">Neues Projekt</h1>
        </div>
        <div className="flex flex-col gap-3 px-4 pt-3 pb-8">
          <button type="button" onClick={() => waehlePattern(null)} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border border-grau-300 p-3 text-left">
            <span className="flex size-10 items-center justify-center rounded-full bg-grau-100"><Icon name="plus" size={18} /></span>
            <span className="flex-1">
              <span className="block font-semibold">Von Null an</span>
              <span className="block text-sm text-text-sekundaer">Name eingeben, Garn und Nadel wählen, Anleitung selbst schreiben</span>
            </span>
            <Icon name="weiter" size={18} />
          </button>
          <h2 className="pt-3 font-semibold">Aus deinen Patterns</h2>
          {patterns.length === 0 ? (
            <p className="text-sm text-text-sekundaer">
              Noch keine eigenen oder gemerkten Patterns. <Link href="/patterns" className="underline">Patterns entdecken</Link> oder <Link href="/patterns/neu" className="underline">Pattern erfassen</Link>.
            </p>
          ) : (
            <ul>
              {patterns.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => waehlePattern(p)} className="bg-white flex min-h-16 w-full cursor-pointer items-center gap-3 border-b border-grau-200 py-2 text-left">
                    <Bild src={p.imagePath ? bilder[p.imagePath] : null} alt="" className="size-12 shrink-0 rounded-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.title}</span>
                      <span className="flex gap-1 pt-0.5">{p.technique && <Tag>{TECHNIK_NAME[p.technique]}</Tag>}{p.katalog && <Tag umrandet>Gemerkt</Tag>}</span>
                    </span>
                    <Icon name="weiter" size={18} className="text-grau-500" />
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
        {kopf(() => (start ? router.back() : setSchritt(0)), !!pattern)}
        <div className="flex flex-col gap-4 px-4 pt-3">
          <h1 className="text-2xl leading-8 font-bold">Wie soll dein Projekt heissen?</h1>
          <p className="flex gap-1"><Tag>Schritt 1 von 3</Tag><Tag>{pattern ? "alles optional" : "nur der Name ist Pflicht"}</Tag></p>
          {patternKarte}
          <Feld label="Projektname" hinweis={pattern ? "Leer lassen = Name vom Pattern" : undefined}>
            <input className={eingabeClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder={pattern?.title ?? "z. B. Mütze für Jan"} />
          </Feld>
          {!pattern && (
            <div>
              <p className="pb-2 text-sm text-text-sekundaer">Technik (optional)</p>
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
        <div className="flex flex-col gap-4 px-4 pt-3 pb-4">
          <h1 className="text-2xl leading-8 font-bold">Mit welchem Material?</h1>
          <p className="text-sm text-text-sekundaer">{pattern ? "Vorschläge aus deinem Material. Du kannst alles später noch ändern." : "Wähle Garn aus deinem Material – oder lass es leer."}</p>
          {wahl.map((g, i) => {
            const top = passendeGarne(g, garne).filter((t) => t.menge !== "zu-wenig").slice(0, 3);
            const gewaehlt = garne.find((y) => y.id === g.stashYarnId);
            return (
              <section key={g.id} aria-label={g.label} className="flex flex-col gap-2">
                <p className="flex flex-wrap items-center gap-1 text-sm">
                  <Tag>{g.label}</Tag>
                  {g.role && <Tag>{g.role}</Tag>}
                  {g.weightClass != null && <span className="text-xs text-text-hinweis">{DICKE_KURZ[g.weightClass]}{g.grams ? `, ${zahl(g.grams)} g` : ""}</span>}
                  {!pattern && <button type="button" aria-label={`${g.label} entfernen`} onClick={() => setWahl(wahl.filter((_, j) => j !== i))} className="ml-auto flex size-9 cursor-pointer items-center justify-center"><Icon name="x" size={14} /></button>}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(gewaehlt && !top.some((t) => t.yarn.id === gewaehlt.id) ? [gewaehlt, ...top.map((t) => t.yarn)] : top.map((t) => t.yarn)).map((y) => (
                    <button key={y.id} type="button" aria-pressed={g.stashYarnId === y.id} onClick={() => setWahl(wahl.map((x, j) => (j === i ? { ...x, stashYarnId: x.stashYarnId === y.id ? null : y.id } : x)))} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm ${g.stashYarnId === y.id ? "bg-gelb-300 font-semibold text-ink" : "bg-white ring-1 ring-sand-100 ring-inset"}`}>
                      <Farbpunkt farbe={y.colorHex} size={14} /> {y.colorName || y.name}
                    </button>
                  ))}
                </div>
                {gewaehlt && <p className="text-xs text-text-hinweis">Gewählt: {gewaehlt.brand} {gewaehlt.name}{gewaehlt.colorName ? ` – ${gewaehlt.colorName}` : ""}</p>}
                <button type="button" onClick={() => setSheet(i)} className="flex min-h-10 w-fit cursor-pointer items-center gap-1 text-sm font-medium">Alle Garne anzeigen <Icon name="weiter" size={14} /></button>
              </section>
            );
          })}
          {!pattern && (
            <Button stil="sekundaer" onClick={() => setSheet("neu")} disabled={!garne.length}>
              <Icon name="plus" size={16} /> Garn aus deinem Material
            </Button>
          )}
          <section aria-label="Nadel" className="flex flex-col gap-2 pt-2">
            <p className="flex flex-wrap items-center gap-1 text-sm">
              <Tag>{nadelName}</Tag>
              {pattern?.needles && <span className="text-xs text-text-hinweis">Pattern {zahl(pattern.needles.min)}{pattern.needles.max !== pattern.needles.min ? `–${zahl(pattern.needles.max)}` : ""} mm</span>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {eigene.map((mm) => (
                <button key={mm} type="button" aria-pressed={nadel === mm && !eigeneNadel} onClick={() => { setNadel(nadel === mm ? null : mm); setEigeneNadel(""); }} className={`min-h-10 cursor-pointer rounded-full px-3.5 text-sm ${nadel === mm && !eigeneNadel ? "bg-gelb-300 font-semibold text-ink" : "bg-white ring-1 ring-sand-100 ring-inset"}`}>
                  {zahl(mm)} mm
                </button>
              ))}
              <label className="flex min-h-10 items-center gap-1 rounded-full border border-dashed border-grau-400 px-3 text-sm">
                <span className="sr-only">Eigene Nadelgrösse in mm</span>
                <input className="w-14 bg-transparent outline-none" inputMode="decimal" value={eigeneNadel} onChange={(e) => setEigeneNadel(e.target.value)} placeholder="Eigene" />
                mm
              </label>
            </div>
            <p className="text-xs text-text-hinweis">{eigene.length ? "Grössen aus deinem Zubehör. Auswahl ist optional." : "Keine passende Nadel im Zubehör – trag die Grösse ein, wenn du willst."}</p>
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
      <div className="flex flex-col gap-4 px-4 pt-3">
        <h1 className="text-2xl leading-8 font-bold">Noch etwas notieren?</h1>
        <p className="flex gap-1"><Tag>Schritt 3 von 3</Tag><Tag>optional</Tag></p>
        {patternKarte}
        <Feld label="Kommentar">
          <textarea className={`${eingabeClass()} min-h-28 py-2`} value={kommentar} onChange={(e) => setKommentar(e.target.value)} placeholder="z. B. «Für Jan, Krempe doppelt»" />
        </Feld>
        {!pattern && <p className="text-sm text-text-sekundaer">Die Anleitung schreibst du nach dem Erstellen über «Projekt und Anleitung bearbeiten». Ohne Anleitung gibt es keinen Fortschritt – das ist okay.</p>}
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
