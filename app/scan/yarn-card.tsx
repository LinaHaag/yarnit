import { WEIGHT_CLASSES, type Yarn } from "@/lib/yarn-schema";

export default function YarnCard({ yarn }: { yarn: Yarn }) {
  const weight = WEIGHT_CLASSES.find((w) => w.id === yarn.weightClass);
  const color = [yarn.colorCode, yarn.colorName].filter(Boolean).join(" · ");
  const rows: [string, string | null][] = [
    ["Farbe", color || null],
    ["Stärke", weight ? `${weight.id} – ${weight.name}` : null],
    ["Knäuel", [yarn.grams && `${yarn.grams} g`, yarn.meters && `${yarn.meters} m`].filter(Boolean).join(" / ") || null],
    ["Faser", yarn.fiber.map((f) => `${f.percent}% ${f.material}`).join(", ") || null],
    [
      "Nadel",
      yarn.needleMm
        ? yarn.needleMm.min === yarn.needleMm.max
          ? `${yarn.needleMm.min} mm`
          : `${yarn.needleMm.min}–${yarn.needleMm.max} mm`
        : null,
    ],
    ["Strichcode", yarn.barcode],
  ];
  return (
    <div className="rounded-xl border border-zinc-200 p-4">
      <p className="text-sm text-zinc-500">{yarn.brand}</p>
      <p className="text-lg font-semibold">{yarn.name}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-zinc-500">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}
