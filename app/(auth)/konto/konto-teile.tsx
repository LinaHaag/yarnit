"use client";

import { useActionState, useState } from "react";
import { BottomSheet, Button, Feld, eingabeClass } from "@/app/ui/bausteine";
import { abmelden, kontoLoeschen, passwortAendern, type FormStatus } from "../actions";
import { Absenden, Meldung, PasswortEingabe } from "../bausteine";

/** «Abmelden» mit Bestätigung im Bottom-Sheet. */
export function AbmeldenKnopf() {
  const [offen, setOffen] = useState(false);
  return (
    <>
      <Button stil="sekundaer" className="w-full" onClick={() => setOffen(true)}>
        Abmelden
      </Button>
      {offen && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-ink/40" onClick={() => setOffen(false)}>
          <div className="w-full max-w-[430px]" role="dialog" aria-modal aria-labelledby="abmelden-titel" onClick={(e) => e.stopPropagation()}>
            <BottomSheet>
              <h2 id="abmelden-titel" className="text-xl font-semibold text-text-primaer">Abmelden?</h2>
              <p className="text-center text-base text-text-sekundaer">
                Dein Garn, deine Projekte und Patterns bleiben gespeichert. Du kannst dich jederzeit wieder anmelden.
              </p>
              <form action={abmelden} className="flex w-full flex-col gap-2 pt-1">
                <Absenden>Abmelden</Absenden>
                <Button type="button" stil="text" onClick={() => setOffen(false)}>
                  Abbrechen
                </Button>
              </form>
            </BottomSheet>
          </div>
        </div>
      )}
    </>
  );
}

const START: FormStatus = {};

export function PasswortAendernFormular() {
  const [status, aktion] = useActionState(passwortAendern, START);
  return (
    <form action={aktion} className="flex flex-col gap-4" noValidate key={status.info}>
      <Feld label="Aktuelles Passwort">
        <PasswortEingabe name="aktuell" autoComplete="current-password" />
      </Feld>
      <Feld label="Neues Passwort" hinweis="Mindestens 8 Zeichen">
        <PasswortEingabe name="passwort" autoComplete="new-password" placeholder="Neues Passwort" />
      </Feld>
      <Feld label="Neues Passwort wiederholen">
        <PasswortEingabe name="passwort2" autoComplete="new-password" placeholder="Neues Passwort wiederholen" />
      </Feld>
      {status.fehler && <Meldung>{status.fehler}</Meldung>}
      {status.info && <Meldung typ="erfolg">{status.info}</Meldung>}
      <Absenden>Passwort speichern</Absenden>
    </form>
  );
}

export function KontoLoeschenFormular({ mitPasswort }: { mitPasswort: boolean }) {
  const [status, aktion] = useActionState(kontoLoeschen, START);
  return (
    <form action={aktion} className="flex flex-1 flex-col gap-4" noValidate>
      {mitPasswort ? (
        <Feld label="Passwort zur Bestätigung">
          <PasswortEingabe name="passwort" autoComplete="current-password" fehler={Boolean(status.fehler)} />
        </Feld>
      ) : (
        <Feld label="Tippe LÖSCHEN ein, um zu bestätigen">
          <input name="bestaetigung" autoComplete="off" autoCapitalize="characters" placeholder="LÖSCHEN" required className={eingabeClass(Boolean(status.fehler))} />
        </Feld>
      )}
      {status.fehler && <Meldung>{status.fehler}</Meldung>}
      <div className="mt-auto flex flex-col gap-2">
        <Absenden>Konto endgültig löschen</Absenden>
      </div>
    </form>
  );
}
