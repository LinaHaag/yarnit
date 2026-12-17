"use client";

import { useId, useState } from "react";
import { BEGRIFFE, type Begriff } from "@/lib/begriffe";

/** Fachbegriff mit «?»: antippen zeigt eine kurze Erklärung darunter (Usability-Test P1-05). */
export function BegriffErklaert({ wort, text = wort }: { wort: Begriff; text?: string }) {
  const [offen, setOffen] = useState(false);
  const id = useId();
  return (
    <>
      <span className="inline-flex items-center gap-1">
        {text}
        <button
          type="button"
          aria-expanded={offen}
          aria-controls={id}
          aria-label={`Was heisst ${wort}?`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOffen(!offen);
          }}
          className="relative inline-flex size-5 cursor-pointer items-center justify-center rounded-full border border-current text-[11px] leading-none font-semibold text-sand-800 before:absolute before:-inset-3 hover:bg-sand-100"
        >
          ?
        </button>
      </span>
      <span id={id} hidden={!offen} className="mt-1 block rounded-md bg-sand-100 px-3 py-2 text-[13px] leading-[18px] font-normal tracking-normal text-sand-800 normal-case">
        {BEGRIFFE[wort]}
      </span>
    </>
  );
}
