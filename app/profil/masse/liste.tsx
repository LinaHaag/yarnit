"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Feld, IconKnopf, eingabeClass } from "@/app/ui/bausteine";
import { Sheet } from "@/app/ui/interaktiv";
import { FehlerText, useAktion } from "@/app/material/teile";
import { massLoeschen, massSpeichern } from "@/app/aktionen/profil";

type Zeile = { id: string | null; name: string; valueCm: number | null; sort: number };
const zahlAus = (s: string) => (s.trim() ? Number(s.replace(",", ".")) : null);

/** Liste der Masse: Wert direkt eintippen (speichert beim Verlassen des Felds), eigene Masse hinzufügen und löschen. */
export default function MasseListe({ zeilen, standard }: { zeilen: Zeile[]; standard: string[] }) {
  const router = useRouter();
  const [neu, setNeu] = useState(false);
  const [name, setName] = useState("");
  const [wert, setWert] = useState("");
  const { laeuft, fehler, ausfuehren, setFehler } = useAktion();

  const speichern = (z: Zeile, roh: string) => {
    const v = zahlAus(roh);
    if (v === z.valueCm) return;
    if (v != null && !(v > 0 && v <= 500)) return setFehler("Bitte gib einen Wert zwischen 0 und 500 cm ein.");
    if (!z.id && v == null) return;
    ausfuehren(() => massSpeichern(z.id, { name: z.name, valueCm: v, sort: z.sort }), () => router.refresh());
  };

  return (
    <>
      <ul className="rounded-l border border-grau-200">
        {zeilen.map((z) => (
          <li key={z.id ?? z.name} className="flex min-h-14 items-center gap-3 border-b border-grau-200 px-3 last:border-b-0">
            <label htmlFor={`mass-${z.name}`} className="flex-1 text-sm font-medium">{z.name}</label>
            <span className="flex items-center gap-1 rounded-m bg-grau-100 px-2">
              <input
                id={`mass-${z.name}`}
                inputMode="decimal"
                defaultValue={z.valueCm != null ? String(z.valueCm).replace(".", ",") : ""}
                placeholder="–"
                onBlur={(e) => speichern(z, e.target.value)}
                className="min-h-10 w-14 bg-transparent text-right text-base font-semibold outline-none"
              />
              <span className="text-sm text-text-hinweis">cm</span>
            </span>
            {!standard.includes(z.name) && z.id ? (
              <IconKnopf icon="loeschen" label={`${z.name} löschen`} onClick={() => ausfuehren(() => massLoeschen(z.id!), () => router.refresh())} />
            ) : (
              <span className="size-11" />
            )}
          </li>
        ))}
      </ul>
      <FehlerText fehler={fehler} />
      <Button stil="sekundaer" onClick={() => setNeu(true)}>Mass hinzufügen</Button>
      <Sheet offen={neu} onClose={() => setNeu(false)} titel="Mass hinzufügen">
        <form
          className="flex flex-col gap-3 pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            const v = zahlAus(wert);
            ausfuehren(() => massSpeichern(null, { name, valueCm: v, sort: 100 + zeilen.length }), () => {
              setNeu(false);
              setName("");
              setWert("");
              router.refresh();
            });
          }}
        >
          <Feld label="Name">
            <input className={eingabeClass()} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Handgelenk" autoFocus />
          </Feld>
          <Feld label="Wert in cm (optional)">
            <input className={eingabeClass()} inputMode="decimal" value={wert} onChange={(e) => setWert(e.target.value)} />
          </Feld>
          <Button type="submit" laedt={laeuft}>Speichern</Button>
        </form>
      </Sheet>
    </>
  );
}
