"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { ENTWURF_PATTERN_NEU, entwurfLesen } from "@/lib/entwurf";
import { Button, Hinweis, Icon, IconKnopf, Spinner, Tag, buttonClass } from "@/app/ui/bausteine";
import { FehlerText } from "@/app/material/teile";
import { patternSpeichern } from "@/app/aktionen/patterns";
import { hochladen, verkleinern } from "@/lib/hochladen";
import type { PatternEingabe } from "@/lib/typen";
import { LEERES_PATTERN, PatternEditor } from "../editor";

type Entwurf = Partial<PatternEingabe> & { nichtLesbar?: string };
type Schritt =
  | { art: "start" }
  | { art: "fotos" }
  | { art: "text" }
  | { art: "lesen"; quelle: string }
  | { art: "nicht-lesbar"; text: string; entwurf: Entwurf }
  | { art: "ergebnis"; entwurf: Entwurf; hinweis?: string; bildUrl?: string | null };

const istLink = (t: string) => /^https?:\/\/\S+\.\S+/i.test(t.trim());

/**
 * Pattern erfassen (Lo-Fi «02 Pattern erfassen»). Ohne KI: PDF-Text bzw. Video-Beschreibung wird zur Anleitung,
 * Fotos werden nur angehängt. Alles andere ergänzt man im Schritt «Ergebnis».
 */
export default function PatternErfassen() {
  // Erst im Browser zeigen: nur dort liegt ein Entwurf von vorhin (sonst passt der Server-HTML nicht).
  const imBrowser = useSyncExternalStore(nichts, () => true, () => false);
  return imBrowser ? <Erfassen /> : <main className="min-h-dvh" />;
}
const nichts = () => () => {};

function Erfassen() {
  const router = useRouter();
  const [schritt, setSchritt] = useState<Schritt>(() => {
    const alt = entwurfLesen<{ entwurf: Entwurf; bildUrl: string | null }>(ENTWURF_PATTERN_NEU);
    return alt ? { art: "ergebnis", entwurf: alt.entwurf, hinweis: "Dein Entwurf von vorhin ist wieder da. Speichere ihn oder verwirf ihn mit «Zurück».", bildUrl: alt.bildUrl } : { art: "start" };
  });
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  const [fotos, setFotos] = useState<{ blob: Blob; url: string }[]>([]);
  const [ablage, setAblage] = useState<string | null>(null);
  const lauf = useRef(0);

  const zuEditor = (entwurf: Entwurf, hinweis?: string, bildUrl?: string | null) => setSchritt({ art: "ergebnis", entwurf, hinweis, bildUrl });

  async function lesen(body: object, quelle: string) {
    const id = ++lauf.current;
    setFehler(null);
    setSchritt({ art: "lesen", quelle });
    const res = await fetch("/api/patterns/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (id !== lauf.current) return;
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setSchritt({ art: "nicht-lesbar", text: data.error ?? "Lesen hat nicht geklappt.", entwurf: "link" in body ? { sourceKind: "link", sourceUrl: String((body as { link: string }).link) } : {} });
      return;
    }
    const e = data.entwurf as Entwurf;
    if (e.nichtLesbar) setSchritt({ art: "nicht-lesbar", text: e.nichtLesbar, entwurf: e });
    else zuEditor(e, hinweisZumEntwurf(e), typeof data.bildUrl === "string" ? data.bildUrl : null);
  }

  async function pdfGewaehlt(f: File) {
    if (f.type !== "application/pdf") return setFehler("Bitte wähle eine PDF-Datei.");
    setFehler(null);
    setSchritt({ art: "lesen", quelle: f.name });
    try {
      const h = await hochladen(f, "pattern");
      await lesen({ pdfPfad: h.pfad, name: f.name }, f.name);
    } catch (err) {
      setFehler((err as Error).message);
      setSchritt({ art: "start" });
    }
  }

  async function fotosHochladen() {
    setSchritt({ art: "lesen", quelle: `${fotos.length} Seiten` });
    try {
      const pfade: string[] = [];
      for (const [i, f] of fotos.entries()) pfade.push((await hochladen(f.blob, "pattern", `seite-${i + 1}.jpg`)).pfad);
      zuEditor({ sourceKind: "fotos", sourcePhotos: pfade, sourceMeta: { seiten: pfade.length } }, "Die Fotos sind als Original angehängt. Name, Garn, Nadeln und Anleitung erfasst du hier von Hand.");
    } catch (err) {
      setFehler((err as Error).message);
      setSchritt({ art: "fotos" });
    }
  }

  const pdfKnopf = (stil: "primaer" | "sekundaer" | "kachel") => (
    <label className={stil === "kachel" ? "flex min-h-32 flex-1 cursor-pointer flex-col items-start justify-end gap-1 rounded-lg bg-white p-4 text-left hover:bg-sand-100 has-[:focus-visible]:outline-2" : buttonClass(stil, "w-full has-[:focus-visible]:outline-2")}>
      {stil === "kachel" ? (
        <>
          <span className="mb-auto flex size-10 items-center justify-center rounded-full bg-pink-300" aria-hidden><Icon name="upload" size={20} /></span>
          <span className="pt-3 text-sm font-semibold">PDF hochladen</span>
          <span className="text-xs text-sand-800">Datei vom Gerät</span>
        </>
      ) : (
        "PDF hochladen"
      )}
      <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pdfGewaehlt(f); }} />
    </label>
  );
  const fotoInput = (
    <input
      type="file"
      accept="image/*"
      capture="environment"
      multiple
      className="sr-only"
      onChange={async (e) => {
        const dateien = [...(e.target.files ?? [])];
        e.target.value = "";
        const neu: { blob: Blob; url: string }[] = [];
        for (const d of dateien.slice(0, 30 - fotos.length)) {
          try {
            const blob = await verkleinern(d);
            neu.push({ blob, url: URL.createObjectURL(blob) });
          } catch {
            setFehler("Ein Foto konnte nicht geöffnet werden.");
          }
        }
        setFotos((f) => [...f, ...neu]);
        setSchritt({ art: "fotos" });
      }}
    />
  );

  switch (schritt.art) {
    case "start":
      return (
        <main className="flex min-h-dvh flex-col">
          <div className="flex items-center gap-2 px-5 py-2">
            <IconKnopf icon="back" label="Zurück" onClick={() => router.back()} />
            <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">Pattern erfassen</h1>
          </div>
          <div className="flex flex-1 flex-col gap-3 px-5 pt-2">
            <p className="text-[13px] font-medium">YouTube, PDF oder Webseite</p>
            <form
              className="flex items-center gap-2 rounded-lg bg-white py-1 pr-1 pl-4 focus-within:ring-2 focus-within:ring-ink"
              onSubmit={(e) => {
                e.preventDefault();
                if (!istLink(link)) return setFehler("Bitte füge einen vollständigen Link ein (mit https://).");
                lesen({ link: link.trim() }, link.trim());
              }}
            >
              <Icon name="link" size={20} />
              <label htmlFor="pattern-link" className="sr-only">Link einfügen</label>
              <input id="pattern-link" type="url" inputMode="url" value={link} onChange={(e) => { setLink(e.target.value); setFehler(null); }} placeholder="Link einfügen" className="min-h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-sand-700" />
              <Button type="submit" stil="text" className="min-h-11 shrink-0 px-4 text-sm font-medium">
                Einfügen
              </Button>
            </form>
            {ablage ? (
              <button type="button" onClick={() => lesen({ link: ablage }, ablage)} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-lg bg-white px-4 py-3 text-left hover:bg-sand-100">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-pink-300" aria-hidden><Icon name={/youtu/.test(ablage) ? "video" : "link"} size={20} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{ablage.replace(/^https?:\/\/(www\.)?/, "")}</span>
                  <span className="block text-xs text-sand-800">Aus Zwischenablage</span>
                </span>
                <Tag dunkel>Pattern</Tag>
                <Icon name="weiter" size={20} />
              </button>
            ) : (
              <Button
                stil="text"
                className="self-start px-0 text-sm"
                onClick={async () => {
                  const t = await navigator.clipboard?.readText?.().catch(() => "");
                  if (t && istLink(t)) setAblage(t.trim());
                  else setFehler("In der Zwischenablage ist kein Link.");
                }}
              >
                <Icon name="ablage" size={16} /> Link aus Zwischenablage
              </Button>
            )}
            <div className="flex items-center gap-3 py-1 text-xs text-sand-800" aria-hidden>
              <span className="h-px flex-1 bg-sand-100" /> oder <span className="h-px flex-1 bg-sand-100" />
            </div>
            <div className="flex gap-3">
              <label className="flex min-h-32 flex-1 cursor-pointer flex-col items-start justify-end gap-1 rounded-lg bg-white p-4 text-left hover:bg-sand-100 has-[:focus-visible]:outline-2">
                <span className="mb-auto flex size-10 items-center justify-center rounded-full bg-blau-300" aria-hidden><Icon name="kamera" size={20} /></span>
                <span className="pt-3 text-sm font-semibold">Anleitung scannen</span>
                <span className="text-xs text-sand-800">Seiten fotografieren</span>
                {fotoInput}
              </label>
              {pdfKnopf("kachel")}
            </div>
            <FehlerText fehler={fehler} />
            <div className="mt-auto flex flex-col gap-2 pb-6">
              <Hinweis>Füge einen Link oder ein PDF ein, scanne die Anleitung, füge kopierten Text ein oder erfasse das Pattern manuell.</Hinweis>
              <Button stil="sekundaer" className="w-full" onClick={() => { setFehler(null); setSchritt({ art: "text" }); }}>
                <Icon name="ablage" size={18} /> Text einfügen
              </Button>
              <Button stil="text" className="w-full" onClick={() => zuEditor({})}>
                Manuell erfassen
              </Button>
            </div>
          </div>
        </main>
      );

    case "text":
      return (
        <main className="flex min-h-dvh flex-col">
          <div className="flex items-center gap-2 px-5 py-2">
            <IconKnopf icon="back" label="Zurück" onClick={() => setSchritt({ art: "start" })} />
            <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">Text einfügen</h1>
          </div>
          <form
            className="flex flex-1 flex-col gap-3 px-5 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim().length < 20) return setFehler("Füge die Anleitung ein, zum Beispiel aus einer Video-Beschreibung oder einer E-Mail.");
              lesen({ text }, "Eingefügter Text");
            }}
          >
            <label htmlFor="pattern-text" className="text-[13px] font-medium">Anleitung als Text</label>
            <textarea
              id="pattern-text"
              value={text}
              onChange={(e) => { setText(e.target.value); setFehler(null); }}
              rows={14}
              aria-describedby="pattern-text-hilfe"
              aria-invalid={fehler ? true : undefined}
              placeholder={"Zum Beispiel:\nMaterial: 2 Knäuel Merino, Nadel 4 mm\nRunde 1: …"}
              className="min-h-64 w-full rounded-lg bg-white p-4 text-[15px] outline-none placeholder:text-sand-700 focus:ring-2 focus:ring-ink"
            />
            <p id="pattern-text-hilfe" className="text-xs text-sand-800">Kopiere die Anleitung aus einer Video-Beschreibung, einer E-Mail oder einer Notiz. Die App sucht darin Garne, Nadeln und Abschnitte, du prüfst danach alles.</p>
            <FehlerText fehler={fehler} />
            <div className="mt-auto flex flex-col gap-2 pb-6">
              <Button type="submit" className="w-full">Auslesen</Button>
              <Button
                stil="text"
                className="w-full"
                onClick={async () => {
                  const t = await navigator.clipboard?.readText?.().catch(() => "");
                  if (t?.trim()) { setText(t); setFehler(null); }
                  else setFehler("In der Zwischenablage ist kein Text.");
                }}
              >
                Aus Zwischenablage einfügen
              </Button>
            </div>
          </form>
        </main>
      );

    case "fotos":
      return (
        <main className="flex min-h-dvh flex-col bg-hintergrund-kamera">
          <div className="flex items-center gap-1 px-2 pt-2 text-white">
            <button type="button" aria-label="Schliessen" onClick={() => { setFotos([]); setSchritt({ art: "start" }); }} className="flex size-11 cursor-pointer items-center justify-center">
              <Icon name="x" />
            </button>
            <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">Pattern scannen</h1>
          </div>
          <div className="flex flex-1 items-center justify-center px-8 text-center text-sm text-white/80">
            {fotos.length ? `${fotos.length} ${fotos.length === 1 ? "Seite" : "Seiten"} fotografiert. Füge weitere hinzu oder speichere sie als Original.` : "Seite flach hinlegen und fotografieren."}
          </div>
          <div className="flex flex-col gap-3 rounded-t-xl bg-white px-5 pt-4 pb-8">
            <ul className="ohne-scrollbalken flex gap-2 overflow-x-auto">
              {fotos.map((f, i) => (
                <li key={f.url} className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- lokales Foto */}
                  <img src={f.url} alt={`Seite ${i + 1}`} className="h-16 w-12 rounded-sm object-cover" />
                  <button type="button" aria-label={`Seite ${i + 1} entfernen`} onClick={() => setFotos(fotos.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 flex size-6 cursor-pointer items-center justify-center rounded-full bg-ink text-white">
                    <Icon name="x" size={12} />
                  </button>
                </li>
              ))}
              <li>
                <label className="flex h-16 w-12 cursor-pointer items-center justify-center rounded-sm border border-dashed border-sand-600 has-[:focus-visible]:outline-2" aria-label="Seite hinzufügen">
                  <Icon name="plus" size={18} />
                  {fotoInput}
                </label>
              </li>
            </ul>
            <FehlerText fehler={fehler} />
            <Button className="w-full" onClick={fotosHochladen} disabled={!fotos.length}>
              Weiter ({fotos.length} {fotos.length === 1 ? "Seite" : "Seiten"})
            </Button>
          </div>
        </main>
      );

    case "lesen":
      return (
        <main className="flex min-h-dvh flex-col" aria-live="polite">
          <div className="flex items-center gap-2 px-5 py-2">
            <IconKnopf icon="x" label="Abbrechen" onClick={() => { lauf.current++; setSchritt({ art: "start" }); }} />
            <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">Pattern wird gelesen</h1>
          </div>
          <div className="flex flex-col items-center gap-4 px-4 pt-8">
            <div className="flex size-28 items-center justify-center rounded-full border-8 border-sand-100 border-t-gelb-300 motion-safe:animate-spin" aria-hidden />
            <p className="max-w-full truncate rounded-sm bg-white px-2 py-1 text-xs font-medium text-sand-800">{schritt.quelle}</p>
            <ul className="flex w-full flex-col gap-2">
              <li className="flex items-center justify-between rounded-lg bg-white px-4 py-3 text-sm font-semibold">Quelle laden <Spinner size={14} /></li>
              <li className="flex items-center justify-between rounded-lg bg-white px-4 py-3 text-sm text-sand-800">Text übernehmen <span>…</span></li>
            </ul>
            <p className="text-center text-xs text-sand-800">Dauert ein paar Sekunden.</p>
          </div>
          <div className="mt-auto flex justify-center pb-8">
            <Button stil="sekundaer" onClick={() => { lauf.current++; setSchritt({ art: "start" }); }}>Abbrechen</Button>
          </div>
        </main>
      );

    case "nicht-lesbar":
      return (
        <main className="flex min-h-dvh flex-col">
          <div className="flex items-center gap-2 px-5 py-2">
            <IconKnopf icon="back" label="Zurück" onClick={() => setSchritt({ art: "start" })} />
            <h1 className="flex-1 pr-11 text-center text-[17px] font-semibold">Pattern erfassen</h1>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <span className="flex size-[72px] items-center justify-center rounded-full bg-pink-300"><Icon name="datei" size={28} /></span>
            <h2 className="font-display text-2xl leading-7 font-semibold">Hier finden wir keine Anleitung</h2>
            <p className="text-sm text-sand-800">{schritt.text}</p>
          </div>
          <div className="flex flex-col gap-2 px-5 pb-8">
            {pdfKnopf("primaer")}
            <label className={buttonClass("sekundaer", "w-full has-[:focus-visible]:outline-2")}>
              Seiten fotografieren
              {fotoInput}
            </label>
            <Button stil="text" className="w-full" onClick={() => zuEditor(schritt.entwurf.nichtLesbar ? { ...schritt.entwurf, nichtLesbar: undefined } : schritt.entwurf)}>
              Manuell erfassen
            </Button>
          </div>
        </main>
      );

    case "ergebnis":
      return (
        <PatternEditor
          mitSchritten
          ungespeichert
          start={{ ...LEERES_PATTERN, ...schritt.entwurf, sourceMeta: schritt.entwurf.sourceMeta ?? {} } as PatternEingabe}
          hinweis={schritt.hinweis}
          bildUrl={schritt.bildUrl ?? null}
          entwurfSchluessel={ENTWURF_PATTERN_NEU}
          onZurueck={() => setSchritt({ art: "start" })}
          onSpeichern={async (p) => {
            const r = await patternSpeichern(null, p);
            if (!r.ok) return r.fehler;
            router.replace(`/patterns/${r.daten!.id}?neu=1`);
            return null;
          }}
        />
      );
  }
}

/** Sagt nach dem Auslesen, was erkannt wurde und was man noch prüfen sollte. */
function hinweisZumEntwurf(e: Entwurf): string {
  const quelle = e.sourceKind === "video" ? "der Video-Beschreibung" : e.sourceKind === "pdf" ? "dem PDF" : "dem Text";
  const erkannt = [
    (e.sections?.length ?? 0) > 1 ? `${e.sections!.length} Abschnitte` : null,
    e.yarns?.length ? `${e.yarns.length} ${e.yarns.length === 1 ? "Garn" : "Garne"}` : null,
    e.needles ? "Nadel" : null,
    e.materials?.length ? "weiteres Material" : null,
    e.info ? "Abkürzungen und Hinweise" : null,
    e.imagePath ? "Bild" : null,
  ].filter(Boolean);
  if (erkannt.length === 0) return `Der Text ist jetzt die Anleitung. Prüfe ihn, teile ihn in Abschnitte und ergänze Garn und Nadeln.`;
  const liste = erkannt.length > 1 ? `${erkannt.slice(0, -1).join(", ")} und ${erkannt[erkannt.length - 1]}` : erkannt[0];
  return `Aus ${quelle} erkannt: ${liste}. Bitte prüfe alles${e.yarns?.some((g) => g.weightEstimated) ? ", die Garndicke ist geschätzt" : ""}.`;
}
