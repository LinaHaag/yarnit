import Link from "next/link";
import { Garnkreis, Icon } from "@/app/ui/bausteine";
import { gramm, gramsTotal, metersTotal, zahl } from "@/lib/rechnen";
import type { StashYarn } from "@/lib/typen";

/** Mengen-Badge rechts, z. B. «8×» (Hi-Fi «Mengenzeile»). */
function Menge({ wert, hell = false }: { wert: number; hell?: boolean }) {
  return <span className={`shrink-0 rounded-sm px-2 py-1 text-xs font-medium text-sand-800 ${hell ? "bg-white" : "bg-creme-50"}`}>{zahl(wert, 1)}×</span>;
}

/**
 * Eine Garnsorte (Hi-Fi «Material V7»). Eine Farbe: Garnkreis vor dem Namen. Mehrere Farben: Garn-Icon, Summen,
 * darunter jede Farbe als eigene Zeile. `fotos`: signierte Links zu den Garnfotos (nach photoPath).
 */
export function SorteKarte({ name, brand, farben, fotos = {} }: { name: string; brand: string; farben: StashYarn[]; fotos?: Record<string, string> }) {
  const knaeuel = farben.reduce((n, f) => n + f.skeins, 0);
  const g = farben.reduce((n, f) => n + gramsTotal(f), 0);
  const m = farben.reduce((n, f) => n + metersTotal(f), 0);
  const eine = farben.length === 1 ? farben[0] : null;
  const foto = (f: StashYarn) => (f.photoPath ? fotos[f.photoPath] : null);
  const kopf = (
    <>
      <span className="flex items-center gap-3">
        {eine ? <Garnkreis farbe={eine.colorHex} foto={foto(eine)} size={36} /> : <Icon name="garn" size={20} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{name}</span>
          {brand && (
            <span className="block truncate text-xs text-sand-800">
              {brand}
              {eine && eine.colorName ? `, ${eine.colorName}` : ""}
            </span>
          )}
        </span>
        <Menge wert={knaeuel} />
      </span>
      <span className="mt-3 grid grid-cols-2 gap-3 text-xs text-sand-800">
        <span>
          Gewicht insgesamt
          <span className="block pt-0.5 text-[15px] font-semibold text-ink">{g ? gramm(g) : "–"}</span>
        </span>
        <span>
          Lauflänge insgesamt
          <span className="block pt-0.5 text-[15px] font-semibold text-ink">{m ? `${zahl(m, 0)} m` : "–"}</span>
        </span>
      </span>
    </>
  );
  if (eine)
    return (
      <Link href={`/material/garn/${eine.id}`} className="block rounded-lg bg-white p-4 hover:bg-sand-100">
        {kopf}
      </Link>
    );
  return (
    <div className="rounded-lg bg-white p-4">
      <Link href={`/material/garn/${farben[0].id}`} className="block">
        {kopf}
      </Link>
      <ul className="flex flex-col gap-2 pt-3">
        {farben.map((f) => (
          <li key={f.id}>
            <Link href={`/material/garn/${f.id}`} className="flex min-h-12 items-center gap-3 rounded-md bg-creme-50 px-3 py-2 hover:bg-sand-100">
              <Garnkreis farbe={f.colorHex} foto={foto(f)} size={36} />
              <span className="flex-1 text-[13px] font-medium">{[f.colorCode, f.colorName].filter(Boolean).join(" ") || "Ohne Farbname"}</span>
              <Menge wert={f.skeins} hell />
              <Icon name="weiter" size={20} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Linie vor dem Gruppentitel: je dicker das Garn, desto dicker der Strich (Hi-Fi «Gruppentitel»). */
const STRICH: Record<string, string> = { duenn: "h-0.5", mittel: "h-1", "eher-dick": "h-1.5", dick: "h-2", ohne: "h-0.5" };

/** Gruppentitel im Material, z. B. «— Dünn 2 … Nadel bis 3,5 mm». */
export function Gruppentitel({ id, name, anzahl, nadel }: { id: string; name: string; anzahl: number; nadel: string }) {
  return (
    <div className="flex items-center gap-2 pt-1 text-[13px]">
      <span className={`w-5 rounded-full bg-ink ${STRICH[id] ?? "h-0.5"}`} aria-hidden />
      <span className="font-semibold">{name}</span>
      <span className="rounded-sm bg-white px-2 py-0.5 text-xs font-medium text-sand-800">{anzahl}</span>
      <span className="ml-auto text-xs text-sand-800">{nadel}</span>
    </div>
  );
}
