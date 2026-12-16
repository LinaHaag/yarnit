"use client";

import { useEffect, useRef } from "react";

const ZEILE = 40; // Höhe einer Zeile in px

/**
 * Zahlenrad wie beim Wecker: wischen/scrollen, antippen oder Pfeiltasten.
 * Für Screenreader ein «spinbutton» mit dem gewählten Wert als Text.
 */
export function Zahlenrad<T>({
  label,
  werte,
  wert,
  onChange,
  format,
  zeilen = 5,
}: {
  label: string;
  werte: readonly T[];
  wert: T;
  onChange: (wert: T) => void;
  format: (wert: T) => string;
  /** Sichtbare Zeilen (ungerade), die mittlere ist gewählt. */
  zeilen?: 3 | 5;
}) {
  const rand = ((zeilen - 1) / 2) * ZEILE;
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Solange das Rad sich selbst dreht (nach Antippen oder Wertänderung von aussen), zählt Scrollen nicht als Auswahl.
  const selbst = useRef<{ ziel: number; bis: number } | null>(null);
  const index = Math.max(0, werte.indexOf(wert));
  const aktuell = useRef({ index, werte, onChange });
  useEffect(() => {
    aktuell.current = { index, werte, onChange };
  });

  function dreheZu(i: number) {
    const el = ref.current;
    if (!el || Math.abs(el.scrollTop - i * ZEILE) < 2) return;
    selbst.current = { ziel: i, bis: Date.now() + 800 };
    el.scrollTo({ top: i * ZEILE, behavior: "smooth" });
  }

  // Gewählten Wert ins Bild drehen (beim Start ohne Animation).
  const erstes = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (erstes.current) {
      erstes.current = false;
      el.scrollTop = index * ZEILE;
      return;
    }
    dreheZu(index);
  }, [index]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function waehle(i: number) {
    const j = Math.max(0, Math.min(werte.length - 1, i));
    if (j !== index) onChange(werte[j]);
    dreheZu(j);
  }

  function beimScrollen(el: HTMLDivElement) {
    clearTimeout(timer.current);
    const s = selbst.current;
    if (s) {
      if (Math.abs(el.scrollTop - s.ziel * ZEILE) < 2 || Date.now() > s.bis) selbst.current = null;
      else return;
    }
    timer.current = setTimeout(() => {
      const { index: jetzt, werte: w, onChange: melde } = aktuell.current;
      const i = Math.max(0, Math.min(w.length - 1, Math.round(el.scrollTop / ZEILE)));
      if (i !== jetzt) melde(w[i]);
    }, 120);
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-1">
      {zeilen === 5 && <span className="text-xs leading-4 font-medium text-text-hinweis">{label}</span>}
      <div className="relative w-full" style={{ height: ZEILE * zeilen }}>
        {/* Auswahl-Band in der Mitte */}
        <div className="pointer-events-none absolute inset-x-0 rounded-md bg-tuerkis-weich" style={{ top: rand, height: ZEILE }} />
        <div
          ref={ref}
          role="spinbutton"
          tabIndex={0}
          aria-label={label}
          aria-valuenow={index}
          aria-valuemin={0}
          aria-valuemax={werte.length - 1}
          aria-valuetext={format(werte[index])}
          onKeyDown={(e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            waehle(index + (e.key === "ArrowUp" ? -1 : 1));
          }}
          onScroll={(e) => beimScrollen(e.currentTarget)}
          className="relative h-full snap-y snap-mandatory overflow-y-scroll rounded-md outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-rahmen-fokus [&::-webkit-scrollbar]:hidden"
          style={{
            paddingBlock: rand,
            maskImage: "linear-gradient(transparent, #000 30%, #000 70%, transparent)",
            WebkitMaskImage: "linear-gradient(transparent, #000 30%, #000 70%, transparent)",
          }}
        >
          {werte.map((w, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={() => waehle(i)}
              className={`flex w-full snap-center items-center justify-center text-lg transition-colors ${
                i === index ? "font-semibold text-text-primaer" : "text-text-hinweis"
              }`}
              style={{ height: ZEILE }}
            >
              {format(w)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
