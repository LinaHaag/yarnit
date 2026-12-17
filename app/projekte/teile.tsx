"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Balken, Button, Farbpunkt, Icon, KnopfPfeil, Tag, buttonClass, eingabeClass } from "@/app/ui/bausteine";
import { Sheet, Stepper } from "@/app/ui/interaktiv";
import { FehlerText, LoeschenBestaetigen, Menue, MenueEintrag, useAktion } from "@/app/material/teile";
import { garnZuweisen, notizAnlegen, notizLoeschen, projektAbschliessen, projektLoeschen, projektWiederOeffnen, standSetzen } from "@/app/aktionen/projekte";
import { hochladen } from "@/lib/hochladen";
import { abhaken, abzugVorschlag, garnBezeichnung, aktuellerAbschnitt, erledigt, fortschritt, gramm, passendeGarne, wiederholungenSetzen, wiederholungFertig, zaehlen, zahl } from "@/lib/rechnen";
import type { Abschnitt, AbschnittStand, Notiz, PatternGarn, Projekt, StashYarn } from "@/lib/typen";

// ── Stand (Häkchen, Wiederholungen, Runden) ────────────────────────────────────────────────────────

/** Hält den Stand im Browser und speichert jede Änderung der Reihe nach (kein Überholen bei schnellem Zählen). */
export function useStand(projekt: Pick<Projekt, "id" | "state" | "sections">) {
  const [stand, setStandRoh] = useState<Record<string, AbschnittStand>>(projekt.state);
  const [fehler, setFehler] = useState<string | null>(null);
  const kette = useRef<Promise<unknown>>(Promise.resolve());
  const router = useRouter();
  const setze = (a: Abschnitt, neu: AbschnittStand) => {
    const alt = stand[a.id];
    setStandRoh((s) => ({ ...s, [a.id]: neu }));
    setFehler(null);
    kette.current = kette.current.then(async () => {
      const r = await standSetzen(projekt.id, a.id, neu);
      if (!r.ok) {
        setStandRoh((s) => ({ ...s, [a.id]: alt ?? {} }));
        setFehler(r.fehler);
      } else if (neu.done !== alt?.done) router.refresh();
    });
  };
  return { stand, setze, fehler, aktuell: aktuellerAbschnitt(projekt.sections, stand) };
}

const wdh = (a: Abschnitt) => Math.max(1, a.repeats ?? 1);
const wdhName = (a: Abschnitt) => a.repeatLabel || "Wiederholung";

/** Text des Hauptknopfs: «Square 4 fertig» oder «Krempe abhaken». */
export function hauptAktion(a: Abschnitt, s: AbschnittStand | undefined, fertig = "fertig") {
  return wdh(a) > 1 ? `${wdhName(a)} ${Math.min(wdh(a), (s?.repeatsDone ?? 0) + 1)} ${fertig}` : `${a.title} abhaken`;
}

/** Kleiner Rundenzähler (Home, Arbeitsmodus, aktueller Abschnitt). */
export function RundenZaehler({ a, s, onChange, gross = false, label = "Runde" }: { a: Abschnitt; s: AbschnittStand | undefined; onChange: (n: AbschnittStand) => void; gross?: boolean; label?: string }) {
  const runde = s?.round ?? 0;
  return (
    <div className={`flex items-center gap-3 ${gross ? "" : "text-sm"}`} role="group" aria-label="Rundenzähler">
      <span className="font-semibold">{label}</span>
      <button type="button" aria-label="Runde zurück" disabled={runde === 0} onClick={() => onChange(zaehlen(a, s, -1))} className={`flex ${gross ? "size-12" : "size-10"} cursor-pointer items-center justify-center rounded-full bg-creme-50 ring-1 ring-sand-100 ring-inset hover:bg-sand-100 disabled:opacity-40`}>
        <Icon name="minus" size={20} />
      </button>
      <output aria-live="polite" className={`min-w-10 text-center font-semibold tabular-nums ${gross ? "font-display text-3xl" : "text-[15px]"}`}>
        {runde}
        {a.rounds ? <span className="text-sm font-normal text-sand-800"> / {a.rounds}</span> : null}
      </output>
      <button type="button" aria-label="Runde weiter" onClick={() => onChange(zaehlen(a, s, 1))} className={`flex ${gross ? "size-14" : "size-10"} cursor-pointer items-center justify-center rounded-full bg-ink text-white hover:bg-ink-700`}>
        <Icon name="plus" size={gross ? 24 : 20} />
      </button>
    </div>
  );
}

// ── Projekt-Detail: Fortschritt, Du bist hier, Anleitung zum Abhaken ───────────────────────────────

export function ProjektAblauf({
  projekt,
  notizen,
  fotos,
  mitte,
  info,
}: {
  projekt: Projekt;
  notizen: Notiz[];
  fotos: Record<string, string>;
  /** Server-Inhalt zwischen «Du bist hier» und der Anleitung (Garn, Nadeln, Material, Original). */
  mitte: ReactNode;
  info: string | null;
}) {
  const { stand, setze, fehler, aktuell } = useStand(projekt);
  const [toast, setToast] = useState<{ text: string; a: Abschnitt; alt: AbschnittStand | undefined } | null>(null);
  const [notizFuer, setNotizFuer] = useState<Abschnitt | null>(null);
  const abschnitte = projekt.sections;
  const fertig = projekt.status === "fertig";
  const anteil = fortschritt(abschnitte, stand);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const aendern = (a: Abschnitt, neu: AbschnittStand) => {
    const alt = stand[a.id];
    setze(a, neu);
    if (neu.done && !alt?.done) {
      const naechster = abschnitte.find((x) => x.id !== a.id && !(x.id in stand ? stand[x.id].done : false));
      setToast({ text: `${a.title} erledigt${wdh(a) > 1 ? ` – alle ${wdh(a)} fertig` : ""}.${naechster ? ` Weiter mit ${naechster.title}.` : " Alles abgehakt!"}`, a, alt });
    }
  };

  return (
    <>
      {toast && (
        <div role="status" className="sticky top-2 z-30 mx-5 flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-[13px] font-medium text-white shadow-tabbar">
          <span className="flex-1">{toast.text}</span>
          <button type="button" className="min-h-9 cursor-pointer font-semibold underline" onClick={() => { setze(toast.a, toast.alt ?? {}); setToast(null); }}>
            Rückgängig
          </button>
        </div>
      )}

      {abschnitte.length > 0 && (
        <section aria-label="Fortschritt" className="mx-5 rounded-lg bg-white p-4">
          <div className="flex items-baseline justify-between pb-3">
            <span className="text-[15px] font-semibold">Fortschritt</span>
            <span className="font-display text-2xl font-semibold">{Math.round(anteil * 100)} %</span>
          </div>
          <Balken anteil={anteil} label="Fortschritt" />
          <p className="pt-3 text-xs text-sand-800">
            {erledigt(abschnitte, stand)} von {abschnitte.length} Abschnitten erledigt
            {/* Die Prozent zählen auch Wiederholungen: sagen, wo man darin steht (Usability-Test P4-07). */}
            {(() => {
              const jetzt = aktuellerAbschnitt(abschnitte, stand);
              const w = Math.max(1, jetzt?.abschnitt.repeats ?? 1);
              return jetzt && w > 1 ? `, jetzt ${jetzt.abschnitt.title}: ${jetzt.abschnitt.repeatLabel || "Wiederholung"} ${Math.min(w, (stand[jetzt.abschnitt.id]?.repeatsDone ?? 0) + 1)} von ${w}` : "";
            })()}
          </p>
        </section>
      )}

      {!fertig && aktuell && (
        <section aria-labelledby="hier" className="mx-5 mt-3 flex flex-col gap-2 rounded-lg border-2 border-gelb-300 bg-white p-4">
          <span><Tag dunkel>Du bist hier</Tag></span>
          <h2 id="hier" className="font-display text-2xl leading-7 font-semibold">{aktuell.abschnitt.title}</h2>
          {wdh(aktuell.abschnitt) > 1 && (
            <p className="text-[13px] text-sand-800">
              {wdhName(aktuell.abschnitt)} {Math.min(wdh(aktuell.abschnitt), (stand[aktuell.abschnitt.id]?.repeatsDone ?? 0) + 1)} von {wdh(aktuell.abschnitt)}
            </p>
          )}
          {aktuell.naechster && (
            <div className="mt-1 rounded-md bg-creme-50 px-3 py-3">
              <p className="text-xs text-sand-800">Als Nächstes</p>
              <p className="line-clamp-2 pt-0.5 text-[13px] font-medium">{aktuell.naechster.title}{aktuell.naechster.text ? ` – ${aktuell.naechster.text}` : ""}</p>
            </div>
          )}
          <div className="flex flex-col gap-2 pt-3">
            <Link href={`/projekte/${projekt.id}/arbeiten`} className={buttonClass("primaer", "w-full pr-2")}>
              <span className="flex-1 text-center">Arbeitsmodus starten</span>
              <KnopfPfeil />
            </Link>
            <a href={`#abschnitt-${aktuell.abschnitt.id}`} className="flex min-h-11 items-center justify-center text-sm font-medium underline underline-offset-4">Zur Stelle in der Anleitung</a>
          </div>
        </section>
      )}

      {mitte}

      <section aria-labelledby="anleitung" className="flex flex-col gap-3 px-5 pt-5">
        <h2 id="anleitung" className="font-display text-[19px] leading-6 font-semibold">{abschnitte.length ? "Anleitung zum Abhaken" : "Anleitung"}</h2>
        {info && (
          <div className="flex gap-3 rounded-lg bg-sand-100 p-4">
            <Icon name="info" size={20} />
            <div>
              <p className="pb-1 text-[13px] font-semibold">Abkürzungen und Hinweise</p>
              <p className="text-[13px] leading-[18px] whitespace-pre-line text-sand-800">{info}</p>
            </div>
          </div>
        )}
        {abschnitte.length === 0 && (
          <p className="text-sm text-sand-800">
            Noch keine Anleitung. Schreib sie selbst, dann kannst du Abschnitte abhaken und siehst deinen Fortschritt.{" "}
            <Link href={`/projekte/${projekt.id}/bearbeiten`} className="font-medium underline">Anleitung schreiben</Link>
          </p>
        )}
        <FehlerText fehler={fehler} />
        <ol className="flex flex-col gap-3">
          {abschnitte.map((a) => {
            const s = stand[a.id];
            const hier = aktuell?.abschnitt.id === a.id && !fertig;
            const eigene = notizen.filter((n) => n.sectionId === a.id);
            return (
              <li key={a.id} id={`abschnitt-${a.id}`} className={`scroll-mt-20 rounded-lg bg-white p-4 ${hier ? "border-2 border-gelb-300" : ""}`}>
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={!!s?.done}
                    aria-label={`${a.title} ${s?.done ? "nicht mehr abgehakt" : "abhaken"}`}
                    disabled={fertig}
                    onClick={() => aendern(a, abhaken(a, s, !s?.done))}
                    className="-m-2 flex size-11 shrink-0 cursor-pointer items-center justify-center"
                  >
                    <span className={`flex size-7 items-center justify-center rounded-full border-2 ${s?.done ? "border-ink bg-ink text-white" : hier ? "border-sand-100 border-t-gelb-300 border-r-gelb-300" : "border-sand-600"}`}>
                      {s?.done && <Icon name="check" size={16} />}
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="flex-1 text-[15px] font-semibold">{a.title}</h3>
                      {wdh(a) > 1 && <Tag>{wdh(a)}×</Tag>}
                    </div>
                    {a.text && <p className={`pt-2 text-[13px] leading-[18px] whitespace-pre-line ${s?.done ? "text-sand-800" : ""}`}>{a.text}</p>}
                    {hier && wdh(a) > 1 && (
                      <div className="mt-3 flex items-center justify-between rounded-md bg-creme-50 py-2 pr-2 pl-4">
                        <span className="text-[13px] font-medium">{wdhName(a)} fertig</span>
                        <Stepper label={`${wdhName(a)} fertig`} wert={s?.repeatsDone ?? 0} min={0} max={wdh(a)} onChange={(n) => aendern(a, wiederholungenSetzen(a, s, n))} einheit={`von ${wdh(a)}`} />
                      </div>
                    )}
                    {hier && (a.rounds || (s?.round ?? 0) > 0) && (
                      <div className="mt-3">
                        <RundenZaehler a={a} s={s} onChange={(n) => aendern(a, n)} />
                      </div>
                    )}
                    {eigene.map((n) => (
                      <NotizKarte key={n.id} n={n} foto={n.photoPath ? fotos[n.photoPath] : undefined} />
                    ))}
                    {!fertig && (
                      <button type="button" onClick={() => setNotizFuer(a)} className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                        <Icon name="plus" size={20} /> Notiz
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <NotizenOhneAbschnitt projekt={projekt} notizen={notizen.filter((n) => !n.sectionId || !abschnitte.some((a) => a.id === n.sectionId))} fotos={fotos} />
      </section>

      {!fertig && aktuell && (
        <div className="sticky bottom-0 z-10 mt-4 -mb-[100px] bg-creme-50 px-5 pt-3 pb-[112px] niedrig:static niedrig:mb-0 niedrig:pb-3">
          <Button
            className="w-full"
            onClick={() => aendern(aktuell.abschnitt, wdh(aktuell.abschnitt) > 1 ? wiederholungFertig(aktuell.abschnitt, stand[aktuell.abschnitt.id]) : abhaken(aktuell.abschnitt, stand[aktuell.abschnitt.id], true))}
          >
            {hauptAktion(aktuell.abschnitt, stand[aktuell.abschnitt.id], "abhaken")}
          </Button>
        </div>
      )}
      {notizFuer && <NotizSheet projektId={projekt.id} abschnitt={notizFuer} unter={wdh(notizFuer) > 1 ? `${wdhName(notizFuer)} ${Math.min(wdh(notizFuer), (stand[notizFuer.id]?.repeatsDone ?? 0) + 1)} von ${wdh(notizFuer)}` : null} onClose={() => setNotizFuer(null)} />}
    </>
  );
}

function NotizenOhneAbschnitt({ projekt, notizen, fotos }: { projekt: Projekt; notizen: Notiz[]; fotos: Record<string, string> }) {
  const [offen, setOffen] = useState(false);
  if (projekt.sections.length && !notizen.length) return null;
  return (
    <div className="flex flex-col gap-1 pt-2">
      <h3 className="text-[15px] font-semibold">Notizen zum Projekt</h3>
      {notizen.map((n) => (
        <NotizKarte key={n.id} n={n} foto={n.photoPath ? fotos[n.photoPath] : undefined} />
      ))}
      {projekt.status !== "fertig" && (
        <button type="button" onClick={() => setOffen(true)} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
          <Icon name="plus" size={14} /> Notiz
        </button>
      )}
      {offen && <NotizSheet projektId={projekt.id} abschnitt={null} unter={null} onClose={() => setOffen(false)} />}
    </div>
  );
}

const datum = (iso: string) => {
  const d = new Date(iso);
  const tage = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (tage < 1 && new Date().getDate() === d.getDate()) return "Heute";
  if (tage < 2) return "Gestern";
  return new Intl.DateTimeFormat("de-CH", { day: "numeric", month: "short" }).format(d);
};

export function NotizKarte({ n, foto }: { n: Notiz; foto?: string }) {
  const router = useRouter();
  const { ausfuehren } = useAktion();
  return (
    <div className="mt-3 flex items-start gap-3 rounded-md bg-creme-50 px-4 py-3">
      <Icon name="notiz" size={20} className="shrink-0" />
      <div className="min-w-0 flex-1">
        {foto && (
          <a href={foto} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link */}
            <img src={foto} alt="Foto zur Notiz" className="mb-1 max-h-40 rounded-sm object-cover" />
          </a>
        )}
        {n.text && <p className="text-[13px] font-medium whitespace-pre-line">{n.text}</p>}
        <p className="text-xs text-sand-800">{datum(n.createdAt)}</p>
      </div>
      <button type="button" aria-label="Notiz löschen" onClick={() => ausfuehren(() => notizLoeschen(n.id), () => router.refresh())} className="-m-2 flex size-10 cursor-pointer items-center justify-center text-sand-800">
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}

/** Sheet «Notiz zu …» mit Foto anhängen. */
export function NotizSheet({ projektId, abschnitt, unter, onClose, children }: { projektId: string; abschnitt: Abschnitt | null; unter: string | null; onClose: () => void; children?: ReactNode }) {
  const [text, setText] = useState("");
  const [foto, setFoto] = useState<{ pfad: string; url: string | null } | null>(null);
  const [laedt, setLaedt] = useState(false);
  const router = useRouter();
  const { laeuft, fehler, ausfuehren, setFehler } = useAktion();
  return (
    <Sheet
      offen
      onClose={onClose}
      titel={abschnitt ? `Notiz zu ${abschnitt.title}` : "Notiz zum Projekt"}
      fuss={
        <Button className="w-full" laedt={laeuft || laedt} onClick={() => ausfuehren(() => notizAnlegen(projektId, abschnitt?.id ?? null, text, foto?.pfad ?? null), () => { setText(""); setFoto(null); router.refresh(); if (!children) onClose(); })}>
          Speichern
        </Button>
      }
    >
      {unter && <p className="pb-2 text-sm text-sand-800">{abschnitt?.title} – {unter}</p>}
      {children}
      <label htmlFor="notiz-text" className="sr-only">Notiz</label>
      <textarea id="notiz-text" className={`${eingabeClass()} min-h-28 py-2`} value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. Garn B straffer halten, sonst wellt sich das Square." />
      <div className="flex items-center gap-3 pt-3">
        <label className={buttonClass("sekundaer", "min-h-10 rounded-full px-4 text-sm has-[:focus-visible]:outline-2")}>
          <Icon name="kamera" size={16} /> {laedt ? "Lädt …" : foto ? "Foto ersetzen" : "Foto anhängen"}
          <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setLaedt(true);
            try {
              const h = await hochladen(f, "notiz");
              setFoto({ pfad: h.pfad, url: h.url });
            } catch (err) {
              setFehler((err as Error).message);
            } finally {
              setLaedt(false);
            }
          }} />
        </label>
        {foto?.url && (
          // eslint-disable-next-line @next/next/no-img-element -- signierter Link
          <img src={foto.url} alt="Angehängtes Foto" className="size-12 rounded-sm object-cover" />
        )}
      </div>
      <p className="pt-3 text-xs text-sand-800">Die Notiz steht direkt unter dem Abschnitt in der Anleitung – so siehst du sie beim nächsten Mal.</p>
      <FehlerText fehler={fehler} />
    </Sheet>
  );
}

// ── Garn wählen ────────────────────────────────────────────────────────────────────────────────────

/** Liste zum Wählen eines eigenen Garns: Vorschläge (gleiche Dicke, reicht), passt aber zu wenig, weitere. */
export function GarnWahlListe({ bedarf, garne, gewaehlt, onWahl }: { bedarf: Pick<PatternGarn, "weightClass" | "meters">; garne: StashYarn[]; gewaehlt: string | null; onWahl: (id: string | null) => void }) {
  const [q, setQ] = useState("");
  const such = (y: StashYarn) => !q || `${y.brand} ${y.name} ${y.colorName ?? ""}`.toLowerCase().includes(q.toLowerCase());
  const treffer = passendeGarne(bedarf, garne).filter((t) => such(t.yarn));
  const reicht = treffer.filter((t) => t.menge !== "zu-wenig");
  const wenig = treffer.filter((t) => t.menge === "zu-wenig");
  const ids = new Set(treffer.map((t) => t.yarn.id));
  const weitere = garne.filter((y) => !ids.has(y.id) && such(y));
  const zeile = (y: StashYarn, rechts: ReactNode) => (
    <li key={y.id}>
      <button type="button" aria-pressed={gewaehlt === y.id} onClick={() => onWahl(gewaehlt === y.id ? null : y.id)} className={`flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg bg-creme-50 px-3 text-left ${gewaehlt === y.id ? "border-2 border-ink" : ""}`}>
        <Farbpunkt farbe={y.colorHex} size={20} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{y.name}{y.colorName ? ` – ${y.colorName}` : ""}</span>
          <span className="flex gap-1 text-xs text-sand-800">
            {y.grams != null && <span>{gramm(y.grams * y.skeins)}</span>}
            {y.meters != null && <span>{zahl(y.meters * y.skeins, 0)} m</span>}
          </span>
        </span>
        {rechts}
      </button>
    </li>
  );
  const titel = (t: string, n: number) => (
    <p className="flex justify-between pt-3 pb-1 text-sm font-semibold"><span>{t}</span><span className="font-normal text-sand-800">{n}</span></p>
  );
  return (
    <div>
      <label htmlFor="garn-wahl-suche" className="sr-only">Garn suchen</label>
      <input id="garn-wahl-suche" className={eingabeClass()} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Garn suchen" />
      {garne.length === 0 && <p className="py-4 text-sm text-sand-800">Noch kein Garn im Material. <Link href="/scan" className="underline">Garn scannen</Link></p>}
      {reicht.length > 0 && <>{titel(bedarf.meters ? "Vorschläge – gleiche Dicke, reicht" : "Vorschläge – gleiche Dicke", reicht.length)}<ul className="flex flex-col gap-2">{reicht.map((t) => zeile(t.yarn, t.menge === "reicht" ? <Tag dunkel>Reicht</Tag> : null))}</ul></>}
      {wenig.length > 0 && <>{titel("Passt, aber zu wenig", wenig.length)}<ul className="flex flex-col gap-2">{wenig.map((t) => zeile(t.yarn, <Tag umrandet>fehlen ~{t.fehltGramm ? `${zahl(t.fehltGramm, 0)} g` : `${zahl(t.fehltMeter, 0)} m`}</Tag>))}</ul></>}
      {weitere.length > 0 && <>{titel("Weitere Garne", weitere.length)}<ul className="flex flex-col gap-2">{weitere.map((y) => zeile(y, bedarf.weightClass != null ? <Tag umrandet>andere Dicke</Tag> : null))}</ul></>}
      {bedarf.meters ? <p className="pt-3 text-xs text-sand-800">«Reicht» und «fehlen» sind geschätzt aus der Lauflänge.</p> : null}
    </div>
  );
}

/** «Garn tauschen» im Projekt-Detail. */
export function GarnTauschen({ projektId, garn, garne }: { projektId: string; garn: PatternGarn & { stashYarnId: string | null }; garne: StashYarn[] }) {
  const [offen, setOffen] = useState(false);
  const [wahl, setWahl] = useState(garn.stashYarnId);
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <button type="button" onClick={() => setOffen(true)} className="flex min-h-9 cursor-pointer items-center text-xs font-medium text-sand-800 underline-offset-2 hover:underline">
        {garn.stashYarnId ? "Garn tauschen" : "Garn wählen"}
      </button>
      <Sheet offen={offen} onClose={() => setOffen(false)} titel={`${garn.label}${garnBezeichnung(garn) ? ` – ${garnBezeichnung(garn)}` : ""}`} fuss={<Button className="w-full" laedt={laeuft} onClick={() => ausfuehren(() => garnZuweisen(projektId, garn.id, wahl), () => { setOffen(false); router.refresh(); })}>Übernehmen</Button>}>
        <GarnWahlListe bedarf={garn} garne={garne} gewaehlt={wahl} onWahl={setWahl} />
        <FehlerText fehler={fehler} />
      </Sheet>
    </>
  );
}

// ── Abschliessen, Menü ─────────────────────────────────────────────────────────────────────────────

/** Abschliessen mit Rückfrage: Garnmenge abziehen? Vorschlag aus dem Bedarf im Pattern, änderbar. */
export function Abschliessen({ projekt, garne, offen, onClose }: { projekt: Projekt; garne: StashYarn[]; offen: boolean; onClose: () => void }) {
  const zugewiesen = projekt.yarns.flatMap((g) => {
    const y = garne.find((x) => x.id === g.stashYarnId);
    return y ? [{ g, y }] : [];
  });
  const [abzug, setAbzug] = useState<Record<string, number>>(() => Object.fromEntries(zugewiesen.map(({ g, y }) => [y.id, abzugVorschlag(g.grams, g.meters, y)])));
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  const fertig = (mit: boolean) =>
    ausfuehren(() => projektAbschliessen(projekt.id, mit ? Object.entries(abzug).map(([stashYarnId, knaeuel]) => ({ stashYarnId, knaeuel })) : []), () => { onClose(); router.refresh(); });
  return (
    <Sheet
      offen={offen}
      onClose={onClose}
      titel="Projekt abschliessen"
      fuss={
        <div className="flex flex-col gap-1">
          {zugewiesen.length > 0 && <Button className="w-full" laedt={laeuft} onClick={() => fertig(true)}>Abschliessen und Garn abziehen</Button>}
          <Button stil={zugewiesen.length ? "text" : "primaer"} className="w-full" laedt={laeuft && !zugewiesen.length} onClick={() => fertig(false)}>
            {zugewiesen.length ? "Ohne Abziehen abschliessen" : "Abschliessen"}
          </Button>
        </div>
      }
    >
      {zugewiesen.length ? (
        <>
          <p className="pb-3 text-sm text-sand-800">Sollen wir das verbrauchte Garn von deinem Material abziehen? Der Vorschlag kommt aus dem Pattern – passe ihn an, wenn du mehr oder weniger gebraucht hast.</p>
          <ul>
            {zugewiesen.map(({ g, y }) => (
              <li key={y.id} className="flex min-h-14 items-center gap-3 rounded-lg bg-creme-50 px-3">
                <Farbpunkt farbe={y.colorHex} size={20} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{y.name}{y.colorName ? ` – ${y.colorName}` : ""}</span>
                  <span className="block text-xs text-sand-800">{g.label} · du hast {zahl(y.skeins, 1)} Knäuel</span>
                </span>
                <Stepper label={`Knäuel ${y.name} abziehen`} wert={abzug[y.id] ?? 0} min={0} max={y.skeins} schritt={0.5} onChange={(n) => setAbzug({ ...abzug, [y.id]: n })} />
              </li>
            ))}
          </ul>
          <p className="pt-2 text-xs text-sand-800">Angaben in Knäuel. Du kannst die Menge später im Garnprofil korrigieren.</p>
        </>
      ) : (
        <p className="text-sm text-sand-800">Diesem Projekt ist kein Garn aus deinem Material zugewiesen, darum ziehen wir nichts ab.</p>
      )}
      <FehlerText fehler={fehler} />
    </Sheet>
  );
}

export function ProjektMenue({ projekt, garne }: { projekt: Projekt; garne: StashYarn[] }) {
  const [abschliessen, setAbschliessen] = useState(false);
  const router = useRouter();
  const { ausfuehren, fehler } = useAktion();
  return (
    <>
      <Menue>
        {(zu) => (
          <>
            <MenueEintrag icon="edit" href={`/projekte/${projekt.id}/bearbeiten`} onClick={zu}>Projekt und Anleitung bearbeiten</MenueEintrag>
            {projekt.status === "laufend" ? (
              <MenueEintrag icon="flagge" onClick={() => { zu(); setAbschliessen(true); }}>Projekt abschliessen</MenueEintrag>
            ) : (
              <MenueEintrag icon="zurueck" onClick={() => { zu(); ausfuehren(() => projektWiederOeffnen(projekt.id), () => router.refresh()); }}>Wieder öffnen</MenueEintrag>
            )}
            <LoeschenBestaetigen titel="Projekt löschen?" text={`«${projekt.name}» mit Fortschritt und Notizen wird gelöscht. Dein Garn und das Pattern bleiben.`} aktion={() => projektLoeschen(projekt.id)} ziel="/projekte" />
          </>
        )}
      </Menue>
      <FehlerText fehler={fehler} />
      {abschliessen && <Abschliessen projekt={projekt} garne={garne} offen onClose={() => setAbschliessen(false)} />}
    </>
  );
}

