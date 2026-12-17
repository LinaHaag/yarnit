"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Feld, Icon, IconKnopf, eingabeClass } from "@/app/ui/bausteine";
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
      <ul className="rounded-lg bg-white py-1">
        {zeilen.map((z) => (
          <li key={z.id ?? z.name} className="flex min-h-[52px] flex-wrap items-center gap-2 pr-1 pl-4 schmal:py-2 schmal:pr-4">
            <label htmlFor={`mass-${z.name}`} className="flex-1 text-[15px] font-semibold">{z.name}</label>
            <span className="flex items-center gap-1 rounded-md bg-creme-50 px-3">
              <input
                id={`mass-${z.name}`}
                inputMode="decimal"
                defaultValue={z.valueCm != null ? String(z.valueCm) : ""}
                placeholder="–"
                onBlur={(e) => speichern(z, e.target.value)}
                className="min-h-10 w-14 bg-transparent text-right text-[15px] font-medium outline-none"
              />
              <span className="text-[13px] text-sand-800">cm</span>
            </span>
            {!standard.includes(z.name) && z.id ? (
              <IconKnopf icon="loeschen" label={`${z.name} löschen`} onClick={() => ausfuehren(() => massLoeschen(z.id!), () => router.refresh())} />
            ) : (
              <span className="size-11 schmal:hidden" />
            )}
          </li>
        ))}
      </ul>
      <FehlerText fehler={fehler} />
      <Button stil="sekundaer" onClick={() => setNeu(true)}><Icon name="plus" size={20} /> Mass hinzufügen</Button>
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
            <input className={eingabeClass()} inputMode="decimal" value={wert} onChange={(e) => setWert(e.target.value)} placeholder="z. B. 16" />
          </Feld>
          <Button type="submit" laedt={laeuft}>Speichern</Button>
        </form>
      </Sheet>
    </>
  );
}
