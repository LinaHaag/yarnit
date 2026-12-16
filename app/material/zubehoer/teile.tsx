"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Feld, Icon, IconKnopf, buttonClass, eingabeClass, schalterClass } from "@/app/ui/bausteine";
import { ChipWahl, Sheet, Stepper } from "@/app/ui/interaktiv";
import { type WerkzeugEingabe, zubehoerAnzahl, zubehoerLoeschen, zubehoerMehrereSpeichern, zubehoerSpeichern } from "@/app/aktionen/material";
import { FehlerText, useAktion } from "../teile";
import { hochladen } from "@/lib/hochladen";
import { zahl } from "@/lib/rechnen";
import { KATEGORIE_EINZAHL, KATEGORIE_NAME, type Werkzeug, type ZubehoerKategorie } from "@/lib/typen";

const NADEL_KATEGORIEN = ["haekelnadel", "stricknadel", "rundstricknadel", "nadelspiel"] as const;
const GROESSEN = [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 10, 12];
const SEILE = [40, 60, 80, 100, 120];
const sortiert = (l: number[]) => [...new Set(l)].sort((a, b) => a - b);

type Start = Partial<Werkzeug> & { category?: ZubehoerKategorie };

/**
 * Vorgabe für die Anzahl pro Grösse (Entscheid 16.12.2026). Gezählt werden einzelne Nadeln: Stricknadeln und modulare
 * Rundstricknadeln (Spitzen) 2 = ein Paar, Nadelspiel 5. Alles andere 1. Man kann die Zahl ändern.
 */
export function vorgabeAnzahl(kat: ZubehoerKategorie, modular: boolean): number {
  if (kat === "stricknadel" || (kat === "rundstricknadel" && modular)) return 2;
  if (kat === "nadelspiel") return 5;
  return 1;
}

/** Eine Grösse mit Seillänge (nur fixe Rundstricknadeln); Schlüssel für die Anzahl in Schritt 2. */
type Kombi = { w: number; seil: number | null };
const schluessel = (k: Kombi) => `${k.w}|${k.seil ?? ""}`;

/** Eigene Zahl aus dem Textfeld lesen (Komma oder Punkt); null, wenn ungültig. */
function eigeneZahl(text: string, seil: boolean): number | null {
  const n = Number(text.trim().replace(",", "."));
  if (!(n > 0)) return null;
  if (seil) return Number.isInteger(n) && n <= 300 ? n : null;
  return n <= 30 ? Math.round(n * 100) / 100 : null;
}

/**
 * Sheet «Zubehör erfassen / bearbeiten» (Lo-Fi 04 Zubehör).
 * Nadeln: Schritt 1 Kategorie und Grössen (mehrere wählbar, eigene Grösse kommt als Tag dazu), Schritt 2 Anzahl pro
 * Grösse (Vorgabe je Nadeltyp, `vorgabeAnzahl`), dann speichern. Rundstricknadeln: «Modular» an = mehrere Grössen
 * (nur Spitzen); aus = mehrere Grössen mit einer Seillänge oder mehrere Seillängen mit einer Grösse (Länge offen = fix).
 * Seile für modulare Rundstricknadeln: Längen wie Grössen. «Sonstiges/Eigenes»: Foto, Name, Anzahl, Varianten.
 */
export function ZubehoerSheet({ offen, onClose, start }: { offen: boolean; onClose: () => void; start?: Start }) {
  const router = useRouter();
  const bearbeiten = Boolean(start?.id);
  const startKat = start?.category ?? "haekelnadel";
  const startWert = startKat === "seil" ? (start?.cableCm ?? null) : (start?.sizeMm ?? null);
  const [kat, setKatRoh] = useState<ZubehoerKategorie>(startKat);
  const [schritt, setSchritt] = useState<1 | 2>(1);
  const [auswahl, setAuswahl] = useState<number[]>(startWert != null ? [startWert] : []);
  const [eigene, setEigene] = useState<number[]>(startWert != null && !(startKat === "seil" ? SEILE : GROESSEN).includes(startWert) ? [startWert] : []);
  const [eingabe, setEingabe] = useState("");
  const startSeil = startKat === "rundstricknadel" ? (start?.cableCm ?? null) : null;
  const [anzahl, setAnzahl] = useState<Record<string, number>>(startWert != null ? { [schluessel({ w: startWert, seil: startSeil })]: start?.count ?? 1 } : {});
  // Fixe Rundstricknadeln: mehrere Seillängen nur zusammen mit einer Grösse (und umgekehrt).
  const [seile, setSeile] = useState<number[]>(startSeil != null ? [startSeil] : []);
  const [seilEigene, setSeilEigene] = useState<number[]>(startSeil != null && !SEILE.includes(startSeil) ? [startSeil] : []);
  const [seilEingabe, setSeilEingabe] = useState("");
  const [modular, setModular] = useState(start?.modular ?? false);
  const [einzelAnzahl, setEinzelAnzahl] = useState(start?.count ?? 1);
  const [name, setName] = useState(start?.name ?? "");
  const [art, setArt] = useState<"farben" | "groessen" | "keine">(start?.variantKind ?? "keine");
  const [varianten, setVarianten] = useState(start?.variants?.length ? start.variants : [{ name: "", count: 1 }]);
  const [foto, setFoto] = useState<{ pfad: string | null; url: string | null }>({ pfad: start?.photoPath ?? null, url: null });
  const [laedtFoto, setLaedtFoto] = useState(false);
  const { laeuft, fehler, ausfuehren, setFehler } = useAktion();
  const sonstiges = kat === "sonstiges";
  const istSeil = kat === "seil";
  const rundstrick = kat === "rundstricknadel";
  // Bearbeiten: nur eine Grösse. Fixe Rundstricknadeln mit mehreren Seillängen: nur eine Grösse.
  const fixRund = rundstrick && !modular;
  const einzeln = bearbeiten || (fixRund && seile.length > 1);
  // Seillänge: mehrere nur, solange höchstens eine Grösse gewählt ist.
  const seilEinzeln = bearbeiten || auswahl.length > 1;
  const kombis: Kombi[] = auswahl.flatMap((w): Kombi[] => (fixRund && seile.length ? seile.map((sl) => ({ w, seil: sl })) : [{ w, seil: null }]));
  const basis = istSeil ? SEILE : GROESSEN;
  const einheit = istSeil ? "cm" : "mm";
  const optionen = sortiert([...basis, ...eigene]);

  const setKat = (k: ZubehoerKategorie) => {
    if (k === kat) return;
    setKatRoh(k);
    setAuswahl([]);
    setEigene([]);
    setEingabe("");
    setFehler(null);
  };

  const waehle = (w: number) => {
    setFehler(null);
    if (einzeln) setAuswahl(auswahl.includes(w) ? [] : [w]);
    else setAuswahl(auswahl.includes(w) ? auswahl.filter((x) => x !== w) : sortiert([...auswahl, w]));
  };

  const eigeneHinzu = () => {
    const n = eigeneZahl(eingabe, istSeil);
    if (n == null) return setFehler(istSeil ? "Bitte eine Länge in ganzen cm eingeben (bis 300)." : "Bitte eine Grösse in mm eingeben (bis 30).");
    setFehler(null);
    if (!basis.includes(n)) setEigene(sortiert([...eigene, n]));
    setAuswahl(einzeln ? [n] : sortiert([...auswahl, n]));
    setEingabe("");
  };

  const seilHinzu = () => {
    const n = eigeneZahl(seilEingabe, true);
    if (n == null) return setFehler("Bitte eine Seillänge in ganzen cm eingeben (bis 300).");
    setFehler(null);
    if (!SEILE.includes(n)) setSeilEigene(sortiert([...seilEigene, n]));
    setSeile(seilEinzeln ? [n] : sortiert([...seile, n]));
    setSeilEingabe("");
  };

  const waehleSeil = (sl: number) => {
    setFehler(null);
    if (seilEinzeln) setSeile(seile.includes(sl) ? [] : [sl]);
    else setSeile(seile.includes(sl) ? seile.filter((x) => x !== sl) : sortiert([...seile, sl]));
  };

  const eintrag = (w: number, count: number, seil: number | null = null): WerkzeugEingabe => ({
    category: kat,
    name: null,
    sizeMm: istSeil ? null : w,
    cableCm: istSeil ? w : fixRund ? seil : null,
    modular: rundstrick ? modular : undefined,
    count,
    variants: [],
    variantKind: null,
    photoPath: null,
  });

  const nachSpeichern = () => {
    onClose();
    router.refresh();
  };

  const weiter = () => {
    if (auswahl.length === 0) return setFehler(istSeil ? "Bitte wähle mindestens eine Länge." : "Bitte wähle mindestens eine Grösse.");
    setFehler(null);
    const vorgabe = vorgabeAnzahl(kat, modular);
    setAnzahl(Object.fromEntries(kombis.map((k) => [schluessel(k), anzahl[schluessel(k)] ?? vorgabe])));
    setSchritt(2);
  };

  const speichern = () => {
    if (sonstiges) {
      const v = art === "keine" ? [] : varianten.filter((x) => x.name.trim());
      return ausfuehren(
        () =>
          zubehoerSpeichern(start?.id ?? null, {
            category: kat,
            name,
            sizeMm: null,
            cableCm: null,
            count: einzelAnzahl,
            variants: v,
            variantKind: art === "keine" ? null : art,
            photoPath: foto.pfad,
          }),
        nachSpeichern,
      );
    }
    if (bearbeiten) {
      if (auswahl.length === 0) return setFehler("Bitte wähle eine Grösse.");
      return ausfuehren(() => zubehoerSpeichern(start!.id!, eintrag(auswahl[0], einzelAnzahl, seile[0] ?? null)), nachSpeichern);
    }
    const vorgabe = vorgabeAnzahl(kat, modular);
    ausfuehren(() => zubehoerMehrereSpeichern(kombis.map((k) => eintrag(k.w, anzahl[schluessel(k)] ?? vorgabe, k.seil))), nachSpeichern);
  };

  const titel = sonstiges
    ? bearbeiten ? "Material bearbeiten" : "Material erfassen"
    : schritt === 2 ? "Wie viele hast du?" : bearbeiten ? "Zubehör bearbeiten" : "Zubehör erfassen";

  const zweiSchritte = !sonstiges && !bearbeiten;
  const fuss = (
    <div className="flex flex-col gap-1">
      {zweiSchritte && schritt === 1 ? (
        <Button className="w-full" onClick={weiter}>
          Weiter{kombis.length > 1 ? ` mit ${kombis.length} ${istSeil ? "Längen" : fixRund && seile.length > 1 ? "Seillängen" : "Grössen"}` : ""}
        </Button>
      ) : (
        <Button className="w-full" laedt={laeuft} onClick={speichern}>
          Speichern
        </Button>
      )}
      <Button stil="text" className="w-full" onClick={zweiSchritte && schritt === 2 ? () => setSchritt(1) : onClose}>
        {zweiSchritte && schritt === 2 ? "Zurück" : "Abbrechen"}
      </Button>
    </div>
  );

  const beschreibung = (k: Kombi) => {
    const teile = [`${zahl(k.w)} ${einheit}`];
    if (rundstrick) teile.push(modular ? "Modular, ohne Seil" : k.seil ? `Seil ${k.seil} cm` : "Seillänge offen (fixe Rundstricknadel)");
    return teile;
  };

  return (
    <Sheet offen={offen} onClose={onClose} titel={titel} fuss={fuss}>
      {schritt === 2 && zweiSchritte ? (
        <div className="flex flex-col gap-3 pt-1 text-left">
          <p className="text-sm text-sand-800">
            {KATEGORIE_EINZAHL[kat]}: Anzahl pro {istSeil ? "Länge" : "Grösse"}. Gleiche {istSeil ? "Seile" : "Nadeln"}, die du schon hast, zählen wir dazu.
          </p>
          <ul className="flex flex-col gap-2">
            {kombis.map((k) => {
              const [haupt, neben] = beschreibung(k);
              const key = schluessel(k);
              return (
                <li key={key} className="flex min-h-16 items-center gap-3 rounded-lg bg-creme-50 py-2 pr-2 pl-4">
                  <span className="flex flex-1 flex-col">
                    <span className="text-[15px] font-semibold">{haupt}</span>
                    {neben && <span className="text-xs text-sand-800">{neben}</span>}
                  </span>
                  <Stepper label={`Anzahl ${haupt}${neben ? `, ${neben}` : ""}`} wert={anzahl[key] ?? vorgabeAnzahl(kat, modular)} min={1} max={999} onChange={(n) => setAnzahl({ ...anzahl, [key]: n })} />
                </li>
              );
            })}
          </ul>
          <FehlerText fehler={fehler} />
        </div>
      ) : (
        <div className="flex flex-col gap-4 pt-1 text-left">
          {!bearbeiten && (
            <Gruppe titel="Kategorie">
              <ChipWahl
                label="Kategorie"
                optionen={[
                  ...NADEL_KATEGORIEN.map((k) => ({ wert: k as ZubehoerKategorie, label: KATEGORIE_EINZAHL[k] })),
                  { wert: "seil" as ZubehoerKategorie, label: "Seil" },
                  { wert: "sonstiges" as ZubehoerKategorie, label: "Sonstiges / Eigenes" },
                ]}
                wert={kat}
                onChange={(k) => k && setKat(k)}
              />
            </Gruppe>
          )}

          {sonstiges ? (
            <SonstigesFelder
              foto={foto}
              laedtFoto={laedtFoto}
              onFoto={async (f) => {
                setLaedtFoto(true);
                try {
                  const h = await hochladen(f, "zubehoer");
                  setFoto({ pfad: h.pfad, url: h.url });
                } catch (err) {
                  setFehler((err as Error).message);
                } finally {
                  setLaedtFoto(false);
                }
              }}
              name={name}
              setName={setName}
              art={art}
              setArt={setArt}
              anzahl={einzelAnzahl}
              setAnzahl={setEinzelAnzahl}
              varianten={varianten}
              setVarianten={setVarianten}
            />
          ) : (
            <>
              <Gruppe titel={istSeil ? "Seillänge" : bearbeiten ? "Grösse" : einzeln ? "Grösse (eine, weil mehrere Seillängen gewählt)" : "Grössen (mehrere möglich)"}>
                <MehrfachChips
                  label={istSeil ? "Seillängen" : "Grössen"}
                  optionen={optionen.map((w) => ({ wert: w, label: `${zahl(w)} ${einheit}` }))}
                  gewaehlt={auswahl}
                  onWahl={waehle}
                  einzeln={einzeln}
                />
                <EigeneEingabe
                  label={istSeil ? "Andere Länge (cm)" : "Andere Grösse (mm)"}
                  wert={eingabe}
                  onChange={setEingabe}
                  onHinzu={eigeneHinzu}
                  placeholder={istSeil ? "z. B. 150" : "z. B. 3.75"}
                />
              </Gruppe>
              {rundstrick && (
                <>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg bg-creme-50 px-4 py-3 has-[:focus-visible]:outline-2">
                    <span className="flex flex-1 flex-col">
                      <span className="text-sm font-semibold">Modular</span>
                      <span className="text-xs text-sand-800">Seil abnehmbar. Du erfasst nur die Spitzen, die Seile separat unter «Seil».</span>
                    </span>
                    <input type="checkbox" className={schalterClass} checked={modular} onChange={(e) => setModular(e.target.checked)} />
                  </label>
                  {!modular && (
                    <Gruppe titel={seilEinzeln ? "Seillänge (eine, weil mehrere Grössen gewählt)" : "Seillängen (mehrere möglich bei einer Grösse)"}>
                      <MehrfachChips
                        label="Seillängen"
                        optionen={sortiert([...SEILE, ...seilEigene]).map((sl) => ({ wert: sl, label: `${sl} cm` }))}
                        gewaehlt={seile}
                        onWahl={waehleSeil}
                        einzeln={seilEinzeln}
                      />
                      <EigeneEingabe label="Andere Seillänge (cm)" wert={seilEingabe} onChange={setSeilEingabe} onHinzu={seilHinzu} placeholder="z. B. 150" />
                      <p className="pt-1 text-xs text-sand-800">
                        Mehrere Grössen mit einer Seillänge oder mehrere Seillängen mit einer Grösse. Ohne Seillänge gilt sie als fixe
                        Rundstricknadel. Andere Kombinationen erfasst du einfach ein zweites Mal.
                      </p>
                    </Gruppe>
                  )}
                </>
              )}
              {bearbeiten && (
                <div className="flex items-center justify-between">
                  <span className="text-sm">Anzahl</span>
                  <Stepper label="Anzahl" wert={einzelAnzahl} min={1} max={999} onChange={setEinzelAnzahl} />
                </div>
              )}
            </>
          )}
          <FehlerText fehler={fehler} />
        </div>
      )}
    </Sheet>
  );
}

/** Chips mit Mehrfachauswahl (oder einzeln, wie Radio). */
function MehrfachChips({ label, optionen, gewaehlt, onWahl, einzeln }: { label: string; optionen: { wert: number; label: string }[]; gewaehlt: number[]; onWahl: (w: number) => void; einzeln: boolean }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {optionen.map((o) => {
        const an = gewaehlt.includes(o.wert);
        return (
          <button
            key={o.wert}
            type="button"
            aria-pressed={an}
            onClick={() => onWahl(o.wert)}
            className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] text-ink ${an ? "bg-gelb-300 font-semibold" : "bg-creme-50 font-medium hover:bg-sand-100"}`}
          >
            {an && !einzeln && <Icon name="check" size={14} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Feld für eine eigene Grösse oder Länge; «Hinzufügen» setzt sie oben als Chip, das Fenster bleibt offen. */
function EigeneEingabe({ label, wert, onChange, onHinzu, placeholder }: { label: string; wert: string; onChange: (s: string) => void; onHinzu: () => void; placeholder: string }) {
  const id = label.replace(/\W+/g, "-").toLowerCase();
  return (
    <div className="flex flex-col gap-1.5 pt-2">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <div className="flex gap-2">
        <input
          id={id}
          className={`${eingabeClass()} min-w-0 flex-1`}
          inputMode="decimal"
          value={wert}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onHinzu();
            }
          }}
          placeholder={placeholder}
        />
        <Button stil="sekundaer" className="shrink-0 px-4" onClick={onHinzu} disabled={!wert.trim()}>
          <Icon name="plus" size={18} /> Hinzufügen
        </Button>
      </div>
    </div>
  );
}

/** Felder für «Sonstiges / Eigenes»: Foto, Name, Anzahl oder Varianten. */
function SonstigesFelder(p: {
  foto: { pfad: string | null; url: string | null };
  laedtFoto: boolean;
  onFoto: (f: File) => void;
  name: string;
  setName: (s: string) => void;
  art: "farben" | "groessen" | "keine";
  setArt: (a: "farben" | "groessen" | "keine") => void;
  anzahl: number;
  setAnzahl: (n: number) => void;
  varianten: { name: string; count: number }[];
  setVarianten: (v: { name: string; count: number }[]) => void;
}) {
  const { foto, laedtFoto, art, varianten, setVarianten } = p;
  return (
    <>
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border border-dashed border-sand-600 text-sm has-[:focus-visible]:outline-2">
        {foto.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- signierter Link
          <img src={foto.url} alt="Foto des Materials" className="h-32 w-full object-cover" />
        ) : (
          <span className="flex items-center gap-2">
            <Icon name="plus" size={16} /> {laedtFoto ? "Lädt …" : foto.pfad ? "Foto ersetzen" : "Foto aufnehmen oder wählen"}
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) p.onFoto(f);
          }}
        />
      </label>
      <Feld label="Name">
        <input className={eingabeClass()} value={p.name} onChange={(e) => p.setName(e.target.value)} placeholder="z. B. Maschenmarkierer" />
      </Feld>
      {art === "keine" && (
        <div className="flex items-center justify-between">
          <span className="text-sm">Anzahl</span>
          <Stepper label="Anzahl" wert={p.anzahl} min={0} max={999} onChange={p.setAnzahl} />
        </div>
      )}
      <Gruppe titel="Varianten (optional)">
        <ChipWahl
          label="Varianten"
          optionen={[
            { wert: "farben", label: "Farben" },
            { wert: "groessen", label: "Grössen" },
            { wert: "keine", label: "Keine" },
          ]}
          wert={art}
          onChange={(a) => a && p.setArt(a)}
        />
        {art !== "keine" && (
          <div className="mt-2 flex flex-col gap-2">
            {varianten.map((v, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-creme-50 py-1.5 pr-1.5 pl-4">
                <input
                  aria-label={art === "farben" ? `Farbe ${i + 1}` : `Grösse ${i + 1}`}
                  className="min-h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
                  value={v.name}
                  placeholder={art === "farben" ? "z. B. Rot" : "z. B. Klein"}
                  onChange={(e) => setVarianten(varianten.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                />
                <Stepper label={v.name || "Anzahl"} wert={v.count} min={0} max={999} onChange={(n) => setVarianten(varianten.map((x, j) => (j === i ? { ...x, count: n } : x)))} />
                <IconKnopf icon="x" label="Variante entfernen" onClick={() => setVarianten(varianten.filter((_, j) => j !== i))} />
              </div>
            ))}
            <button
              type="button"
              onClick={() => setVarianten([...varianten, { name: "", count: 1 }])}
              className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-1 text-sm font-medium"
            >
              <Icon name="plus" size={16} /> {art === "farben" ? "Farbe hinzufügen" : "Grösse hinzufügen"}
            </button>
          </div>
        )}
      </Gruppe>
    </>
  );
}

function Gruppe({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={titel} className="flex flex-col gap-2">
      <p className="text-sm font-semibold">{titel}</p>
      {children}
    </div>
  );
}

/** Knopf, der das Erfassen-Sheet öffnet. */
export function ErfassenKnopf({ start, label = "Erfassen", stil = "schwebend" }: { start?: Start; label?: string; stil?: "schwebend" | "breit" | "gestrichelt" }) {
  const [offen, setOffen] = useState(false);
  const klasse =
    stil === "schwebend"
      ? buttonClass("primaer", "gap-3 pl-2 shadow-tabbar")
      : stil === "breit"
        ? buttonClass("primaer", "w-full")
        : "flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-sand-600 text-sm font-semibold hover:bg-sand-100";
  return (
    <>
      <button type="button" className={klasse} onClick={() => setOffen(true)}>
        {stil === "schwebend" && (
          <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-gelb-300 text-ink">
            <Icon name="plus" size={18} />
          </span>
        )}
        {stil === "gestrichelt" && <Icon name="plus" size={20} />}
        {label}
      </button>
      {offen && <ZubehoerSheet offen onClose={() => setOffen(false)} start={start} />}
    </>
  );
}

/** Liste einer Nadel-Kategorie mit Bearbeiten-Modus (Anzahl −/+, ✕ löscht). */
export function NadelListe({ nadeln, kategorie }: { nadeln: Werkzeug[]; kategorie: ZubehoerKategorie }) {
  const [bearbeiten, setBearbeiten] = useState(false);
  const [anzahl, setAnzahl] = useState<Record<string, number>>(Object.fromEntries(nadeln.map((n) => [n.id, n.count])));
  const [weg, setWeg] = useState<Set<string>>(new Set());
  const [bearbeite, setBearbeite] = useState<Werkzeug | null>(null);
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();

  const fertig = () =>
    ausfuehren(
      async () => {
        for (const id of weg) {
          const r = await zubehoerLoeschen(id);
          if (!r.ok) return r;
        }
        for (const n of nadeln) {
          if (weg.has(n.id) || anzahl[n.id] === n.count) continue;
          const r = await zubehoerAnzahl(n.id, anzahl[n.id]);
          if (!r.ok) return r;
        }
        return { ok: true as const };
      },
      () => {
        setBearbeiten(false);
        setWeg(new Set());
        router.refresh();
      },
    );

  const sichtbar = nadeln.filter((n) => !weg.has(n.id));
  const seil = kategorie === "seil";
  const titel = (n: Werkzeug) => (seil ? `${n.cableCm ?? 0} cm` : `${zahl(n.sizeMm ?? 0)} mm`);
  const unter = (n: Werkzeug) => (seil ? null : n.modular ? "Modular, Seil abnehmbar" : n.cableCm ? `${n.cableCm} cm` : null);
  return (
    <>
      <div className="-mt-12 flex justify-end px-2 pb-2">
        <Button stil="text" laedt={laeuft} onClick={() => (bearbeiten ? fertig() : setBearbeiten(true))}>
          {bearbeiten ? "Fertig" : "Bearbeiten"}
        </Button>
      </div>
      <div className="flex flex-col gap-3 px-5">
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-tight">{KATEGORIE_NAME[kategorie]}</h1>
        <p className="flex gap-2 text-xs font-medium text-sand-800">
          <span className="rounded-sm bg-white px-2 py-1">{sichtbar.reduce((s, n) => s + (anzahl[n.id] ?? n.count), 0)} {seil ? "Seile" : "Nadeln"}</span>
          <span className="rounded-sm bg-white px-2 py-1">{new Set(sichtbar.map((n) => (seil ? n.cableCm : n.sizeMm))).size} {seil ? "Längen" : "Grössen"}</span>
        </p>
        {sichtbar.length === 0 ? (
          <p className="py-6 text-center text-sm text-sand-800">{seil ? "Noch keine Seile erfasst. Seile brauchst du für modulare Rundstricknadeln." : "Noch keine Nadeln in dieser Kategorie."}</p>
        ) : (
          <ul className="rounded-lg bg-white px-4 py-2">
            {sichtbar.map((n) => (
              <li key={n.id} className="flex min-h-14 items-center gap-2 py-2">
                <button
                  type="button"
                  disabled={bearbeiten}
                  onClick={() => setBearbeite(n)}
                  className="flex flex-1 cursor-pointer items-center gap-2 text-left disabled:cursor-default"
                  aria-label={bearbeiten ? undefined : `${titel(n)} bearbeiten`}
                >
                  <span className="flex flex-col">
                    <span className="text-[15px] font-semibold">{titel(n)}</span>
                    {unter(n) && <span className="text-xs text-sand-800">{unter(n)}</span>}
                  </span>
                  {!bearbeiten && <span className="ml-auto text-[13px] text-sand-800">{n.count} Stück</span>}
                </button>
                {bearbeiten && (
                  <>
                    <Stepper label={titel(n)} wert={anzahl[n.id]} min={1} max={999} onChange={(v) => setAnzahl({ ...anzahl, [n.id]: v })} />
                    <IconKnopf icon="x" label={`${titel(n)} löschen`} onClick={() => setWeg(new Set([...weg, n.id]))} />
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        <FehlerText fehler={fehler} />
        <p className="text-xs text-sand-800">
          {bearbeiten
            ? "Hast du eine Grösse mehrfach? Anzahl erhöhen. Das ist wichtig, wenn du mehrere Projekte parallel strickst."
            : `Anzahl ändern oder ${seil ? "Seile" : "Nadeln"} löschen über «Bearbeiten».`}
        </p>
        {!bearbeiten && <ErfassenKnopf start={{ category: kategorie }} label={seil ? "Seil erfassen" : "Nadel erfassen"} stil="breit" />}
      </div>
      {bearbeite && <ZubehoerSheet offen onClose={() => setBearbeite(null)} start={bearbeite} />}
    </>
  );
}

/** «Bearbeiten» und «Löschen» für ein Sonstiges-Material. */
export function SonstigesAktionen({ werkzeug }: { werkzeug: Werkzeug }) {
  const [offen, setOffen] = useState(false);
  return (
    <>
      <Button stil="text" onClick={() => setOffen(true)}>
        Bearbeiten
      </Button>
      {offen && <ZubehoerSheet offen onClose={() => setOffen(false)} start={werkzeug} />}
    </>
  );
}

export function SonstigesLoeschen({ id, name }: { id: string; name: string }) {
  const [frage, setFrage] = useState(false);
  const router = useRouter();
  const { laeuft, fehler, ausfuehren } = useAktion();
  return (
    <>
      <Button stil="sekundaer" className="w-full" onClick={() => setFrage(true)}>
        <Icon name="loeschen" size={18} /> Löschen
      </Button>
      <Sheet offen={frage} onClose={() => setFrage(false)} titel={`${name} löschen?`}>
        <p className="pb-4 text-sm text-text-sekundaer">Das Material wird aus deinem Zubehör entfernt.</p>
        <FehlerText fehler={fehler} />
        <div className="flex flex-col gap-2 pt-2">
          <Button laedt={laeuft} onClick={() => ausfuehren(() => zubehoerLoeschen(id), () => router.replace("/material/zubehoer"))}>
            Löschen
          </Button>
          <Button stil="text" onClick={() => setFrage(false)}>
            Abbrechen
          </Button>
        </div>
      </Sheet>
    </>
  );
}
