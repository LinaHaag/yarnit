"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { entwurfLoeschen, entwurfSchreiben } from "@/lib/entwurf";
import { Button, Feld, Icon, IconKnopf, Schritte, Tag, eingabeClass } from "@/app/ui/bausteine";
import { ChipWahl, Sheet, Stepper } from "@/app/ui/interaktiv";
import { FehlerText } from "@/app/material/teile";
import { hochladen } from "@/lib/hochladen";
import { DICKE_KURZ, alleNadeln, nadelBezeichnung, zahl } from "@/lib/rechnen";
import { DICKE_HILFE, GARNDICKE, garndickeAusLauflaenge, garnMengeRechnen, type GarnMenge } from "@/lib/garndicke";
import { ausDatenbankUebernehmen, garnAusDatenbank } from "@/lib/garn-vorschlag";
import type { YarnLine } from "@/lib/yarn-schema";
import { OBJEKTE, TECHNIK_NAME, type Abschnitt, type NadelAngabe, type NadelTyp, type PatternEingabe, type PatternGarn } from "@/lib/typen";

const NADEL_TYP: Record<NadelTyp, string> = { haekelnadel: "Häkelnadel", stricknadel: "Stricknadel", rundstricknadel: "Rundstricknadel", nadelspiel: "Nadelspiel" };
const BUCHSTABEN = "ABCDEFGHIJKL";
const neueId = () => Math.random().toString(36).slice(2, 10);
const zahlAus = (s: string) => {
  const n = Number(s.replace(/[’']/g, "").replace(",", "."));
  return s.trim() && n > 0 ? n : null;
};

type Zeile = string;

/**
 * Pattern-Editor (Lo-Fi «Pattern erfassen», Screens 5–7): alle Angaben als zugeklappte Zeilen mit Wert und Stift.
 * Antippen klappt eine Zeile auf, «Fertig» wieder zu. Wird auch fürs Bearbeiten und für die Anleitung im Projekt genutzt.
 */
export function PatternEditor({
  start,
  titel = "Ergebnis",
  mitSchritten = false,
  hinweis,
  nurAnleitung = false,
  knopf = "Speichern",
  onSpeichern,
  onZurueck,
  bildUrl = null,
  extra,
  ohneBeschreibung = false,
  allesOffen = false,
  ungespeichert = false,
  deinGarn,
  entwurfSchluessel,
}: {
  start: PatternEingabe;
  titel?: string;
  mitSchritten?: boolean;
  hinweis?: ReactNode;
  /** Nur Name und Anleitung (Projekt ohne Pattern-Angaben). */
  nurAnleitung?: boolean;
  knopf?: string;
  onSpeichern: (p: PatternEingabe) => Promise<string | null>;
  onZurueck: () => void;
  bildUrl?: string | null;
  /** Zusätzliche Felder unter der Liste (z. B. Kommentar im Projekt). */
  extra?: ReactNode;
  /** Projekte haben keine Kurzbeschreibung (dafür einen Kommentar). */
  ohneBeschreibung?: boolean;
  /** Alle Felder direkt offen und bearbeitbar, ohne Stift und «Fertig» («Pattern bearbeiten», Entscheid 16.12.2026). */
  allesOffen?: boolean;
  /** Inhalt ist noch nirgends gespeichert (frisch ausgelesen): beim Zurückgehen immer nachfragen. */
  ungespeichert?: boolean;
  /** Im Projekt: gewähltes eigenes Garn pro Pattern-Garn (id → «Cool Wool · Light Blue · 2 Knäuel»). */
  deinGarn?: Record<string, string>;
  /** Eingaben laufend im Browser sichern (Neuladen löscht sonst alles), gelöscht nach Speichern oder Verwerfen. */
  entwurfSchluessel?: string;
}) {
  const [p, setP] = useState<PatternEingabe>(start);
  const [offen, setOffen] = useState<Set<Zeile>>(new Set(start.title ? [] : ["name"]));
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [bild, setBild] = useState<string | null>(bildUrl);
  // Vor dem Verlassen fragen, wenn sonst Eingaben verloren gehen (Usability-Test P3-01).
  const [verwerfenFragen, setVerwerfenFragen] = useState(false);
  const geaendert = ungespeichert || JSON.stringify(p) !== JSON.stringify(start);
  const zurueck = () => (geaendert ? setVerwerfenFragen(true) : onZurueck());
  useEffect(() => {
    if (!geaendert || laeuft) return;
    const warnen = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warnen);
    return () => window.removeEventListener("beforeunload", warnen);
  }, [geaendert, laeuft]);
  // Nach dem Speichern nichts mehr sichern (die Seite wechselt erst danach).
  const gespeichert = useRef(false);
  useEffect(() => {
    if (entwurfSchluessel && geaendert && !laeuft && !gespeichert.current) entwurfSchreiben(entwurfSchluessel, { entwurf: p, bildUrl: bild });
  }, [entwurfSchluessel, geaendert, laeuft, p, bild]);
  const set = (teil: Partial<PatternEingabe>) => setP((x) => ({ ...x, ...teil }));
  const umschalten = (z: Zeile) => setOffen((o) => (o.has(z) ? new Set([...o].filter((x) => x !== z)) : new Set([...o, z])));
  const zeile = (z: Zeile) => (allesOffen ? { offen: true, onToggle: () => {}, fest: true } : { offen: offen.has(z), onToggle: () => umschalten(z) });

  // Nach «Übernehmen» aus der Wolldatenbank die Mengenfelder neu aufbauen, damit sie die neuen Werte zeigen.
  const [neuAufbau, setNeuAufbau] = useState(0);
  const setGarn = (i: number, g: Partial<PatternGarn>) => set({ yarns: p.yarns.map((y, j) => (j === i ? { ...y, ...g } : y)) });
  const zeilen = p.sections.reduce((n, a) => n + (a.rounds ?? 0) * Math.max(1, a.repeats ?? 1), 0);
  // Rund gestrickt/gehäkelt («Runde 1–6») heisst es Runden, sonst Reihen (Usability-Test P3-04).
  const anleitung = p.sections.map((a) => `${a.title} ${a.text}`).join(" ");
  const inRunden = (anleitung.match(/\brunden?\b|\brd\.?\s*\d|\brounds?\b/gi)?.length ?? 0) > (anleitung.match(/\breihen?\b|\brows?\b/gi)?.length ?? 0);

  async function speichern() {
    if (!p.title.trim()) {
      setOffen(new Set([...offen, "name"]));
      return setFehler("Bitte gib einen Namen ein.");
    }
    setLaeuft(true);
    setFehler(null);
    const problem = await onSpeichern({
      ...p,
      title: p.title.trim(),
      sections: p.sections.map((a) => ({ ...a, title: a.title.trim() || "Abschnitt" })),
      materials: p.materials.filter((m) => m.name.trim()),
    });
    if (!problem && entwurfSchluessel) {
      gespeichert.current = true;
      entwurfLoeschen(entwurfSchluessel);
    }
    setLaeuft(false);
    if (problem) setFehler(problem);
  }

  return (
    // scroll-mb: ein Feld mit Fokus liegt nie hinter der Speichern-Leiste (WCAG 2.4.11, Usability-Test P3-07).
    <main className="flex min-h-dvh flex-col bg-creme-50 [&_input]:scroll-mb-32 [&_textarea]:scroll-mb-32">
      <div className="flex items-center gap-2 px-5 py-2">
        <IconKnopf icon="back" label="Zurück" onClick={zurueck} />
        <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">{titel}</h1>
      </div>
      <Sheet offen={verwerfenFragen} onClose={() => setVerwerfenFragen(false)} titel="Änderungen verwerfen?">
        <p className="pb-4 text-sm text-sand-800">
          {ungespeichert ? "Das Pattern ist noch nicht gespeichert. Wenn du zurückgehst, ist alles weg, was ausgelesen und geändert wurde." : "Deine Änderungen sind noch nicht gespeichert. Wenn du zurückgehst, sind sie weg."}
        </p>
        <div className="flex flex-col gap-2">
          <Button onClick={() => setVerwerfenFragen(false)}>Weiter bearbeiten</Button>
          <Button stil="text" onClick={() => { setVerwerfenFragen(false); if (entwurfSchluessel) entwurfLoeschen(entwurfSchluessel); onZurueck(); }}>Verwerfen</Button>
        </div>
      </Sheet>
      <div className="flex flex-1 flex-col gap-3 px-5 pt-2 pb-28">
        {mitSchritten && <Schritte aktiv={1} namen={["Quelle", "Ergebnis", "Speichern"]} />}
        {hinweis && <div className="rounded-lg bg-blau-100 p-4 text-[13px] leading-[18px] text-sand-800">{hinweis}</div>}

        <div className="rounded-lg bg-white px-4 py-2">
          <EditZeile label="Name" wert={p.title || null} {...zeile("name")}>
            <input className={eingabeClass(false, true)} value={p.title} onChange={(e) => set({ title: e.target.value })} placeholder="z. B. Raglan-Pulli «Herbstlaub»" aria-label="Name" />
          </EditZeile>

          {!nurAnleitung && (
            <>
              <BildZeile url={bild} pfad={p.imagePath} onChange={(pfad, url) => { set({ imagePath: pfad }); setBild(url); }} onFehler={setFehler} />
              <EditZeile label="Technik" wert={p.technique ? <Tag>{TECHNIK_NAME[p.technique]}</Tag> : null} {...zeile("technik")}>
                <ChipWahl label="Technik" leer optionen={[{ wert: "haekeln", label: "Häkeln" }, { wert: "stricken", label: "Stricken" }] as const} wert={p.technique} onChange={(t) => set({ technique: t })} />
              </EditZeile>
              <EditZeile label="Objekt" wert={p.object ? <Tag>{p.object}</Tag> : null} {...zeile("objekt")}>
                <ChipWahl label="Objekt" leer optionen={OBJEKTE.map((o) => ({ wert: o as string, label: o }))} wert={p.object} onChange={(o) => set({ object: o })} />
              </EditZeile>
              {!ohneBeschreibung && <EditZeile label="Kurzbeschreibung" wert={p.description} {...zeile("beschreibung")}>
                <textarea className={`${eingabeClass(false, true)} min-h-24 py-2`} value={p.description ?? ""} onChange={(e) => set({ description: e.target.value || null })} aria-label="Kurzbeschreibung" />
              </EditZeile>}

              {p.yarns.map((g, i) => (
                <EditZeile
                  key={g.id}
                  label={`${g.label}${g.role ? ` – ${g.role}` : ""}`}
                  wert={<GarnTags g={g} />}
                  {...zeile(`garn-${g.id}`)}
                >
                  <div className="flex flex-col gap-3">
                    {deinGarn && (
                      // Welches eigene Garn im Projekt gewählt ist, wird beim Abschliessen abgezogen (Usability-Test P4-08).
                      <p className="rounded-md bg-salbei-100 px-3 py-2 text-[13px] text-ink">
                        {deinGarn[g.id] ? <>Dein Garn: <strong className="font-semibold">{deinGarn[g.id]}</strong></> : "Noch kein eigenes Garn gewählt."}{" "}
                        <span className="text-sand-800">Wählen und wechseln im Projekt unter «Dein Garn».</span>
                      </p>
                    )}
                    <Feld label="Name/Rolle (optional)">
                      <input className={eingabeClass(false, true)} value={g.role ?? ""} onChange={(e) => setGarn(i, { role: e.target.value || null })} placeholder="z. B. Bouclé oder Hauptfarbe" />
                    </Feld>
                    <Feld label="Farbe (optional)">
                      <input className={eingabeClass(false, true)} value={g.color ?? ""} onChange={(e) => setGarn(i, { color: e.target.value || null })} placeholder="z. B. Oatmilk 03, leer lassen, wenn egal" />
                    </Feld>
                    <DatenbankVorschlag g={g} onUebernehmen={(teil) => { setGarn(i, teil); setNeuAufbau((n) => n + 1); }} />
                    <GarnMengeFelder key={neuAufbau} g={g} onChange={(teil) => setGarn(i, teil)} />
                    <div>
                      <p className="pb-2 text-xs text-sand-800">Garndicke</p>
                      <ChipWahl label="Garndicke" leer optionen={DICKE_KURZ.map((d, w) => ({ wert: w, label: d }))} wert={g.weightClass} onChange={(w) => setGarn(i, { weightClass: w, weightEstimated: false })} />
                      <p className="pt-2 text-xs text-sand-800">
                        {g.weightClass != null
                          ? `${GARNDICKE[g.weightClass]}: ${DICKE_HILFE[g.weightClass]}.${g.weightEstimated ? " Geschätzt aus der Lauflänge, tippe eine andere Dicke an, wenn sie nicht stimmt." : ""}`
                          : "Weisst du die Dicke nicht? Lass sie leer und gib Gramm und Meter pro Knäuel ein, dann schätzt die App sie."}
                      </p>
                    </div>
                    <Button stil="text" className="self-start px-0" onClick={() => set({ yarns: p.yarns.filter((_, j) => j !== i) })}>
                      <Icon name="loeschen" size={16} /> Garn entfernen
                    </Button>
                  </div>
                </EditZeile>
              ))}
              <button
                type="button"
                onClick={() => {
                  const id = neueId();
                  set({ yarns: [...p.yarns, { id, label: `Garn ${BUCHSTABEN[p.yarns.length] ?? p.yarns.length + 1}`, role: null, weightClass: null, grams: null, meters: null, skeins: null, skeinGrams: null, skeinMeters: null }] });
                  setOffen(new Set([...offen, `garn-${id}`]));
                }}
                className="flex min-h-12 w-full cursor-pointer items-center gap-2 text-sm"
              >
                <Icon name="plus" size={16} /> Garn hinzufügen
              </button>

              <EditZeile label="Nadeln" wert={p.needles ? <span className="flex flex-wrap gap-2">{alleNadeln(p.needles).map((n, i) => <Tag key={i}>{nadelBezeichnung(n)}</Tag>)}</span> : null} {...zeile("nadeln")}>
                <NadelEditor wert={p.needles} technik={p.technique} onChange={(n) => set({ needles: n })} />
              </EditZeile>

              <EditZeile label="Weiteres Material" wert={p.materials.length ? <span className="flex flex-wrap gap-2">{p.materials.map((m, i) => <Tag key={i}>{m.name}{m.count ? ` ${m.count}` : ""}</Tag>)}</span> : null} {...zeile("material")}>
                <div className="flex flex-col">
                  {p.materials.map((m, i) => (
                    <div key={i} className="flex items-center gap-2 border-b border-sand-100 py-1.5">
                      <input aria-label={`Material ${i + 1}`} className="min-h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" value={m.name} placeholder="z. B. Maschenmarkierer" onChange={(e) => set({ materials: p.materials.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                      <Stepper label={m.name || "Anzahl"} wert={m.count ?? 1} min={1} max={999} onChange={(n) => set({ materials: p.materials.map((x, j) => (j === i ? { ...x, count: n } : x)) })} />
                      <IconKnopf icon="x" label="Material entfernen" onClick={() => set({ materials: p.materials.filter((_, j) => j !== i) })} />
                    </div>
                  ))}
                  <button type="button" onClick={() => set({ materials: [...p.materials, { name: "", count: 1 }] })} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                    <Icon name="plus" size={16} /> Material hinzufügen
                  </button>
                </div>
              </EditZeile>

              <EditZeile label="Abkürzungen und Hinweise" wert={p.info} {...zeile("info")}>
                <textarea className={`${eingabeClass(false, true)} min-h-24 py-2`} value={p.info ?? ""} onChange={(e) => set({ info: e.target.value || null })} aria-label="Abkürzungen und Hinweise" placeholder="z. B. fM = feste Masche, Grösse, Maschenprobe" />
              </EditZeile>
            </>
          )}

          <EditZeile
            label="Anleitung"
            wert={p.sections.length ? <span className="flex flex-wrap gap-2"><Tag>{p.sections.length} {p.sections.length === 1 ? "Abschnitt" : "Abschnitte"}</Tag>{zeilen > 0 && <Tag>{zeilen} {inRunden ? "Runden" : "Reihen"}</Tag>}</span> : null}
            {...zeile("anleitung")}
          >
            <AnleitungEditor abschnitte={p.sections} onChange={(s) => set({ sections: s })} />
          </EditZeile>

          {!nurAnleitung && p.sourceKind !== "manuell" && (
            <div className="flex flex-col gap-1 py-3">
              <span className="text-xs text-sand-800">Original</span>
              <span className="flex flex-wrap gap-2">
                <Tag>{p.sourceKind === "pdf" ? "PDF" : p.sourceKind === "fotos" ? "Fotos" : p.sourceKind === "video" ? "Video" : "Link"}</Tag>
                {p.sourceMeta.seiten ? <Tag>{p.sourceMeta.seiten} Seiten</Tag> : null}
                {p.sourcePhotos.length ? <Tag>{p.sourcePhotos.length} Fotos</Tag> : null}
                {p.sourceName && <Tag>{p.sourceName}</Tag>}
              </span>
            </div>
          )}
        </div>
        {extra}
        <FehlerText fehler={fehler} />
      </div>
      <div className="sticky bottom-0 border-t border-sand-100 bg-creme-50 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] niedrig:static">
        <Button className="w-full" laedt={laeuft} onClick={speichern}>
          {knopf}
        </Button>
      </div>
    </main>
  );
}

function GarnTags({ g }: { g: PatternGarn }) {
  const t = [g.color || null, g.weightClass != null ? DICKE_KURZ[g.weightClass] : null, g.skeins ? `${zahl(g.skeins)} Knäuel` : null, g.grams ? `${zahl(g.grams)} g` : null, g.meters ? `${zahl(g.meters, 0)} m` : null].filter(Boolean);
  return t.length ? <span className="flex flex-wrap gap-2">{t.map((x) => <Tag key={x}>{x}</Tag>)}</span> : null;
}

const MENGE_FELDER: { feld: keyof GarnMenge; label: string }[] = [
  { feld: "skeins", label: "Knäuel" },
  { feld: "skeinGrams", label: "g pro Knäuel" },
  { feld: "skeinMeters", label: "m pro Knäuel" },
  { feld: "grams", label: "Gesamt (g)" },
  { feld: "meters", label: "Gesamt (m)" },
];
const alsText = (n: number | null | undefined) => (n ? String(n) : "");

/**
 * Menge eines Garns: Knäuel wie in der Anleitung («2 Knäuel, 50 g = 80 m») oder direkt die Gesamtmenge.
 * Die App rechnet das jeweils andere aus und schätzt die Dicke aus der Lauflänge, solange man sie nicht selbst wählt.
 */
// Wolldatenbank einmal pro Seitenaufruf laden (nur Marke, Name, Gramm, Meter, Dicke).
let linienLaden: Promise<YarnLine[]> | null = null;
function useWolldatenbank(aktiv: boolean): YarnLine[] {
  const [linien, setLinien] = useState<YarnLine[]>([]);
  useEffect(() => {
    if (!aktiv) return;
    linienLaden ??= fetch("/api/yarns")
      .then((r) => (r.ok ? r.json() : { lines: [] }))
      .then((d: { lines?: YarnLine[] }) => d.lines ?? [])
      .catch(() => {
        linienLaden = null;
        return [];
      });
    let weg = false;
    linienLaden.then((l) => !weg && setLinien(l));
    return () => {
      weg = true;
    };
  }, [aktiv]);
  return linien;
}

/**
 * Hat das Garn keine Lauflänge, aber die Wolldatenbank kennt den Namen: Vorschlag zum Antippen (Entscheid 16.12.2026).
 * Übernimmt Knäuelgrösse, Lauflänge und Dicke und rechnet die Meter aus.
 */
function DatenbankVorschlag({ g, onUebernehmen }: { g: PatternGarn; onUebernehmen: (teil: Partial<PatternGarn>) => void }) {
  const ohneLauflaenge = !g.meters && !g.skeinMeters && Boolean(g.role?.trim());
  const linien = useWolldatenbank(ohneLauflaenge);
  const treffer = ohneLauflaenge ? garnAusDatenbank(g.role, linien) : null;
  if (!treffer) return null;
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-gelb-100 p-3 text-sm">
      <p>
        In der Wolldatenbank: <strong>{treffer.brand} {treffer.name}</strong>, {zahl(treffer.grams!)} g = {zahl(treffer.meters!, 0)} m pro Knäuel. Übernehmen?
      </p>
      <Button stil="sekundaer" className="self-start" onClick={() => onUebernehmen(ausDatenbankUebernehmen(g, treffer))}>
        Lauflänge übernehmen
      </Button>
    </div>
  );
}

function GarnMengeFelder({ g, onChange }: { g: PatternGarn; onChange: (teil: Partial<PatternGarn>) => void }) {
  const [texte, setTexte] = useState<Record<keyof GarnMenge, string>>(() => Object.fromEntries(MENGE_FELDER.map(({ feld }) => [feld, alsText(g[feld])])) as Record<keyof GarnMenge, string>);
  // Felder, die die App ausgerechnet hat (nicht selbst eingegeben); siehe garnMengeRechnen.
  const [abgeleitet, setAbgeleitet] = useState<Set<keyof GarnMenge>>(() => new Set());
  const aendern = (feld: keyof GarnMenge, wert: string) => {
    const neu = garnMengeRechnen({ ...g, [feld]: zahlAus(wert) }, feld, abgeleitet);
    const naechste = { ...texte, [feld]: wert };
    const naechsteAbgeleitet = new Set(abgeleitet);
    naechsteAbgeleitet.delete(feld);
    for (const { feld: f } of MENGE_FELDER)
      if (f !== feld && neu[f] !== g[f]) {
        naechste[f] = alsText(neu[f]);
        naechsteAbgeleitet.add(f);
      }
    setTexte(naechste);
    setAbgeleitet(naechsteAbgeleitet);
    const teil: Partial<PatternGarn> = { skeins: neu.skeins ?? null, skeinGrams: neu.skeinGrams ?? null, skeinMeters: neu.skeinMeters ?? null, grams: neu.grams, meters: neu.meters };
    if (g.weightClass == null || g.weightEstimated) {
      const dicke = garndickeAusLauflaenge(neu.skeinGrams, neu.skeinMeters) ?? garndickeAusLauflaenge(neu.grams, neu.meters);
      if (dicke != null) Object.assign(teil, { weightClass: dicke, weightEstimated: true });
    }
    onChange(teil);
  };
  const feld = (f: keyof GarnMenge, label: string) => (
    <Feld key={f} label={label}>
      <input className={eingabeClass(false, true)} inputMode="decimal" value={texte[f]} onChange={(e) => aendern(f, e.target.value)} />
    </Feld>
  );
  return (
    <div className="flex flex-col gap-2">
      {/* Knäuel mit +/- (halbe Knäuel), Zahl auch eintippbar (Entscheid 16.12.2026). */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] leading-[17px] font-medium text-ink">Knäuel</span>
        <Stepper label="Knäuel" wert={g.skeins ?? 0} min={0} max={500} schritt={0.5} eintippen onChange={(n) => aendern("skeins", n > 0 ? String(n) : "")} />
      </div>
      <div className="grid grid-cols-2 gap-2">{MENGE_FELDER.slice(1, 3).map(({ feld: f, label }) => feld(f, label))}</div>
      <div className="grid grid-cols-2 gap-2">{MENGE_FELDER.slice(3).map(({ feld: f, label }) => feld(f, label))}</div>
      <p className="text-xs text-sand-800">
        Gib ein, was in der Anleitung steht (z. B. 2 Knäuel, 50 g = 80 m), den Rest rechnet die App aus. Ohne Meter zeigt die App nicht an, ob dein Garn reicht.
      </p>
    </div>
  );
}

/** Zugeklappte Zeile mit Wert und Stift; offen mit «Fertig». `fest`: immer offen, ohne Stift (Bearbeiten). */
export function EditZeile({ label, wert, offen, onToggle, fest = false, children }: { label: string; wert: ReactNode; offen: boolean; onToggle: () => void; fest?: boolean; children: ReactNode }) {
  if (fest)
    return (
      <div className="flex flex-col gap-2 py-3">
        <span className="text-xs text-sand-800">{label}</span>
        {children}
      </div>
    );
  return (
    <div className="py-1">
      <button type="button" aria-expanded={offen} onClick={onToggle} className="flex min-h-12 w-full cursor-pointer items-center gap-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-sand-800">{label}</span>
          {!offen && (
            <span className="block pt-1 text-[15px] font-semibold">
              {wert ? typeof wert === "string" ? <span className="line-clamp-2">{wert}</span> : wert : <span className="font-normal text-sand-700">Leer, antippen zum Ergänzen</span>}
            </span>
          )}
        </span>
        {offen ? <span className="text-sm font-semibold">Fertig</span> : <Icon name="edit" size={20} />}
      </button>
      {offen && <div className="pb-3">{children}</div>}
    </div>
  );
}

function BildZeile({ url, pfad, onChange, onFehler }: { url: string | null; pfad: string | null; onChange: (pfad: string | null, url: string | null) => void; onFehler: (f: string) => void }) {
  const [laedt, setLaedt] = useState(false);
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 py-2 has-[:focus-visible]:outline-2">
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-sand-800">Bild (optional)</span>
        <span className="block pt-1 text-[15px] font-semibold">{laedt ? "Lädt …" : pfad ? "Bild gewählt, antippen zum Ersetzen" : "Kein Bild, antippen zum Hinzufügen"}</span>
      </span>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- signierter Link
        <img src={url} alt="" className="size-11 rounded-sm object-cover" />
      ) : (
        <Icon name="plus" size={18} />
      )}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setLaedt(true);
          try {
            const h = await hochladen(f, "pattern");
            onChange(h.pfad, h.url);
          } catch (err) {
            onFehler((err as Error).message);
          } finally {
            setLaedt(false);
          }
        }}
      />
    </label>
  );
}

/** Nadeln: eine Haupt-Nadel und beliebig viele weitere (z. B. Rundstricknadel 4 mm + Nadelspiel 4 mm). */
function NadelEditor({ wert, technik, onChange }: { wert: PatternEingabe["needles"]; technik: PatternEingabe["technique"]; onChange: (n: PatternEingabe["needles"]) => void }) {
  const standardTyp: NadelTyp = technik === "stricken" ? "stricknadel" : "haekelnadel";
  // Weitere Nadeln behalten eine feste id, damit die Felder beim Löschen nicht durcheinandergeraten.
  const [ids, setIds] = useState(() => (wert?.weitere ?? []).map(() => neueId()));
  const weitere = wert?.weitere ?? [];
  const haupt: NadelAngabe | null = wert ? { type: wert.type, min: wert.min, max: wert.max, cableCm: wert.cableCm ?? null, note: wert.note ?? null } : null;
  const setzen = (h: NadelAngabe | null, w: (NadelAngabe | null)[]) => {
    const rest = w.filter((x): x is NadelAngabe => x !== null);
    // Ohne Haupt-Nadel rückt die erste weitere nach.
    const kopf = h ?? rest.shift() ?? null;
    onChange(kopf ? { ...kopf, ...(rest.length ? { weitere: rest } : {}) } : null);
  };
  return (
    <div className="flex flex-col gap-5">
      <EineNadel wert={haupt} standardTyp={standardTyp} onChange={(h) => setzen(h, weitere)} />
      {weitere.map((n, i) => (
        <div key={ids[i] ?? i} className="flex flex-col gap-3 border-t border-sand-100 pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-semibold">Weitere Nadel {i + 1}</span>
            <IconKnopf
              icon="loeschen"
              label={`Weitere Nadel ${i + 1} entfernen`}
              onClick={() => {
                setIds(ids.filter((_, j) => j !== i));
                setzen(haupt, weitere.filter((_, j) => j !== i));
              }}
            />
          </div>
          <EineNadel wert={n} standardTyp={n.type} onChange={(neu) => setzen(haupt, weitere.map((x, j) => (j === i ? neu : x)))} />
        </div>
      ))}
      {haupt && weitere.length < 6 && (
        <button
          type="button"
          onClick={() => {
            setIds([...ids, neueId()]);
            setzen(haupt, [...weitere, { type: standardTyp === "haekelnadel" ? "haekelnadel" : "nadelspiel", min: haupt.min, max: haupt.min }]);
          }}
          className="flex min-h-12 w-full cursor-pointer items-center gap-2 text-sm"
        >
          <Icon name="plus" size={16} /> Weitere Nadel hinzufügen
        </button>
      )}
    </div>
  );
}

/** Eine Nadel: Art, Grösse von–bis, Seillänge (nur Rundstricknadel) und wofür. */
function EineNadel({ wert, standardTyp, onChange }: { wert: NadelAngabe | null; standardTyp: NadelTyp; onChange: (n: NadelAngabe | null) => void }) {
  const typ = wert?.type ?? standardTyp;
  const [von, setVon] = useState(wert ? String(wert.min) : "");
  const [bis, setBis] = useState(wert && wert.max !== wert.min ? String(wert.max) : "");
  const [seil, setSeil] = useState(wert?.cableCm ? String(wert.cableCm) : "");
  const [notiz, setNotiz] = useState(wert?.note ?? "");
  const setzen = (t: NadelTyp, v: string, b: string, s: string, no: string) => {
    const min = zahlAus(v);
    const max = zahlAus(b) ?? min;
    const cm = t === "rundstricknadel" ? zahlAus(s) : null;
    onChange(min && max ? { type: t, min: Math.min(min, max), max: Math.max(min, max), cableCm: cm ? Math.round(cm) : null, note: no.trim() || null } : null);
  };
  return (
    <div className="flex flex-col gap-3">
      <ChipWahl label="Nadeltyp" optionen={(Object.keys(NADEL_TYP) as NadelTyp[]).map((t) => ({ wert: t, label: NADEL_TYP[t] }))} wert={typ} onChange={(t) => t && setzen(t, von, bis, seil, notiz)} />
      <div className="grid grid-cols-2 gap-2">
        <Feld label="von (mm)">
          <input className={eingabeClass(false, true)} inputMode="decimal" value={von} onChange={(e) => { setVon(e.target.value); setzen(typ, e.target.value, bis, seil, notiz); }} />
        </Feld>
        <Feld label="bis (mm)">
          <input className={eingabeClass(false, true)} inputMode="decimal" value={bis} onChange={(e) => { setBis(e.target.value); setzen(typ, von, e.target.value, seil, notiz); }} />
        </Feld>
      </div>
      {typ === "rundstricknadel" && (
        <Feld label="Seillänge (cm, optional)">
          <input className={eingabeClass(false, true)} inputMode="numeric" value={seil} onChange={(e) => { setSeil(e.target.value); setzen(typ, von, bis, e.target.value, notiz); }} />
        </Feld>
      )}
      <Feld label="Wofür (optional)">
        <input className={eingabeClass(false, true)} maxLength={60} placeholder="z. B. nur für das Bündchen" value={notiz} onChange={(e) => { setNotiz(e.target.value); setzen(typ, von, bis, seil, e.target.value); }} />
      </Feld>
      <p className="text-xs text-sand-800">Steht nur eine Grösse im Pattern, bleibt «bis» leer.</p>
    </div>
  );
}

/** Anleitung als Abschnitte: Titel, Text, optional Wiederholungen und Runden pro Wiederholung (für den Rundenzähler). */
export function AnleitungEditor({ abschnitte, onChange }: { abschnitte: Abschnitt[]; onChange: (a: Abschnitt[]) => void }) {
  // Zuletzt gelöschter Abschnitt, damit man das Löschen rückgängig machen kann.
  const [geloescht, setGeloescht] = useState<{ abschnitt: Abschnitt; index: number } | null>(null);
  const loeschen = (i: number) => {
    setGeloescht({ abschnitt: abschnitte[i], index: i });
    onChange(abschnitte.filter((_, j) => j !== i));
  };
  // Der Hinweis verschwindet nach 8 Sekunden von selbst.
  useEffect(() => {
    if (!geloescht) return;
    const t = setTimeout(() => setGeloescht(null), 8000);
    return () => clearTimeout(t);
  }, [geloescht]);
  const wiederherstellen = () => {
    if (!geloescht) return;
    onChange([...abschnitte.slice(0, geloescht.index), geloescht.abschnitt, ...abschnitte.slice(geloescht.index)]);
    setGeloescht(null);
  };
  const setA = (i: number, teil: Partial<Abschnitt>) => onChange(abschnitte.map((a, j) => (j === i ? { ...a, ...teil } : a)));
  const verschieben = (i: number, d: -1 | 1) => {
    const n = [...abschnitte];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    onChange(n);
  };
  const teilen = (i: number) => {
    const teile = abschnitte[i].text.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
    const neu = teile.map((t) => {
      const [erste, ...rest] = t.split("\n");
      const kurz = erste.length <= 60 && rest.length > 0;
      return { id: neueId(), title: kurz ? erste.replace(/:$/, "") : erste.slice(0, 50) + (erste.length > 50 ? " …" : ""), text: kurz ? rest.join("\n") : t };
    });
    onChange([...abschnitte.slice(0, i), ...neu, ...abschnitte.slice(i + 1)]);
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-sand-800">
        Jeder Abschnitt lässt sich im Projekt abhaken. Mit «Wiederholungen» und «Runden» zählt der Rundenzähler mit (z. B. 6 Squares à 3 Runden).
      </p>
      {geloescht && (
        // Unten über der Speichern-Leiste, damit man ihn auch nach dem Scrollen sieht (Usability-Test P3-08).
        <div role="status" className="fixed inset-x-0 bottom-24 z-30 mx-auto flex min-h-12 w-[calc(100%-2rem)] max-w-[398px] items-center gap-3 rounded-lg bg-ink py-2 pr-2 pl-4 text-sm text-white shadow-tabbar">
          <span className="min-w-0 flex-1 truncate">«{geloescht.abschnitt.title || "Abschnitt"}» gelöscht</span>
          <button type="button" onClick={wiederherstellen} className="min-h-10 shrink-0 cursor-pointer rounded-full bg-gelb-300 px-4 font-semibold text-ink">
            Rückgängig
          </button>
          <IconKnopf icon="x" label="Hinweis schliessen" onClick={() => setGeloescht(null)} />
        </div>
      )}
      {abschnitte.map((a, i) => (
        <fieldset key={a.id} className="flex flex-col gap-2 rounded-lg bg-creme-50 p-3">
          <legend className="sr-only">Abschnitt {i + 1}</legend>
          <div className="flex items-center gap-1">
            <span className="text-xs text-sand-800">Abschnitt {i + 1}</span>
            <span className="flex-1" />
            <IconKnopf icon="auf" label="Nach oben" onClick={() => i > 0 && verschieben(i, -1)} />
            <IconKnopf icon="ab" label="Nach unten" onClick={() => i < abschnitte.length - 1 && verschieben(i, 1)} />
            <IconKnopf icon="loeschen" label={`«${a.title || `Abschnitt ${i + 1}`}» löschen`} onClick={() => loeschen(i)} />
          </div>
          <input className={eingabeClass()} aria-label="Titel" value={a.title} placeholder="z. B. Passe" onChange={(e) => setA(i, { title: e.target.value })} />
          <textarea className={`${eingabeClass()} min-h-28 py-2`} aria-label="Text" value={a.text} placeholder="R1: 96 ch, zur Runde schliessen …" onChange={(e) => setA(i, { text: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Feld label="Wiederholungen">
              <input className={eingabeClass()} inputMode="numeric" value={a.repeats ?? ""} placeholder="1" onChange={(e) => setA(i, { repeats: Math.round(zahlAus(e.target.value) ?? 0) || null })} />
            </Feld>
            <Feld label="Runden/Reihen je Wiederholung">
              <input className={eingabeClass()} inputMode="numeric" value={a.rounds ?? ""} placeholder="–" onChange={(e) => setA(i, { rounds: Math.round(zahlAus(e.target.value) ?? 0) || null })} />
            </Feld>
          </div>
          {(a.repeats ?? 1) > 1 && (
            <Feld label="Was wird wiederholt? (optional)">
              <input className={eingabeClass()} value={a.repeatLabel ?? ""} placeholder="z. B. Square" onChange={(e) => setA(i, { repeatLabel: e.target.value || null })} />
            </Feld>
          )}
          {/\n\s*\n/.test(a.text) && a.text.length > 300 && (
            <Button stil="text" className="self-start px-0 text-sm" onClick={() => teilen(i)}>
              An Leerzeilen in Abschnitte teilen
            </Button>
          )}
        </fieldset>
      ))}
      <Button stil="sekundaer" onClick={() => onChange([...abschnitte, { id: neueId(), title: `Abschnitt ${abschnitte.length + 1}`, text: "" }])}>
        <Icon name="plus" size={16} /> Abschnitt hinzufügen
      </Button>
    </div>
  );
}

/** Leeres Pattern für «Manuell erfassen». */
export const LEERES_PATTERN: PatternEingabe = {
  title: "",
  technique: null,
  object: null,
  description: null,
  imagePath: null,
  sourceKind: "manuell",
  sourceUrl: null,
  sourceName: null,
  sourceFile: null,
  sourcePhotos: [],
  sourceMeta: {},
  info: null,
  yarns: [],
  needles: null,
  materials: [],
  sections: [],
};
