"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Feld, Icon, IconKnopf, eingabeClass, schalterClass } from "@/app/ui/bausteine";
import { Sheet } from "@/app/ui/interaktiv";
import { FehlerText, LoeschenBestaetigen, Menue, MenueEintrag, useAktion } from "@/app/material/teile";
import { likeSetzen, ordnerAnlegen, ordnerFuerPattern, ordnerLoeschen, ordnerUmbenennen, patternLoeschen, patternsInOrdner } from "@/app/aktionen/patterns";
import { HERKUENFTE, NADEL_STUFEN, TECHNIKEN, anzahlFilter, filterAdresse, filtere, umschalten, type NadelStufe, type PatternFilter, type PatternInfo } from "@/lib/pattern-filter";
import { DICKE_KURZ } from "@/lib/rechnen";
import { OBJEKTE, TECHNIK_NAME, type Ordner } from "@/lib/typen";

/**
 * Herz zum Merken (in Karten klein und weiss hinterlegt, im Detail als Icon-Knopf). Der Name sagt, welches Pattern
 * (Screenreader), nach dem Merken zeigt ein Hinweis, wo man es findet (Usability-Test P1-09, P1-10).
 */
export function HerzKnopf({ id, titel, gemerkt, klein = false }: { id: string; titel: string; gemerkt: boolean; klein?: boolean }) {
  const [an, setAn] = useState(gemerkt);
  const [hinweis, setHinweis] = useState(false);
  const { ausfuehren } = useAktion();
  useEffect(() => {
    if (!hinweis) return;
    const t = setTimeout(() => setHinweis(false), 5000);
    return () => clearTimeout(t);
  }, [hinweis]);
  const klick = () => {
    setAn(!an);
    setHinweis(!an);
    ausfuehren(() => likeSetzen(id, !an), undefined);
  };
  const label = `${titel} merken`;
  const toast = hinweis && (
    <p role="status" className="fixed inset-x-0 bottom-28 z-30 mx-auto flex w-[calc(100%-2rem)] max-w-[398px] items-center gap-3 rounded-lg bg-ink px-4 py-3 text-[13px] font-medium text-white shadow-tabbar">
      <span className="flex-1">Gemerkt – du findest es unter Meine Patterns.</span>
      <Link href="/patterns" className="font-semibold text-gelb-300 underline">Ansehen</Link>
    </p>
  );
  if (!klein)
    return (
      <>
        <IconKnopf icon="herz" label={label} aktiv={an} onClick={klick} />
        {toast}
      </>
    );
  return (
    <>
      <button type="button" aria-label={label} aria-pressed={an} onClick={klick} className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center">
        <span className={`flex size-11 items-center justify-center rounded-full ${an ? "bg-pink-300" : "bg-white"}`}>
          <Icon name="herz" size={20} gefuellt={an} />
        </span>
      </button>
      {toast}
    </>
  );
}

/** Filter & Sortieren als Sheet. Zählt live, wie viele Patterns übrig bleiben. */
export function FilterSheet({ basis, tab, filter, liste }: { basis: string; tab?: string; filter: PatternFilter; liste: PatternInfo[] }) {
  const [offen, setOffen] = useState(false);
  const [f, setF] = useState<PatternFilter>(filter);
  const router = useRouter();
  const n = filtere(liste, f).length;
  const aktiv = anzahlFilter(filter);
  type Liste = "herkunft" | "technik" | "objekt" | "dicke" | "nadel";
  const chipKlasse = (an: boolean) =>
    `flex min-h-11 cursor-pointer items-center rounded-full px-4 text-[13px] text-ink ${an ? "bg-gelb-300 font-semibold" : "bg-creme-50 font-medium hover:bg-sand-100"}`;
  const gruppe = <T extends string | number>(titel: string, key: Liste, optionen: { wert: T; label: string }[], alle: readonly T[]) => {
    const wahl = f[key] as T[] | undefined;
    return (
      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-medium text-ink">{titel}</p>
        <div role="group" aria-label={titel} className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={wahl == null} onClick={() => setF({ ...f, [key]: undefined })} className={chipKlasse(wahl == null)}>
            Alle
          </button>
          {optionen.map((o) => {
            const an = wahl?.includes(o.wert) ?? false;
            return (
              <button key={String(o.wert)} type="button" aria-pressed={an} onClick={() => setF({ ...f, [key]: umschalten(wahl, o.wert, alle) })} className={chipKlasse(an)}>
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setF(filter);
          setOffen(true);
        }}
        aria-label={aktiv ? `Filter (${aktiv} aktiv)` : "Filter & Sortieren"}
        className={`relative flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full ${aktiv ? "bg-gelb-300" : "bg-white hover:bg-sand-100"}`}
      >
        <Icon name="filter" size={20} />
      </button>
      <Sheet
        offen={offen}
        onClose={() => setOffen(false)}
        titel="Filter & Sortieren"
        fuss={
          <Button
            className="w-full"
            onClick={() => {
              setOffen(false);
              router.push(filterAdresse(basis, { ...f, tab }));
            }}
          >
            {n} {n === 1 ? "Pattern" : "Patterns"} anzeigen
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Button stil="text" className="min-h-0 self-end px-0 py-1 text-sm font-medium hover:bg-transparent" onClick={() => setF({ q: f.q })}>
            Zurücksetzen
          </Button>
          {gruppe("Herkunft", "herkunft", HERKUENFTE.map((w) => ({ wert: w, label: w === "gemerkt" ? "Gemerkt" : "Hochgeladen" })), HERKUENFTE)}
          {gruppe("Technik", "technik", TECHNIKEN.map((w) => ({ wert: w, label: TECHNIK_NAME[w] })), TECHNIKEN)}
          {gruppe("Objekt", "objekt", OBJEKTE.map((o) => ({ wert: o as string, label: o })), OBJEKTE as readonly string[])}
          {gruppe("Garndicke", "dicke", DICKE_KURZ.map((d, i) => ({ wert: i, label: d })), DICKE_KURZ.map((_, i) => i))}
          {gruppe("Nadelgrösse", "nadel", NADEL_STUFEN.map((x) => ({ wert: x.id as NadelStufe, label: x.label })), NADEL_STUFEN.map((x) => x.id as NadelStufe))}
          <label className="flex min-h-12 cursor-pointer items-center gap-3">
            <span className="flex-1">
              <span className="block text-sm font-semibold">Nur «Alles da»</span>
              <span className="block text-xs text-sand-800">Garn und Nadel aus deinem Material vorhanden</span>
            </span>
            <input type="checkbox" role="switch" className={schalterClass} checked={!!f.allesDa} onChange={(e) => setF({ ...f, allesDa: e.target.checked || undefined })} />
          </label>
          <label className="flex min-h-12 items-center gap-3">
            <span className="flex-1 text-sm font-semibold">Sortieren</span>
            <select className="min-h-11 cursor-pointer rounded-full bg-transparent px-2 text-[13px] text-sand-800" value={f.sort ?? "neu"} onChange={(e) => setF({ ...f, sort: e.target.value === "name" ? "name" : undefined })}>
              <option value="neu">Zuletzt hinzugefügt</option>
              <option value="name">Name A–Z</option>
            </select>
          </label>
        </div>
      </Sheet>
    </>
  );
}

/** Kachel «Neuer Ordner». */
export function NeuerOrdner() {
  const [offen, setOffen] = useState(false);
  const [name, setName] = useState("");
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <button type="button" onClick={() => setOffen(true)} className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-sand-600 text-sm font-semibold hover:bg-sand-100">
        <Icon name="plus" size={20} /> Neuer Ordner
      </button>
      <Sheet offen={offen} onClose={() => setOffen(false)} titel="Neuer Ordner">
        <form
          className="flex flex-col gap-3 pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            ausfuehren(() => ordnerAnlegen(name), () => {
              setOffen(false);
              setName("");
              router.refresh();
            });
          }}
        >
          <Feld label="Name">
            <input className={eingabeClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Winter-Geschenke" autoFocus />
          </Feld>
          <FehlerText fehler={fehler} />
          <Button type="submit" laedt={laeuft}>Ordner anlegen</Button>
        </form>
      </Sheet>
    </>
  );
}

/** «In Ordner speichern» (Ordner-Icon im Pattern-Detail): Mehrfachauswahl plus neuer Ordner. */
export function OrdnerWahl({ patternId, titel, ordner }: { patternId: string; titel: string; ordner: Ordner[] }) {
  const drin = ordner.filter((o) => o.patternIds.includes(patternId)).map((o) => o.id);
  const [offen, setOffen] = useState(false);
  const [wahl, setWahl] = useState(new Set(drin));
  const [neu, setNeu] = useState("");
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <IconKnopf icon={drin.length ? "ordner" : "ordner-plus"} label="In Ordner speichern" onClick={() => { setWahl(new Set(drin)); setOffen(true); }} />
      <Sheet
        offen={offen}
        onClose={() => setOffen(false)}
        titel="In Ordner speichern"
        fuss={
          <Button className="w-full" laedt={laeuft} onClick={() => ausfuehren(() => ordnerFuerPattern(patternId, [...wahl], neu), () => { setOffen(false); setNeu(""); router.refresh(); })}>
            Speichern
          </Button>
        }
      >
        <p className="pb-2 text-[13px] font-medium">{titel}</p>
        <ul className="flex flex-col gap-2">
          {ordner.map((o) => (
            <li key={o.id}>
              <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg bg-creme-50 px-4 py-2">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blau-300" aria-hidden><Icon name="ordner" size={20} /></span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{o.name}</span>
                  <span className="block text-xs text-sand-800">{o.patternIds.length} {o.patternIds.length === 1 ? "Pattern" : "Patterns"}</span>
                </span>
                <input type="checkbox" className="size-6 cursor-pointer accent-ink" checked={wahl.has(o.id)} onChange={(e) => { const n = new Set(wahl); if (e.target.checked) n.add(o.id); else n.delete(o.id); setWahl(n); }} />
              </label>
            </li>
          ))}
        </ul>
        <div className="pt-3">
          <Feld label="Neuer Ordner (optional)">
            <input className={eingabeClass()} value={neu} onChange={(e) => setNeu(e.target.value)} placeholder="z. B. Für Jan" />
          </Feld>
        </div>
        <FehlerText fehler={fehler} />
      </Sheet>
    </>
  );
}

/** Menü im Pattern-Detail (nur eigene): bearbeiten, löschen. */
export function PatternMenue({ id, titel }: { id: string; titel: string }) {
  return (
    <Menue>
      {(zu) => (
        <>
          <MenueEintrag icon="edit" href={`/patterns/${id}/bearbeiten`} onClick={zu}>Bearbeiten</MenueEintrag>
          <LoeschenBestaetigen titel="Pattern löschen?" text={`«${titel}» wird gelöscht, auch aus allen Ordnern. Projekte, die damit gestartet wurden, behalten ihre Anleitung.`} aktion={() => patternLoeschen(id)} ziel="/patterns" />
        </>
      )}
    </Menue>
  );
}

/** Menü in der Ordner-Ansicht: umbenennen, löschen. */
export function OrdnerMenue({ id, name }: { id: string; name: string }) {
  const [umbenennen, setUmbenennen] = useState(false);
  const [neu, setNeu] = useState(name);
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <IconKnopf icon="edit" label="Ordner umbenennen" onClick={() => setUmbenennen(true)} />
      <Menue>
        {() => (
          <LoeschenBestaetigen titel="Ordner löschen?" text={`«${name}» wird gelöscht. Die Patterns bleiben in «Meine Patterns».`} aktion={() => ordnerLoeschen(id)} ziel="/patterns" />
        )}
      </Menue>
      <Sheet offen={umbenennen} onClose={() => setUmbenennen(false)} titel="Ordner umbenennen">
        <form className="flex flex-col gap-3 pt-2" onSubmit={(e) => { e.preventDefault(); ausfuehren(() => ordnerUmbenennen(id, neu), () => { setUmbenennen(false); router.refresh(); }); }}>
          <Feld label="Name">
            <input className={eingabeClass()} value={neu} onChange={(e) => setNeu(e.target.value)} />
          </Feld>
          <FehlerText fehler={fehler} />
          <Button type="submit" laedt={laeuft}>Speichern</Button>
        </form>
      </Sheet>
    </>
  );
}

/** «Patterns hinzufügen» in der Ordner-Ansicht. */
export function PatternsHinzufuegen({ ordnerId, drin, alle }: { ordnerId: string; drin: string[]; alle: { id: string; title: string }[] }) {
  const [offen, setOffen] = useState(false);
  const [wahl, setWahl] = useState(new Set(drin));
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <Button stil="sekundaer" className="w-full" onClick={() => { setWahl(new Set(drin)); setOffen(true); }}>
        Patterns hinzufügen
      </Button>
      <Sheet
        offen={offen}
        onClose={() => setOffen(false)}
        titel="Patterns im Ordner"
        fuss={<Button className="w-full" laedt={laeuft} onClick={() => ausfuehren(() => patternsInOrdner(ordnerId, [...wahl]), () => { setOffen(false); router.refresh(); })}>Speichern</Button>}
      >
        {alle.length === 0 ? (
          <p className="py-4 text-sm text-sand-800">
            Noch keine eigenen oder gemerkten Patterns. <Link href="/patterns?tab=entdecken" className="underline">Patterns entdecken</Link>
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {alle.map((p) => (
              <li key={p.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg bg-creme-50 px-4 py-2">
                  <span className="flex-1 text-sm font-medium">{p.title}</span>
                  <input type="checkbox" className="size-6 cursor-pointer accent-ink" checked={wahl.has(p.id)} onChange={(e) => { const n = new Set(wahl); if (e.target.checked) n.add(p.id); else n.delete(p.id); setWahl(n); }} />
                </label>
              </li>
            ))}
          </ul>
        )}
        <FehlerText fehler={fehler} />
      </Sheet>
    </>
  );
}

