"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Feld, Icon, IconKnopf, buttonClass, eingabeClass } from "@/app/ui/bausteine";
import { ChipWahl, Sheet, Stepper } from "@/app/ui/interaktiv";
import { zubehoerAnzahl, zubehoerLoeschen, zubehoerSpeichern } from "@/app/aktionen/material";
import { FehlerText, useAktion } from "../teile";
import { hochladen } from "@/lib/hochladen";
import { zahl } from "@/lib/rechnen";
import { KATEGORIE_EINZAHL, KATEGORIE_NAME, type Werkzeug, type ZubehoerKategorie } from "@/lib/typen";

const NADEL_KATEGORIEN = ["haekelnadel", "stricknadel", "rundstricknadel", "nadelspiel"] as const;
const GROESSEN = [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 10, 12];
const SEILE = [40, 60, 80, 100, 120];

type Start = Partial<Werkzeug> & { category?: ZubehoerKategorie };

/**
 * Sheet «Zubehör erfassen / bearbeiten» (Lo-Fi 04 Zubehör): Kategorie, Grösse als Chips oder eigene, Seillänge
 * nur bei Rundstricknadeln, Anzahl. Bei «Sonstiges/Eigenes»: Foto, Name, Anzahl, Varianten (Farben oder Grössen).
 */
export function ZubehoerSheet({ offen, onClose, start }: { offen: boolean; onClose: () => void; start?: Start }) {
  const router = useRouter();
  const [kat, setKat] = useState<ZubehoerKategorie>(start?.category ?? "haekelnadel");
  const [groesse, setGroesse] = useState<number | null>(start?.sizeMm ?? null);
  const [andere, setAndere] = useState(start?.sizeMm != null && !GROESSEN.includes(start.sizeMm) ? String(start.sizeMm).replace(".", ",") : "");
  const [seil, setSeil] = useState<number | null>(start?.cableCm ?? null);
  const [anzahl, setAnzahl] = useState(start?.count ?? 1);
  const [name, setName] = useState(start?.name ?? "");
  const [art, setArt] = useState<"farben" | "groessen" | "keine">(start?.variantKind ?? "keine");
  const [varianten, setVarianten] = useState(start?.variants?.length ? start.variants : [{ name: "", count: 1 }]);
  const [foto, setFoto] = useState<{ pfad: string | null; url: string | null }>({ pfad: start?.photoPath ?? null, url: null });
  const [laedtFoto, setLaedtFoto] = useState(false);
  const { laeuft, fehler, ausfuehren, setFehler } = useAktion();
  const sonstiges = kat === "sonstiges";
  const bearbeiten = Boolean(start?.id);

  const speichern = () => {
    const andereMm = Number(andere.replace(",", "."));
    const mm = andere.trim() ? (andereMm > 0 ? andereMm : NaN) : groesse;
    if (!sonstiges && (mm == null || Number.isNaN(mm))) return setFehler("Bitte wähle eine Grösse.");
    const v = art === "keine" ? [] : varianten.filter((x) => x.name.trim());
    ausfuehren(
      () =>
        zubehoerSpeichern(start?.id ?? null, {
          category: kat,
          name: sonstiges ? name : null,
          sizeMm: sonstiges ? null : (mm as number),
          cableCm: kat === "rundstricknadel" ? seil : null,
          count: anzahl,
          variants: v,
          variantKind: art === "keine" ? null : art,
          photoPath: sonstiges ? foto.pfad : null,
        }),
      () => {
        onClose();
        router.refresh();
      },
    );
  };

  return (
    <Sheet
      offen={offen}
      onClose={onClose}
      titel={sonstiges ? (bearbeiten ? "Material bearbeiten" : "Material erfassen") : bearbeiten ? "Zubehör bearbeiten" : "Zubehör erfassen"}
      fuss={
        <div className="flex flex-col gap-1">
          <Button className="w-full" laedt={laeuft} onClick={speichern}>
            Speichern
          </Button>
          <Button stil="text" className="w-full" onClick={onClose}>
            Abbrechen
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pt-1">
        {!bearbeiten && (
          <Gruppe titel="Kategorie">
            <ChipWahl
              label="Kategorie"
              optionen={[
                ...NADEL_KATEGORIEN.map((k) => ({ wert: k as ZubehoerKategorie, label: KATEGORIE_EINZAHL[k] })),
                { wert: "sonstiges" as ZubehoerKategorie, label: "Sonstiges / Eigenes" },
              ]}
              wert={kat}
              onChange={(k) => k && setKat(k)}
            />
          </Gruppe>
        )}

        {sonstiges ? (
          <>
            <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border border-dashed border-grau-400 text-sm has-[:focus-visible]:outline-2">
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
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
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
              />
            </label>
            <Feld label="Name">
              <input className={eingabeClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Maschenmarkierer" />
            </Feld>
            {art === "keine" && (
              <div className="flex items-center justify-between">
                <span className="text-sm">Anzahl</span>
                <Stepper label="Anzahl" wert={anzahl} min={0} max={999} onChange={setAnzahl} />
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
                onChange={(a) => a && setArt(a)}
              />
              {art !== "keine" && (
                <div className="bg-white mt-2 rounded-lg ">
                  {varianten.map((v, i) => (
                    <div key={i} className="bg-white flex items-center gap-2 border-b border-grau-200 px-3 py-1.5 last:border-b-0">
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
                    className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 text-sm"
                  >
                    <Icon name="plus" size={16} /> {art === "farben" ? "Farbe hinzufügen" : "Grösse hinzufügen"}
                  </button>
                </div>
              )}
            </Gruppe>
          </>
        ) : (
          <>
            <Gruppe titel="Grösse">
              <ChipWahl
                label="Grösse"
                optionen={GROESSEN.map((g) => ({ wert: g, label: `${zahl(g)} mm` }))}
                wert={andere.trim() ? null : groesse}
                onChange={(g) => {
                  setGroesse(g);
                  setAndere("");
                }}
              />
              <div className="mt-2 max-w-40">
                <Feld label="Andere Grösse (mm)">
                  <input className={eingabeClass()} inputMode="decimal" value={andere} onChange={(e) => setAndere(e.target.value)} placeholder="z. B. 3,75" />
                </Feld>
              </div>
            </Gruppe>
            {kat === "rundstricknadel" && (
              <Gruppe titel="Seillänge">
                <ChipWahl label="Seillänge" leer optionen={SEILE.map((s) => ({ wert: s, label: `${s} cm` }))} wert={seil} onChange={setSeil} />
              </Gruppe>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm">Anzahl</span>
              <Stepper label="Anzahl" wert={anzahl} min={1} max={999} onChange={setAnzahl} />
            </div>
          </>
        )}
        <FehlerText fehler={fehler} />
      </div>
    </Sheet>
  );
}

function Gruppe({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-2 text-sm text-text-sekundaer">{titel}</legend>
      {children}
    </fieldset>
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
          <span className="rounded-sm bg-white px-2 py-1">{sichtbar.reduce((s, n) => s + (anzahl[n.id] ?? n.count), 0)} Nadeln</span>
          <span className="rounded-sm bg-white px-2 py-1">{new Set(sichtbar.map((n) => n.sizeMm)).size} Grössen</span>
        </p>
        {sichtbar.length === 0 ? (
          <p className="py-6 text-center text-sm text-text-sekundaer">Noch keine Nadeln in dieser Kategorie.</p>
        ) : (
          <ul className="rounded-lg bg-white px-4 py-2">
            {sichtbar.map((n) => (
              <li key={n.id} className="flex min-h-14 items-center gap-2 py-2">
                <button
                  type="button"
                  disabled={bearbeiten}
                  onClick={() => setBearbeite(n)}
                  className="flex flex-1 cursor-pointer items-center gap-2 text-left disabled:cursor-default"
                  aria-label={bearbeiten ? undefined : `${zahl(n.sizeMm ?? 0)} mm bearbeiten`}
                >
                  <span className="flex flex-col">
                    <span className="text-[15px] font-semibold">{zahl(n.sizeMm ?? 0)} mm</span>
                    {n.cableCm && <span className="text-xs text-sand-800">{n.cableCm} cm</span>}
                  </span>
                  {!bearbeiten && <span className="ml-auto text-[13px] text-sand-800">{n.count} Stück</span>}
                </button>
                {bearbeiten && (
                  <>
                    <Stepper label={`${zahl(n.sizeMm ?? 0)} mm`} wert={anzahl[n.id]} min={1} max={999} onChange={(v) => setAnzahl({ ...anzahl, [n.id]: v })} />
                    <IconKnopf icon="x" label={`${zahl(n.sizeMm ?? 0)} mm löschen`} onClick={() => setWeg(new Set([...weg, n.id]))} />
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        <FehlerText fehler={fehler} />
        <p className="text-xs text-text-hinweis">
          {bearbeiten
            ? "Hast du eine Grösse mehrfach? Anzahl erhöhen – wichtig, wenn du mehrere Projekte parallel strickst."
            : "Anzahl ändern oder Nadeln löschen über «Bearbeiten»."}
        </p>
        {!bearbeiten && <ErfassenKnopf start={{ category: kategorie }} label="Nadel erfassen" stil="breit" />}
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
