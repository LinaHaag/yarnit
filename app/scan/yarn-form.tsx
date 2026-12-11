"use client";

import { useState } from "react";
import { normalizeGtin } from "@/lib/gtin";
import { WEIGHT_CLASSES, type LabelReading, type Yarn, type YarnLine } from "@/lib/yarn-schema";
import type { ReadingSource } from "./scanner";

type Props = {
  barcode: string | null;
  reading: LabelReading;
  source: ReadingSource;
  lines: YarnLine[];
  onSaved: (yarn: Yarn) => void;
  onCancel: () => void;
};

type FiberRow = { material: string; percent: string };

const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
const str = (v: string) => (v.trim() === "" ? null : v.trim());
const toText = (v: number | null | undefined) => (v == null ? "" : String(v));
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const SOURCE_NOTE: Record<ReadingSource, string> = {
  claude: "Von Claude ausgelesen. Bitte prüfen und korrigieren. Leere Felder waren nicht lesbar.",
  ocr: "Automatisch erkannt (Texterkennung). Das klappt nicht immer: bitte alles genau prüfen und ergänzen.",
  manual: "Bitte die Angaben von der Banderole abtippen.",
};

/** Formular mit den von Claude gelesenen Werten. Erst nach Prüfen und «Speichern» geht das Garn in die Datenbank. */
export default function YarnForm({ barcode, reading, source, lines, onSaved, onCancel }: Props) {
  const [code, setCode] = useState(barcode ?? "");
  const [brand, setBrand] = useState(reading.brand ?? "");
  const [name, setName] = useState(reading.name ?? "");
  const [colorName, setColorName] = useState(reading.colorName ?? "");
  const [colorCode, setColorCode] = useState(reading.colorCode ?? "");
  const [weightClass, setWeightClass] = useState(toText(reading.weightClass));
  const [grams, setGrams] = useState(toText(reading.grams));
  const [meters, setMeters] = useState(toText(reading.meters));
  const [needleMin, setNeedleMin] = useState(toText(reading.needleMm?.min));
  const [needleMax, setNeedleMax] = useState(toText(reading.needleMm?.max));
  const [fibers, setFibers] = useState<FiberRow[]>(
    reading.fiber.length ? reading.fiber.map((f) => ({ material: f.material, percent: String(f.percent) })) : [{ material: "", percent: "" }],
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Vorschläge: bekannte Marken, Namen dieser Marke, und ob es die Garnlinie schon gibt.
  const brands = [...new Set(lines.map((l) => l.brand))];
  const namesOfBrand = lines.filter((l) => same(l.brand, brand)).map((l) => l.name);
  const knownLine = lines.find((l) => same(l.brand, brand) && same(l.name, name));
  const weight = WEIGHT_CLASSES.find((w) => String(w.id) === weightClass);

  function applyLine(line: YarnLine) {
    setBrand(line.brand);
    setName(line.name);
    setWeightClass(toText(line.weightClass));
    setGrams(toText(line.grams));
    setMeters(toText(line.meters));
    setNeedleMin(toText(line.needleMm?.min));
    setNeedleMax(toText(line.needleMm?.max));
    setFibers(line.fiber.length ? line.fiber.map((f) => ({ material: f.material, percent: String(f.percent) })) : [{ material: "", percent: "" }]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!normalizeGtin(code)) return setError("Bitte einen gültigen Strichcode angeben (Ziffern unter dem Strichcode).");
    if (!brand.trim() || !name.trim()) return setError("Marke und Name sind Pflicht.");

    const min = num(needleMin);
    const max = num(needleMax) ?? min;
    const body = {
      barcode: code,
      brand: brand.trim(),
      name: name.trim(),
      colorName: str(colorName),
      colorCode: str(colorCode),
      weightClass: weightClass === "" ? null : Number(weightClass),
      grams: num(grams),
      meters: num(meters),
      needleMm: min == null ? null : { min, max: max ?? min },
      fiber: fibers
        .filter((f) => f.material.trim() && f.percent.trim())
        .map((f) => ({ material: f.material.trim(), percent: Number(f.percent.replace(",", ".")) })),
    };

    setSaving(true);
    setError(null);
    const res = await fetch("/api/yarns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(data.error ?? "Speichern fehlgeschlagen.");
    onSaved(data.yarn as Yarn);
  }

  const field = "rounded-lg border border-zinc-300 px-3 py-2 w-full";
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <p className="text-zinc-600">{SOURCE_NOTE[source]}</p>
      {reading.dyeLot && (
        <p className="text-sm text-zinc-500">Partie {reading.dyeLot} (wird nicht gespeichert, gilt nur für dein Knäuel)</p>
      )}
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <Label text="Strichcode">
        <input className={`${field} font-mono`} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} readOnly={!!barcode} />
      </Label>
      <Label text="Marke *">
        <input className={field} list="brand-options" value={brand} onChange={(e) => setBrand(e.target.value)} />
        <datalist id="brand-options">
          {brands.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </Label>
      <Label text="Name *">
        <input className={field} list="name-options" value={name} onChange={(e) => setName(e.target.value)} />
        <datalist id="name-options">
          {namesOfBrand.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </Label>
      {knownLine && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          <span>
            «{knownLine.name}» kennen wir schon (andere Farbe). Stärke, Gewicht, Lauflänge, Faser und Nadel übernehmen?
          </span>
          <button type="button" className="shrink-0 rounded-md bg-emerald-700 px-3 py-1.5 text-white" onClick={() => applyLine(knownLine)}>
            Übernehmen
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Label text="Farbnummer">
          <input className={field} value={colorCode} onChange={(e) => setColorCode(e.target.value)} />
        </Label>
        <Label text="Farbname">
          <input className={field} value={colorName} onChange={(e) => setColorName(e.target.value)} />
        </Label>
      </div>
      <Label text="Stärke">
        <select className={field} value={weightClass} onChange={(e) => setWeightClass(e.target.value)}>
          <option value="">unbekannt</option>
          {WEIGHT_CLASSES.map((w) => (
            <option key={w.id} value={w.id}>
              {w.id} – {w.name}
            </option>
          ))}
        </select>
      </Label>
      <div className="grid grid-cols-2 gap-3">
        <Label text="Gewicht (g)">
          <input className={field} inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} />
        </Label>
        <Label text="Lauflänge (m)">
          <input className={field} inputMode="decimal" value={meters} onChange={(e) => setMeters(e.target.value)} />
        </Label>
        <Label text="Nadel von (mm)">
          <input className={field} inputMode="decimal" value={needleMin} onChange={(e) => setNeedleMin(e.target.value)} />
        </Label>
        <Label text="Nadel bis (mm)">
          <input className={field} inputMode="decimal" value={needleMax} onChange={(e) => setNeedleMax(e.target.value)} />
        </Label>
      </div>
      {weight && needleMin === "" && needleMax === "" && (
        <p className="flex items-center justify-between gap-3 text-sm text-zinc-600">
          <span>
            Üblich für Stärke {weight.id}: {weight.needleMm.min}–{weight.needleMm.max} mm (Craft Yarn Council)
          </span>
          <button
            type="button"
            className="shrink-0 underline"
            onClick={() => {
              setNeedleMin(String(weight.needleMm.min));
              setNeedleMax(String(weight.needleMm.max));
            }}
          >
            Übernehmen
          </button>
        </p>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm text-zinc-600">Faser</legend>
        {fibers.map((f, i) => (
          <div key={i} className="flex gap-2">
            <input
              className={`${field} w-20`}
              inputMode="decimal"
              placeholder="%"
              value={f.percent}
              onChange={(e) => setFibers(fibers.map((x, j) => (j === i ? { ...x, percent: e.target.value } : x)))}
            />
            <input
              className={field}
              placeholder="z. B. Merino"
              value={f.material}
              onChange={(e) => setFibers(fibers.map((x, j) => (j === i ? { ...x, material: e.target.value } : x)))}
            />
          </div>
        ))}
        <button type="button" className="self-start text-sm text-zinc-600 underline" onClick={() => setFibers([...fibers, { material: "", percent: "" }])}>
          + Faser
        </button>
      </fieldset>

      <div className="mt-2 flex gap-3">
        <button disabled={saving} className="flex-1 rounded-lg bg-zinc-900 px-4 py-3 text-white disabled:opacity-50">
          {saving ? "Speichere …" : "Speichern"}
        </button>
        <button type="button" className="rounded-lg border border-zinc-300 px-4 py-3" onClick={onCancel}>
          Abbrechen
        </button>
      </div>
    </form>
  );
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm text-zinc-600">
      {text}
      {children}
    </label>
  );
}
