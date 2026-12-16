"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Feld, Icon, IconKnopf, eingabeClass } from "@/app/ui/bausteine";
import { ChipWahl, Sheet } from "@/app/ui/interaktiv";
import { FehlerText, LoeschenBestaetigen, Menue, MenueEintrag, useAktion } from "@/app/material/teile";
import { likeSetzen, ordnerAnlegen, ordnerFuerPattern, ordnerLoeschen, ordnerUmbenennen, patternLoeschen, patternsInOrdner } from "@/app/aktionen/patterns";
import { NADEL_STUFEN, anzahlFilter, filterAdresse, filtere, type PatternFilter, type PatternInfo } from "@/lib/pattern-filter";
import { DICKE_KURZ } from "@/lib/rechnen";
import { OBJEKTE, type Ordner } from "@/lib/typen";

/** Herz zum Merken (in Karten klein und weiss hinterlegt, im Detail als Icon-Knopf). */
export function HerzKnopf({ id, gemerkt, klein = false }: { id: string; gemerkt: boolean; klein?: boolean }) {
  const [an, setAn] = useState(gemerkt);
  const { ausfuehren } = useAktion();
  const klick = () => {
    setAn(!an);
    ausfuehren(() => likeSetzen(id, !an), undefined);
  };
  if (!klein) return <IconKnopf icon="herz" label={an ? "Nicht mehr merken" : "Merken"} aktiv={an} onClick={klick} />;
  return (
    <button
      type="button"
      aria-label={an ? "Nicht mehr merken" : "Merken"}
      aria-pressed={an}
      onClick={klick}
      className="absolute top-1 right-1 flex size-11 cursor-pointer items-center justify-center"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-white shadow-sm">
        <Icon name="herz" size={16} gefuellt={an} />
      </span>
    </button>
  );
}

/** Filter & Sortieren als Sheet. Zählt live, wie viele Patterns übrig bleiben. */
export function FilterSheet({ basis, tab, filter, liste }: { basis: string; tab?: string; filter: PatternFilter; liste: PatternInfo[] }) {
  const [offen, setOffen] = useState(false);
  const [f, setF] = useState<PatternFilter>(filter);
  const router = useRouter();
  const n = filtere(liste, f).length;
  const aktiv = anzahlFilter(filter);
  const gruppe = (titel: string, inhalt: React.ReactNode) => (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-text-sekundaer">{titel}</p>
      {inhalt}
    </div>
  );
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setF(filter);
          setOffen(true);
        }}
        aria-label={aktiv ? `Filter (${aktiv} aktiv)` : "Filter & Sortieren"}
        className={`relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md ${aktiv ? "bg-ink text-white" : "bg-grau-100"}`}
      >
        <Icon name="filter" size={18} />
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
          <Button stil="text" className="self-end px-0 text-sm" onClick={() => setF({ q: f.q })}>
            Zurücksetzen
          </Button>
          {gruppe("Herkunft", <ChipWahl label="Herkunft" leer optionen={[{ wert: "gemerkt", label: "Gemerkt" }, { wert: "hochgeladen", label: "Hochgeladen" }] as const} wert={f.herkunft ?? null} onChange={(v) => setF({ ...f, herkunft: v ?? undefined })} />)}
          {gruppe("Technik", <ChipWahl label="Technik" leer optionen={[{ wert: "haekeln", label: "Häkeln" }, { wert: "stricken", label: "Stricken" }] as const} wert={f.technik ?? null} onChange={(v) => setF({ ...f, technik: v ?? undefined })} />)}
          {gruppe("Objekt", <ChipWahl label="Objekt" leer optionen={OBJEKTE.map((o) => ({ wert: o as string, label: o }))} wert={f.objekt ?? null} onChange={(v) => setF({ ...f, objekt: v ?? undefined })} />)}
          {gruppe("Garndicke", <ChipWahl label="Garndicke" leer optionen={DICKE_KURZ.map((d, i) => ({ wert: i, label: d }))} wert={f.dicke ?? null} onChange={(v) => setF({ ...f, dicke: v ?? undefined })} />)}
          {gruppe("Nadelgrösse", <ChipWahl label="Nadelgrösse" leer optionen={NADEL_STUFEN.map((s) => ({ wert: s.id, label: s.label }))} wert={f.nadel ?? null} onChange={(v) => setF({ ...f, nadel: v ?? undefined })} />)}
          <label className="flex min-h-12 cursor-pointer items-center gap-3">
            <span className="flex-1">
              <span className="block text-sm font-medium">Nur «Alles da»</span>
              <span className="block text-xs text-text-hinweis">Garn und Nadel aus deinem Material vorhanden</span>
            </span>
            <input type="checkbox" role="switch" className="size-5 accent-ink" checked={!!f.allesDa} onChange={(e) => setF({ ...f, allesDa: e.target.checked || undefined })} />
          </label>
          <label className="flex min-h-12 items-center gap-3">
            <span className="flex-1 text-sm font-medium">Sortieren</span>
            <select className="min-h-11 rounded-md bg-grau-100 px-3 text-sm" value={f.sort ?? "neu"} onChange={(e) => setF({ ...f, sort: e.target.value === "name" ? "name" : undefined })}>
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
      <button type="button" onClick={() => setOffen(true)} className="bg-white flex min-h-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg text-sm">
        <Icon name="plus" size={18} /> Neuer Ordner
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
        <p className="pb-2 text-sm font-medium">{titel}</p>
        <ul>
          {ordner.map((o) => (
            <li key={o.id}>
              <label className="bg-white flex min-h-12 cursor-pointer items-center gap-3 border-b border-grau-200">
                <Icon name="ordner" size={18} />
                <span className="flex-1">
                  <span className="block text-sm">{o.name}</span>
                  <span className="block text-xs text-text-hinweis">{o.patternIds.length} {o.patternIds.length === 1 ? "Pattern" : "Patterns"}</span>
                </span>
                <input type="checkbox" className="size-5 accent-ink" checked={wahl.has(o.id)} onChange={(e) => { const n = new Set(wahl); if (e.target.checked) n.add(o.id); else n.delete(o.id); setWahl(n); }} />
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
      {() => (
        <>
          <MenueEintrag icon="edit" href={`/patterns/${id}/bearbeiten`}>Bearbeiten</MenueEintrag>
          <LoeschenBestaetigen titel="Pattern löschen?" text={`«${titel}» wird gelöscht, auch aus allen Ordnern. Projekte, die damit gestartet wurden, behalten ihre Anleitung.`} aktion={() => patternLoeschen(id)} ziel="/patterns?tab=meine" />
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
          <LoeschenBestaetigen titel="Ordner löschen?" text={`«${name}» wird gelöscht. Die Patterns bleiben in «Meine Patterns».`} aktion={() => ordnerLoeschen(id)} ziel="/patterns?tab=meine" />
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
          <p className="py-4 text-sm text-text-sekundaer">
            Noch keine eigenen oder gemerkten Patterns. <Link href="/patterns" className="underline">Patterns entdecken</Link>
          </p>
        ) : (
          <ul>
            {alle.map((p) => (
              <li key={p.id}>
                <label className="bg-white flex min-h-12 cursor-pointer items-center gap-3 border-b border-grau-200">
                  <span className="flex-1 text-sm">{p.title}</span>
                  <input type="checkbox" className="size-5 accent-ink" checked={wahl.has(p.id)} onChange={(e) => { const n = new Set(wahl); if (e.target.checked) n.add(p.id); else n.delete(p.id); setWahl(n); }} />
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

