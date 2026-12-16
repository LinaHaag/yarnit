"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Icon, IconKnopf, Spinner, buttonClass } from "@/app/ui/bausteine";
import { FehlerText } from "@/app/material/teile";
import { patternSpeichern } from "@/app/aktionen/patterns";
import { hochladen, verkleinern } from "@/lib/hochladen";
import type { PatternEingabe } from "@/lib/typen";
import { LEERES_PATTERN, PatternEditor } from "../editor";

type Entwurf = Partial<PatternEingabe> & { nichtLesbar?: string };
type Schritt =
  | { art: "start" }
  | { art: "fotos" }
  | { art: "lesen"; quelle: string }
  | { art: "nicht-lesbar"; text: string; entwurf: Entwurf }
  | { art: "ergebnis"; entwurf: Entwurf; hinweis?: string };

const istLink = (t: string) => /^https?:\/\/\S+\.\S+/i.test(t.trim());

/**
 * Pattern erfassen (Lo-Fi «02 Pattern erfassen»). Ohne KI: PDF-Text bzw. Video-Beschreibung wird zur Anleitung,
 * Fotos werden nur angehängt. Alles andere ergänzt man im Schritt «Ergebnis».
 */
export default function PatternErfassen() {
  const router = useRouter();
  const [schritt, setSchritt] = useState<Schritt>({ art: "start" });
  const [link, setLink] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  const [fotos, setFotos] = useState<{ blob: Blob; url: string }[]>([]);
  const [ablage, setAblage] = useState<string | null>(null);
  const lauf = useRef(0);

  const zuEditor = (entwurf: Entwurf, hinweis?: string) => setSchritt({ art: "ergebnis", entwurf, hinweis });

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
    else zuEditor(e, e.sourceKind === "video" ? "Die Video-Beschreibung ist jetzt die Anleitung. Teile sie in Abschnitte und ergänze Garn und Nadeln." : "Der Text ist jetzt die Anleitung. Prüfe ihn, teile ihn in Abschnitte und ergänze Garn und Nadeln.");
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
    <label className={stil === "kachel" ? "flex min-h-28 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-grau-400 p-3 text-center has-[:focus-visible]:outline-2" : buttonClass(stil, "w-full has-[:focus-visible]:outline-2")}>
      {stil === "kachel" ? (
        <>
          <Icon name="upload" size={22} />
          <span className="text-sm font-semibold">PDF hochladen</span>
          <span className="text-xs text-text-hinweis">Datei vom Gerät</span>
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
          <div className="flex items-center gap-1 px-1 pt-1">
            <IconKnopf icon="back" label="Zurück" onClick={() => router.back()} />
            <h1 className="flex-1 pr-11 text-center text-base font-semibold">Pattern erfassen</h1>
          </div>
          <div className="flex flex-1 flex-col gap-3 px-4 pt-2">
            <p className="text-sm text-text-sekundaer">YouTube, PDF oder Webseite</p>
            <form
              className="flex items-center gap-2 rounded-lg bg-grau-100 p-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!istLink(link)) return setFehler("Bitte füge einen vollständigen Link ein (mit https://).");
                lesen({ link: link.trim() }, link.trim());
              }}
            >
              <Icon name="link" size={18} className="ml-1 text-text-hinweis" />
              <label htmlFor="pattern-link" className="sr-only">Link einfügen</label>
              <input id="pattern-link" type="url" inputMode="url" value={link} onChange={(e) => { setLink(e.target.value); setFehler(null); }} placeholder="Link einfügen" className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none" />
              <Button type="submit" stil="sekundaer" className="min-h-10 shrink-0 bg-white px-4">
                Einfügen
              </Button>
            </form>
            {ablage ? (
              <button type="button" onClick={() => lesen({ link: ablage }, ablage)} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-grau-300 px-3 text-left">
                <Icon name={/youtu/.test(ablage) ? "video" : "link"} size={18} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-text-hinweis">Aus Zwischenablage</span>
                  <span className="block truncate text-sm">{ablage}</span>
                </span>
                <span className="rounded-sm border border-grau-300 px-2 py-0.5 text-xs">Pattern</span>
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
            <div className="flex items-center gap-3 text-xs text-text-hinweis" aria-hidden>
              <span className="h-px flex-1 bg-grau-200" /> oder <span className="h-px flex-1 bg-grau-200" />
            </div>
            <div className="flex gap-3">
              <label className="flex min-h-28 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-grau-400 p-3 text-center has-[:focus-visible]:outline-2">
                <Icon name="kamera" size={22} />
                <span className="text-sm font-semibold">Anleitung scannen</span>
                <span className="text-xs text-text-hinweis">Seiten fotografieren</span>
                {fotoInput}
              </label>
              {pdfKnopf("kachel")}
            </div>
            <FehlerText fehler={fehler} />
            <div className="mt-auto flex flex-col gap-2 pb-6">
              <p className="flex items-start gap-2 rounded-lg bg-grau-100 px-3 py-2.5 text-sm text-text-sekundaer">
                <Icon name="info" size={16} className="mt-0.5 shrink-0" /> Füge einen Link oder ein PDF ein, scanne die Anleitung – oder erfasse das Pattern manuell.
              </p>
              <Button stil="text" className="w-full" onClick={() => zuEditor({})}>
                Manuell erfassen
              </Button>
            </div>
          </div>
        </main>
      );

    case "fotos":
      return (
        <main className="flex min-h-dvh flex-col bg-hintergrund-kamera">
          <div className="flex items-center gap-1 px-2 pt-2 text-white">
            <button type="button" aria-label="Schliessen" onClick={() => { setFotos([]); setSchritt({ art: "start" }); }} className="flex size-11 cursor-pointer items-center justify-center">
              <Icon name="x" />
            </button>
            <h1 className="flex-1 pr-11 text-center text-base font-semibold">Pattern scannen</h1>
          </div>
          <div className="flex flex-1 items-center justify-center px-8 text-center text-sm text-white/80">
            {fotos.length ? `${fotos.length} ${fotos.length === 1 ? "Seite" : "Seiten"} fotografiert. Füge weitere hinzu oder speichere sie als Original.` : "Seite flach hinlegen und fotografieren."}
          </div>
          <div className="flex flex-col gap-3 rounded-t-2xl bg-white px-4 pt-4 pb-6">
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
                <label className="flex h-16 w-12 cursor-pointer items-center justify-center rounded-sm border border-dashed border-grau-400 has-[:focus-visible]:outline-2" aria-label="Seite hinzufügen">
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
          <div className="flex items-center gap-1 px-1 pt-1">
            <IconKnopf icon="x" label="Abbrechen" onClick={() => { lauf.current++; setSchritt({ art: "start" }); }} />
            <h1 className="flex-1 pr-11 text-center text-base font-semibold">Pattern wird gelesen</h1>
          </div>
          <div className="flex flex-col items-center gap-4 px-4 pt-8">
            <div className="bg-white flex size-28 items-center justify-center rounded-full border-4 border-grau-200 border-t-ink motion-safe:animate-spin" aria-hidden />
            <p className="max-w-full truncate rounded-sm bg-grau-100 px-2 py-0.5 text-xs">{schritt.quelle}</p>
            <ul className="flex w-full flex-col gap-2">
              <li className="flex items-center justify-between rounded-lg bg-grau-100 px-4 py-3 text-sm">Quelle laden <Spinner size={14} /></li>
              <li className="bg-white flex items-center justify-between rounded-lg px-4 py-3 text-sm text-text-hinweis">Text übernehmen <span>…</span></li>
            </ul>
            <p className="text-center text-xs text-text-hinweis">Dauert ein paar Sekunden.</p>
          </div>
          <div className="mt-auto flex justify-center pb-8">
            <Button stil="sekundaer" onClick={() => { lauf.current++; setSchritt({ art: "start" }); }}>Abbrechen</Button>
          </div>
        </main>
      );

    case "nicht-lesbar":
      return (
        <main className="flex min-h-dvh flex-col">
          <div className="flex items-center gap-1 px-1 pt-1">
            <IconKnopf icon="back" label="Zurück" onClick={() => setSchritt({ art: "start" })} />
            <h1 className="flex-1 pr-11 text-center text-base font-semibold">Pattern erfassen</h1>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-grau-100"><Icon name="datei" size={26} /></span>
            <h2 className="text-lg font-semibold">Hier finden wir keine Anleitung</h2>
            <p className="text-sm text-text-sekundaer">{schritt.text}</p>
          </div>
          <div className="flex flex-col gap-2 px-4 pb-8">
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
          start={{ ...LEERES_PATTERN, ...schritt.entwurf, sourceMeta: schritt.entwurf.sourceMeta ?? {} } as PatternEingabe}
          hinweis={schritt.hinweis}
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
