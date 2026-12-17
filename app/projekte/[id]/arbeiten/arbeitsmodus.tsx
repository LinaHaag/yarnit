"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Balken, Button, Farbpunkt, Icon, IconKnopf } from "@/app/ui/bausteine";
import { FehlerText } from "@/app/material/teile";
import { abhaken, fortschritt, wiederholungFertig, zaehlen } from "@/lib/rechnen";
import { eintragFuer, rundenAnleitung, rundenName } from "@/lib/runden-anleitung";
import type { AbschnittStand, Notiz, Projekt, StashYarn } from "@/lib/typen";
import { Abschliessen, NotizKarte, NotizSheet, RundenZaehler, hauptAktion, useStand } from "../../teile";
import { Sheet } from "@/app/ui/interaktiv";

/**
 * Arbeitsmodus (Lo-Fi «4 Arbeitsmodus»): nur der aktive Abschnitt gross, Wiederholungen und Rundenzähler, mit ‹ › zwischen
 * Abschnitten springen, «… fertig» hakt ab und rückt weiter. Der Bildschirm bleibt an (Wake Lock, wenn der Browser es kann).
 */
export default function Arbeitsmodus({ projekt, notizen, fotos, garne }: { projekt: Projekt; notizen: Notiz[]; fotos: Record<string, string>; garne: StashYarn[] }) {
  const { stand, setze, fehler, aktuell } = useStand(projekt);
  const abschnitte = projekt.sections;
  const [index, setIndex] = useState(aktuell?.index ?? Math.max(0, abschnitte.length - 1));
  const [notizenOffen, setNotizenOffen] = useState(false);
  // Hinweis nach einer fertigen Wiederholung oder einem fertigen Abschnitt; am Ende Glückwunsch (Usability-Test P4-05).
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [geschafft, setGeschafft] = useState(false);
  const [abschliessen, setAbschliessen] = useState(false);
  useEffect(() => {
    if (!hinweis) return;
    const t = setTimeout(() => setHinweis(null), 5000);
    return () => clearTimeout(t);
  }, [hinweis]);
  const a = abschnitte[index];
  const s = a ? stand[a.id] : undefined;
  const w = a ? Math.max(1, a.repeats ?? 1) : 1;
  const anteil = fortschritt(abschnitte, stand);
  const [ganzerText, setGanzerText] = useState(false);
  const [abschnittVorher, setAbschnittVorher] = useState(index);
  if (abschnittVorher !== index) {
    setAbschnittVorher(index);
    setGanzerText(false);
  }
  // Anleitung der aktuellen Runde: der Zähler zählt fertige Runden, gearbeitet wird an der nächsten.
  const anleitung = useMemo(() => rundenAnleitung(a?.text ?? ""), [a?.text]);
  const name = rundenName(a?.text ?? "");
  // Abschnitte zählen oft weiter («Mitte: Rd 8–19»): Zähler 0 = erste Runde im Text.
  const nr = (anleitung.runden[0]?.von ?? 1) + (s?.round ?? 0);
  const zeile = s?.done ? null : eintragFuer(anleitung.runden, nr);
  // Hinweis vor der Runde nur in ihrer ersten Runde («Rd 10–11» → nur in Runde 10).
  const zuerst = zeile && nr === zeile.von ? zeile.vorher : null;
  const naechste = zeile && (!a?.rounds || (s?.round ?? 0) + 1 < a.rounds) ? eintragFuer(anleitung.runden, nr + 1) : null;

  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const holen = () => navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    holen();
    const sichtbar = () => document.visibilityState === "visible" && holen();
    document.addEventListener("visibilitychange", sichtbar);
    return () => {
      document.removeEventListener("visibilitychange", sichtbar);
      lock?.release().catch(() => {});
    };
  }, []);

  if (!a) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-base font-semibold">Dieses Projekt hat noch keine Anleitung.</p>
        <Link href={`/projekte/${projekt.id}/bearbeiten`} className="font-medium underline">Anleitung schreiben</Link>
        <Link href={`/projekte/${projekt.id}`} className="text-sm underline">Zurück zum Projekt</Link>
      </main>
    );
  }

  const garnHinweis = projekt.yarns
    .filter((g) => a.text.includes(g.label) || a.title.includes(g.label))
    .map((g) => ({ g, y: garne.find((x) => x.id === g.stashYarnId) }));
  const eigeneNotizen = notizen.filter((n) => n.sectionId === a.id);

  /** Stand setzen. Ist damit ein Abschnitt fertig, geht es automatisch zum nächsten offenen weiter. */
  const aendern = (neu: AbschnittStand) => {
    setze(a, neu);
    if (neu.done && !s?.done) {
      // Der nächste offene Abschnitt danach, sonst ein offener davor.
      const naechster = abschnitte.findIndex((x, i) => i > index && !stand[x.id]?.done);
      const offen = naechster >= 0 ? naechster : abschnitte.findIndex((x, i) => i < index && !stand[x.id]?.done);
      if (offen >= 0) {
        setIndex(offen);
        setHinweis(`${a.title} fertig – weiter mit ${abschnitte[offen].title}.`);
      } else setGeschafft(true);
    } else if ((neu.repeatsDone ?? 0) > (s?.repeatsDone ?? 0)) {
      setHinweis(`${a.repeatLabel || "Wiederholung"} ${neu.repeatsDone} fertig – weiter mit ${neu.repeatsDone! + 1} von ${w}.`);
    }
  };
  const fertig = () => aendern(w > 1 ? wiederholungFertig(a, s) : abhaken(a, s, true));
  // Schritt für Schritt: Hat der Abschnitt Runden im Text, geht der grosse Knopf eine Runde weiter; nach der letzten
  // ist die Wiederholung bzw. der Abschnitt fertig (wie «+» beim Zähler). Ganz abhaken bleibt als Option darunter.
  const schrittweise = !s?.done && !!a.rounds && anleitung.runden.length > 0;
  const letzteRunde = (s?.round ?? 0) + 1 >= (a.rounds ?? 0);
  const weiter = () => aendern(zaehlen(a, s, 1));
  const weiterText = letzteRunde ? (w > 1 ? hauptAktion(a, s) : `${a.title} fertig`) : `${name} ${nr} fertig, weiter`;

  return (
    // Hochformat: Bedienung als feste Leiste unten (Daumenzone). Querformat (Handy): links Anleitung, rechts Bedienung,
    // damit Zähler und «fertig» ohne Scrollen sichtbar bleiben (Usability-Test P4-03).
    <main className="flex min-h-dvh flex-col gap-3 px-5 landscape:max-lg:grid landscape:max-lg:grid-cols-[minmax(0,1fr)_300px] landscape:max-lg:content-start landscape:max-lg:gap-x-5 landscape:max-lg:pb-4">
      <div className="flex items-center gap-2 py-2 landscape:max-lg:col-span-2 landscape:max-lg:py-1">
        <IconKnopf icon="x" label="Arbeitsmodus beenden" href={`/projekte/${projekt.id}`} />
        <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">Arbeitsmodus</h1>
      </div>
      {hinweis && (
        <p role="status" className="landscape:max-lg:col-span-2 sticky top-2 z-30 flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-[13px] font-medium text-white shadow-tabbar">
          <Icon name="check" size={18} /> <span className="flex-1">{hinweis}</span>
        </p>
      )}
      <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-[15px] font-semibold">{projekt.name}</p>
          <span className="shrink-0 text-[15px] font-semibold whitespace-nowrap">{Math.round(anteil * 100)} %</span>
        </div>
        <Balken anteil={anteil} label="Fortschritt" />
        <p className="text-xs text-sand-800">Abschnitt {index + 1} von {abschnitte.length}</p>
      </div>

      {/* Nur das Nötige ansagen: die Anleitung der aktuellen Runde bzw. den Abschnitt, die Zahl sagt der Zähler (P4-06). */}
      <p className="sr-only" aria-live="polite">{zeile && !ganzerText ? `${a.title}, ${name} ${nr}: ${zeile.text}` : a.title}</p>
      <section aria-label={a.title} className="flex flex-1 flex-col gap-4 rounded-lg bg-white p-5">
        <p className="text-sm font-medium text-sand-800">{a.title}{s?.done ? ", erledigt" : ""}</p>
        {zeile && !ganzerText ? (
          <>
            {anleitung.einleitung && nr === anleitung.runden[0]?.von && <p className="text-[13px] text-sand-800 whitespace-pre-line">{anleitung.einleitung}</p>}
            <p className="text-[15px] font-semibold">
              {name} {nr}
              {zeile.bis > zeile.von && <span className="font-normal text-sand-800"> ({zeile.von}–{zeile.bis})</span>}
            </p>
            {zuerst && (
              <p className="rounded-md bg-gelb-100 px-3 py-2 text-[15px] whitespace-pre-line">
                <span className="font-semibold">Zuerst:</span> {zuerst}
              </p>
            )}
            <p className="font-display text-[30px] leading-9 font-bold tracking-tight whitespace-pre-line">{zeile.text}</p>
            {naechste && (
              <p className="text-[13px] text-sand-800 whitespace-pre-line">
                <span className="font-semibold">Danach, {name} {nr + 1}:</span>{" "}
                {naechste === zeile ? "gleich wie jetzt" : `${naechste.vorher ? `${naechste.vorher.replace(/\n/g, ", ")} → ` : ""}${naechste.text}`}
              </p>
            )}
          </>
        ) : ganzerText ? (
          <p className="text-[17px] leading-7 whitespace-pre-line">{a.text}</p>
        ) : (
          <p className="font-display text-[30px] leading-9 font-bold tracking-tight whitespace-pre-line">{a.text || a.title}</p>
        )}
        {anleitung.runden.length > 0 && (
          <button type="button" onClick={() => setGanzerText(!ganzerText)} className="w-fit cursor-pointer text-[13px] font-medium underline">
            {ganzerText ? `Nur ${name} ${nr} zeigen` : "Ganzen Abschnitt zeigen"}
          </button>
        )}
        {garnHinweis.map(({ g, y }) => (
          <span key={g.id} className="flex w-fit items-center gap-2 rounded-full bg-creme-50 py-1.5 pr-4 pl-1.5 text-[13px]">
            <Farbpunkt farbe={y?.colorHex ?? null} size={24} />
            <span className="text-sand-800">{g.label}</span>
            {y && <span className="font-semibold">{y.name}{y.colorName ? ` ${y.colorName}` : ""}</span>}
          </span>
        ))}
        {w > 1 && (
          <div className="mt-auto">
            <div className="flex justify-between pb-2 text-[13px]">
              <span className="text-sand-800">{a.repeatLabel || "Wiederholung"}</span>
              <span className="font-semibold">{Math.min(w, (s?.repeatsDone ?? 0) + (s?.done ? 0 : 1))} von {w}</span>
            </div>
            <div className="flex gap-1.5" aria-hidden>
              {Array.from({ length: w }, (_, i) => (
                <span key={i} className={`h-2 flex-1 rounded-full ${i < (s?.repeatsDone ?? 0) ? "bg-gelb-300" : "bg-sand-100"}`} />
              ))}
            </div>
          </div>
        )}
      </section>
      </div>

      <div className="flex flex-col gap-3 landscape:max-lg:sticky landscape:max-lg:top-2 landscape:max-lg:self-start">
      <button type="button" onClick={() => setNotizenOffen(true)} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-lg bg-white px-4 py-3 text-left hover:bg-sand-100">
        <span className="flex size-10 items-center justify-center rounded-full bg-salbei-300" aria-hidden><Icon name="notiz" size={20} /></span>
        <span className="flex-1 text-sm font-semibold">Notizen</span>
        {eigeneNotizen.length > 0 && <span className="text-[13px] text-sand-800">{eigeneNotizen.length}</span>}
        <Icon name="weiter" size={20} />
      </button>
      <p className="flex justify-between gap-3 text-xs text-sand-800">
        <span>{index > 0 && `Vorher: ${abschnitte[index - 1].title}`}</span>
        <span className="text-right">{index < abschnitte.length - 1 && `Danach: ${abschnitte[index + 1].title}`}</span>
      </p>
      <FehlerText fehler={fehler} />

      <div className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-2 bg-creme-50 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-tabbar niedrig:static niedrig:shadow-none landscape:max-lg:static landscape:max-lg:mx-0 landscape:max-lg:bg-transparent landscape:max-lg:p-0 landscape:max-lg:shadow-none">
      <div className="flex items-center justify-between gap-2 rounded-lg bg-white py-3 pr-3 pl-5">
        <RundenZaehler a={a} s={s} onChange={aendern} label={anleitung.runden.length ? "Fertig" : "Runde"} />
      </div>
      <div className="flex items-center gap-3">
        <IconKnopf icon="back" label="Vorheriger Abschnitt" onClick={() => setIndex(Math.max(0, index - 1))} />
        <Button className="flex-1" onClick={schrittweise ? weiter : fertig} disabled={!!s?.done}>
          {s?.done ? "Erledigt" : schrittweise ? weiterText : hauptAktion(a, s)}
        </Button>
        <IconKnopf icon="weiter" label="Nächster Abschnitt" onClick={() => setIndex(Math.min(abschnitte.length - 1, index + 1))} />
      </div>
      {schrittweise && (
        <button type="button" onClick={fertig} className="mx-auto w-fit cursor-pointer text-[13px] font-medium underline">
          {w > 1 ? `${a.repeatLabel || "Wiederholung"} ganz abhaken` : "Ganzen Abschnitt abhaken"}
        </button>
      )}
      </div>
      </div>

      <Sheet offen={geschafft} onClose={() => setGeschafft(false)} titel="Geschafft!">
        <p className="pb-4 text-sm text-sand-800">
          Herzlichen Glückwunsch, alle Abschnitte von «{projekt.name}» sind fertig. Schliesst du das Projekt ab, ziehst du das verbrauchte Garn von deinem Material ab.
        </p>
        <div className="flex flex-col gap-2">
          <Button onClick={() => { setGeschafft(false); setAbschliessen(true); }}>Projekt abschliessen</Button>
          <Button stil="text" onClick={() => setGeschafft(false)}>Später</Button>
        </div>
      </Sheet>
      {abschliessen && <Abschliessen projekt={projekt} garne={garne} offen onClose={() => setAbschliessen(false)} />}

      {notizenOffen && (
        <NotizSheet projektId={projekt.id} abschnitt={a} unter={null} onClose={() => setNotizenOffen(false)}>
          <div className="pb-3">
            {eigeneNotizen.length === 0 && <p className="text-sm text-sand-800">Noch keine Notizen zu diesem Abschnitt.</p>}
            {eigeneNotizen.map((n) => <NotizKarte key={n.id} n={n} foto={n.photoPath ? fotos[n.photoPath] : undefined} />)}
          </div>
        </NotizSheet>
      )}
    </main>
  );
}
