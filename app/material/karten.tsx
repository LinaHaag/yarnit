import Link from "next/link";
import { Farbpunkt, Icon } from "@/app/ui/bausteine";
import { gramm, gramsTotal, metersTotal, zahl } from "@/lib/rechnen";
import type { StashYarn } from "@/lib/typen";

/** Eine Garnsorte. Mehrere Farben: Kopf mit Summen, darunter jede Farbe antippbar. */
export function SorteKarte({ name, brand, farben }: { name: string; brand: string; farben: StashYarn[] }) {
  const knaeuel = farben.reduce((n, f) => n + f.skeins, 0);
  const g = farben.reduce((n, f) => n + gramsTotal(f), 0);
  const m = farben.reduce((n, f) => n + metersTotal(f), 0);
  const kopf = (
    <>
      <span className="flex items-center gap-2.5">
        <Farbpunkt farbe={farben.length === 1 ? farben[0].colorHex : null} size={22} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{name}</span>
          {brand && <span className="block truncate text-xs text-text-hinweis">{brand}{farben.length === 1 && farben[0].colorName ? ` – ${farben[0].colorName}` : ""}</span>}
        </span>
        <span className="text-base font-semibold">{zahl(knaeuel, 1)}×</span>
      </span>
      <span className="mt-2 grid grid-cols-2 gap-2 text-xs text-text-hinweis">
        <span>
          Gewicht insgesamt
          <span className="block text-base font-semibold text-ink">{g ? gramm(g) : "–"}</span>
        </span>
        <span className="border-l border-grau-200 pl-3">
          Lauflänge insgesamt
          <span className="block text-base font-semibold text-ink">{m ? `${zahl(m, 0)} m` : "–"}</span>
        </span>
      </span>
    </>
  );
  if (farben.length === 1)
    return (
      <Link href={`/material/garn/${farben[0].id}`} className="block rounded-l border border-grau-200 p-3">
        {kopf}
      </Link>
    );
  return (
    <div className="rounded-l border border-grau-200">
      <Link href={`/material/garn/${farben[0].id}`} className="block p-3">
        {kopf}
      </Link>
      <ul>
        {farben.map((f) => (
          <li key={f.id}>
            <Link href={`/material/garn/${f.id}`} className="flex min-h-12 items-center gap-2.5 border-t border-grau-200 px-3">
              <Farbpunkt farbe={f.colorHex} size={18} />
              <span className="flex-1 text-sm">{[f.colorCode, f.colorName].filter(Boolean).join(" ") || "Ohne Farbname"}</span>
              <span className="rounded-s bg-grau-100 px-1.5 py-0.5 text-xs">{zahl(f.skeins, 1)}×</span>
              <Icon name="weiter" size={18} className="text-grau-500" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
