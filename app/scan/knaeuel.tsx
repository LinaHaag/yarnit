"use client";

import { useId } from "react";

const TINTE = "#1e2130";

/** Hex-Farbe mit Weiss mischen (0 = unverändert, 1 = weiss). */
function aufhellen(hex: string, anteil: number): string {
  const n = parseInt(hex.slice(1), 16);
  const kanal = (v: number) => Math.round(v + (255 - v) * anteil);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(kanal);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/**
 * Wollknäuel als Sticker-Illustration: dunkle Umrandung, Stränge in zwei Tönen der Garnfarbe,
 * ein Band quer darüber, loser Faden und optional zwei Stricknadeln. Rein dekorativ.
 * Das eine Knäuel der App: Startseite, Scanner (in der Garnfarbe, grau ohne Farbe), Login und Registrieren.
 */
export function Knaeuel({
  size = 120,
  farbe = "#9a9ea8",
  nadeln = false,
  className = "",
}: {
  size?: number;
  farbe?: string;
  nadeln?: boolean;
  className?: string;
}) {
  const id = useId();
  const hell = aufhellen(farbe, 0.5);
  const strich = { fill: "none", stroke: TINTE, strokeWidth: 3.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden className={className}>
      <defs>
        <clipPath id={id}>
          <circle cx="58" cy="58" r="42" />
        </clipPath>
      </defs>
      <path d="M26 88c-12 4-20 9-17 15 4 7 30 2 44 9" {...strich} />
      <circle cx="58" cy="58" r="42" fill={farbe} />
      <g clipPath={`url(#${id})`}>
        <g fill="none" stroke={hell} strokeWidth="10" strokeLinecap="round">
          <path d="M40 54c6 18 6 34-2 52" />
          <path d="M68 54c6 18 6 34-2 52" />
          <path d="M62 10c10 8 16 18 18 30" />
          <path d="M88 14c8 8 12 16 13 26" />
        </g>
        <g {...strich}>
          <path d="M31 54c6 18 6 34-2 52" />
          <path d="M50 54c6 18 6 34-2 52" />
          <path d="M59 54c6 18 6 34-2 52" />
          <path d="M78 54c6 18 6 34-2 52" />
          <path d="M53 10c10 8 16 18 18 30" />
          <path d="M72 10c10 8 15 18 17 30" />
          <path d="M80 14c8 8 12 16 13 26" />
        </g>
        <path d="M8 50c26-22 68-26 100-8v20c-32-16-72-12-100 10z" fill={hell} {...{ stroke: TINTE, strokeWidth: 3.5, strokeLinejoin: "round" }} />
      </g>
      <circle cx="58" cy="58" r="42" {...strich} strokeWidth="4" />
      {nadeln && (
        <g>
          <path d="M84 36 104 13" {...strich} />
          <path d="M60 72 101 104" {...strich} />
          <circle cx="106" cy="11" r="6" fill="#f6b6c8" stroke={TINTE} strokeWidth="3" />
          <circle cx="104" cy="107" r="6" fill="#f6b6c8" stroke={TINTE} strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}
