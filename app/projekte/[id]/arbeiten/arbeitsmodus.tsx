"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Balken, Button, Farbpunkt, Icon, IconKnopf } from "@/app/ui/bausteine";
import { FehlerText } from "@/app/material/teile";
import { abhaken, fortschritt, wiederholungFertig } from "@/lib/rechnen";
import type { Notiz, Projekt, StashYarn } from "@/lib/typen";
import { NotizKarte, NotizSheet, RundenZaehler, hauptAktion, useStand } from "../../teile";

/**
 * Arbeitsmodus (Lo-Fi «4 Arbeitsmodus»): nur der aktive Abschnitt gross, Wiederholungen und Rundenzähler, mit ‹ › zwischen
 * Abschnitten springen, «… fertig» hakt ab und rückt weiter. Der Bildschirm bleibt an (Wake Lock, wenn der Browser es kann).
 */
export default function Arbeitsmodus({ projekt, notizen, fotos, garne }: { projekt: Projekt; notizen: Notiz[]; fotos: Record<string, string>; garne: StashYarn[] }) {
  const { stand, setze, fehler, aktuell } = useStand(projekt);
  const abschnitte = projekt.sections;
  const [index, setIndex] = useState(aktuell?.index ?? Math.max(0, abschnitte.length - 1));
  const [notizenOffen, setNotizenOffen] = useState(false);
  const a = abschnitte[index];
  const s = a ? stand[a.id] : undefined;
  const w = a ? Math.max(1, a.repeats ?? 1) : 1;
  const anteil = fortschritt(abschnitte, stand);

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

  const fertig = () => {
    const neu = w > 1 ? wiederholungFertig(a, s) : abhaken(a, s, true);
    setze(a, neu);
    if (neu.done && index < abschnitte.length - 1) setIndex(index + 1);
  };

  return (
    <main className="flex min-h-dvh flex-col px-4 pb-6">
      <div className="flex items-center gap-2 pt-2">
        <IconKnopf icon="x" label="Arbeitsmodus beenden" href={`/projekte/${projekt.id}`} umrandet />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-text-hinweis">Arbeitsmodus</p>
          <p className="truncate font-semibold">{projekt.name}</p>
        </div>
        <span className="shrink-0 text-sm font-semibold whitespace-nowrap">{Math.round(anteil * 100)} %</span>
      </div>
      <div className="pt-3"><Balken anteil={anteil} label="Fortschritt" /></div>
      <div className="flex items-center justify-between pt-3 text-xs text-text-hinweis">
        <span>Abschnitt {index + 1} von {abschnitte.length}</span>
        <span className="flex gap-1" aria-hidden>
          {abschnitte.map((x, i) => (
            <span key={x.id} className={`size-1.5 rounded-full ${stand[x.id]?.done ? "bg-ink" : i === index ? "bg-grau-500" : "bg-grau-300"}`} />
          ))}
        </span>
      </div>

      <section aria-live="polite" className="mt-3 flex flex-1 flex-col gap-3 rounded-lg bg-grau-100 p-4">
        <p className="text-sm text-text-sekundaer">{a.title}{s?.done ? " – erledigt ✓" : ""}</p>
        <p className="text-2xl leading-8 font-semibold whitespace-pre-line">{a.text || a.title}</p>
        {garnHinweis.map(({ g, y }) => (
          <span key={g.id} className="flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1 text-xs">
            <Farbpunkt farbe={y?.colorHex ?? null} size={14} /> {g.label}{y ? ` – ${y.name}${y.colorName ? ` ${y.colorName}` : ""}` : ""}
          </span>
        ))}
        {w > 1 && (
          <div className="mt-auto">
            <div className="flex justify-between pb-1 text-sm">
              <span>{a.repeatLabel || "Wiederholung"}</span>
              <span className="font-semibold">{Math.min(w, (s?.repeatsDone ?? 0) + (s?.done ? 0 : 1))} von {w}</span>
            </div>
            <div className="flex gap-1" aria-hidden>
              {Array.from({ length: w }, (_, i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i < (s?.repeatsDone ?? 0) ? "bg-ink" : i === (s?.repeatsDone ?? 0) ? "bg-grau-500" : "bg-grau-300"}`} />
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between gap-2 pt-4">
        <RundenZaehler a={a} s={s} onChange={(n) => setze(a, n)} gross />
        <Button stil="sekundaer" className="min-h-10 rounded-full px-3 text-sm" onClick={() => setNotizenOffen(true)}>
          <Icon name="notiz" size={16} /> Notizen {eigeneNotizen.length || ""}
        </Button>
      </div>
      <FehlerText fehler={fehler} />

      <div className="flex items-center gap-2 pt-4">
        <IconKnopf icon="back" label="Vorheriger Abschnitt" onClick={() => setIndex(Math.max(0, index - 1))} umrandet />
        <Button className="flex-1" onClick={fertig} disabled={!!s?.done}>
          <Icon name="check" size={18} /> {s?.done ? "Erledigt" : hauptAktion(a, s)}
        </Button>
        <IconKnopf icon="weiter" label="Nächster Abschnitt" onClick={() => setIndex(Math.min(abschnitte.length - 1, index + 1))} umrandet />
      </div>
      <p className="pt-2 text-center text-xs text-text-hinweis">
        {index > 0 && `Vorher: ${abschnitte[index - 1].title}`}
        {index > 0 && index < abschnitte.length - 1 && "   "}
        {index < abschnitte.length - 1 && `Danach: ${abschnitte[index + 1].title}`}
      </p>

      {notizenOffen && (
        <NotizSheet projektId={projekt.id} abschnitt={a} unter={null} onClose={() => setNotizenOffen(false)}>
          <div className="pb-3">
            {eigeneNotizen.length === 0 && <p className="text-sm text-text-hinweis">Noch keine Notizen zu diesem Abschnitt.</p>}
            {eigeneNotizen.map((n) => <NotizKarte key={n.id} n={n} foto={n.photoPath ? fotos[n.photoPath] : undefined} />)}
          </div>
        </NotizSheet>
      )}
    </main>
  );
}
