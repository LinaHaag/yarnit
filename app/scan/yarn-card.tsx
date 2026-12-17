import type { ReactNode } from "react";
import { BegriffErklaert } from "@/app/ui/begriff";
import type { Begriff } from "@/lib/begriffe";
import type { Yarn } from "@/lib/yarn-schema";
import { GARNDICKE } from "@/lib/garndicke";
import { Icon } from "@/app/ui/bausteine";

type Fiber = { material: string; percent: number };
const zahl = (n: number) => String(n);

export const formatFarbe = (code: string | null, name: string | null) => [code, name].filter(Boolean).join(" · ") || null;
export const formatGarndicke = (klasse: number | null) => (klasse == null ? null : (GARNDICKE[klasse] ?? null));
export const formatNadel = (n: { min: number; max: number } | null) =>
  n ? (n.min === n.max ? `${zahl(n.min)} mm` : `${zahl(n.min)}–${zahl(n.max)} mm`) : null;
export const formatLauflaenge = (grams: number | null, meters: number | null) =>
  [grams != null && `${zahl(grams)} g`, meters != null && `${zahl(meters)} m`].filter(Boolean).join(" / ") || null;
export const formatFaser = (fiber: Fiber[]) => fiber.map((f) => `${zahl(f.percent)} % ${f.material}`).join(", ") || null;

/** Eine Zeile der Ergebnis-Karte: kleines Label, Wert, rechts optional ein Bearbeiten-Knopf. */
export function KartenZeile({
  label,
  wert,
  leer = "Nicht erkannt",
  onBearbeiten,
  children,
  begriff,
}: {
  label: string;
  /** Fachbegriff mit «?» zum Erklären. */
  begriff?: Begriff;
  wert?: ReactNode;
  leer?: string;
  onBearbeiten?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 py-2">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-xs leading-4 font-medium tracking-[0.2px] text-text-hinweis">{begriff ? <BegriffErklaert wort={begriff} text={label} /> : label}</span>
        {children ??
          (wert ? (
            <span className="text-base leading-6 text-text-primaer">{wert}</span>
          ) : (
            <span className="text-base leading-6 text-text-hinweis italic">{leer}</span>
          ))}
      </div>
      {onBearbeiten && (
        <button
          type="button"
          aria-label={`${label} bearbeiten`}
          onClick={onBearbeiten}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-grau-100"
        >
          <Icon name="edit" size={20} />
        </button>
      )}
    </div>
  );
}

export function Karte({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col divide-y divide-grau-200 rounded-lg bg-white px-3 py-1">
      {children}
    </div>
  );
}

/** Gespeichertes Garn, nur lesen. */
export default function YarnCard({ yarn, ohneKennzahlen = false }: { yarn: Yarn; ohneKennzahlen?: boolean }) {
  return (
    <Karte>
      {!ohneKennzahlen && <KartenZeile label="Hersteller · Name" wert={`${yarn.brand} · ${yarn.name}`} />}
      {!ohneKennzahlen && <KartenZeile label="Farbe" wert={formatFarbe(yarn.colorCode, yarn.colorName)} leer="Keine Angabe" />}
      <KartenZeile label="Garndicke" begriff="Garndicke" wert={formatGarndicke(yarn.weightClass)} leer="Keine Angabe" />
      {!ohneKennzahlen && <KartenZeile label="Nadelstärke" wert={formatNadel(yarn.needleMm)} leer="Keine Angabe" />}
      {!ohneKennzahlen && <KartenZeile label="Lauflänge" begriff="Lauflänge" wert={formatLauflaenge(yarn.grams, yarn.meters)} leer="Keine Angabe" />}
      <KartenZeile label="Zusammensetzung" wert={formatFaser(yarn.fiber)} leer="Keine Angabe" />
      <KartenZeile label="Strichcode" wert={<span className="font-mono">{yarn.barcode}</span>} />
    </Karte>
  );
}
