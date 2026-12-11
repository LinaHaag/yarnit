"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Feld, Knaeuel, eingabeClass } from "@/app/scan/ui";
import { anmelden, neuesPasswort, passwortVergessen, registrieren, type FormStatus } from "./actions";
import { Absenden, Anbieter, Meldung, PasswortEingabe, Postfach, Trenner } from "./bausteine";

const START: FormStatus = {};
const linkClass = "font-semibold text-text-marke";

function Logo({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 pt-8 pb-2 text-center">
      <Knaeuel size={80} farbe="#7dd3dc" />
      <h1 className="text-[28px] leading-9 font-semibold text-text-primaer">Yarnit</h1>
      <p className="text-base leading-6 text-text-sekundaer">{text}</p>
    </div>
  );
}

export function LoginFormular({ hinweis }: { hinweis?: { typ: "fehler" | "erfolg"; text: string } }) {
  const [status, aktion] = useActionState(anmelden, START);
  return (
    <>
      <Logo text="Schön, dass du da bist. Melde dich an, um dein Garn und deine Projekte zu sehen." />
      {hinweis && !status.fehler && <Meldung typ={hinweis.typ}>{hinweis.text}</Meldung>}
      <form action={aktion} className="flex flex-col gap-4" noValidate>
        <Feld label="E-Mail">
          <input name="email" type="email" autoComplete="email" inputMode="email" placeholder="name@beispiel.ch" required defaultValue={status.email} className={eingabeClass()} />
        </Feld>
        <Feld label="Passwort">
          <PasswortEingabe key={status.fehler} name="passwort" autoComplete="current-password" fehler={Boolean(status.fehler)} />
        </Feld>
        {status.fehler && <Meldung>{status.fehler}</Meldung>}
        <Link href="/passwort-vergessen" className={`self-end text-sm ${linkClass}`}>
          Passwort vergessen?
        </Link>
        <Absenden>Anmelden</Absenden>
      </form>
      <Trenner />
      <Anbieter verb="anmelden" />
      <p className="mt-auto pt-6 text-center text-sm text-text-sekundaer">
        Noch kein Konto?{" "}
        <Link href="/registrieren" className={linkClass}>
          Registrieren
        </Link>
      </p>
    </>
  );
}

export function RegistrierenFormular() {
  const [status, aktion] = useActionState(registrieren, START);
  if (status.gesendet)
    return (
      <Postfach text={<>Wenn <strong>{status.email}</strong> neu bei Yarnit ist, haben wir dir einen Link geschickt. Bestätige damit deine E-Mail, dann geht es los.</>}>
        <p className="text-center text-sm text-text-sekundaer">
          Schon ein Konto?{" "}
          <Link href="/login" className={linkClass}>
            Anmelden
          </Link>
        </p>
      </Postfach>
    );
  return (
    <>
      <div className="flex flex-col gap-2 pt-2">
        <h2 className="text-2xl leading-8 font-semibold text-text-primaer">Willkommen bei Yarnit</h2>
        <p className="text-base leading-6 text-text-sekundaer">Leg ein Konto an, damit dein Garn und deine Projekte auf allen Geräten da sind.</p>
      </div>
      <form action={aktion} className="flex flex-col gap-4" noValidate>
        <Feld label="Name">
          <input name="name" autoComplete="given-name" placeholder="Wie sollen wir dich nennen?" required defaultValue={status.name} className={eingabeClass()} />
        </Feld>
        <Feld label="E-Mail">
          <input name="email" type="email" autoComplete="email" inputMode="email" placeholder="name@beispiel.ch" required defaultValue={status.email} className={eingabeClass()} />
        </Feld>
        <Feld label="Passwort" hinweis="Mindestens 8 Zeichen">
          <PasswortEingabe name="passwort" autoComplete="new-password" />
        </Feld>
        {status.fehler && <Meldung>{status.fehler}</Meldung>}
        <Absenden>Konto erstellen</Absenden>
      </form>
      <Trenner />
      <Anbieter verb="registrieren" />
      <p className="mt-auto pt-6 text-center text-xs text-text-hinweis">
        Mit dem Registrieren akzeptierst du die Nutzungsbedingungen und die Datenschutzerklärung.
      </p>
      <p className="text-center text-sm text-text-sekundaer">
        Schon ein Konto?{" "}
        <Link href="/login" className={linkClass}>
          Anmelden
        </Link>
      </p>
    </>
  );
}

export function PasswortVergessenFormular() {
  const [status, aktion, laeuft] = useActionState(passwortVergessen, START);
  if (status.gesendet)
    return (
      <Postfach text={<>Falls es ein Konto mit <strong>{status.email}</strong> gibt, haben wir dir einen Link zum Zurücksetzen geschickt.</>}>
        <form action={aktion}>
          <input type="hidden" name="email" value={status.email} />
          <button type="submit" disabled={laeuft} className="w-full cursor-pointer py-3 text-base font-semibold text-text-sekundaer">
            {laeuft ? "Wird gesendet …" : "Erneut senden"}
          </button>
        </form>
      </Postfach>
    );
  return (
    <>
      <div className="flex flex-col gap-2 pt-2">
        <h2 className="text-2xl leading-8 font-semibold text-text-primaer">Passwort zurücksetzen</h2>
        <p className="text-base leading-6 text-text-sekundaer">Gib deine E-Mail ein. Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.</p>
      </div>
      <form action={aktion} className="flex flex-col gap-4" noValidate>
        <Feld label="E-Mail">
          <input name="email" type="email" autoComplete="email" inputMode="email" placeholder="name@beispiel.ch" required defaultValue={status.email} className={eingabeClass()} />
        </Feld>
        {status.fehler && <Meldung>{status.fehler}</Meldung>}
        <Absenden>Link senden</Absenden>
      </form>
      <Link href="/login" className="py-3 text-center text-base font-semibold text-text-sekundaer">
        Zurück zur Anmeldung
      </Link>
    </>
  );
}

export function NeuesPasswortFormular({ email }: { email: string }) {
  const [status, aktion] = useActionState(neuesPasswort, START);
  return (
    <>
      <div className="flex flex-col gap-2 pt-2">
        <h2 className="text-2xl leading-8 font-semibold text-text-primaer">Neues Passwort</h2>
        <p className="text-base leading-6 text-text-sekundaer">Wähle ein neues Passwort für {email}.</p>
      </div>
      <form action={aktion} className="flex flex-col gap-4" noValidate>
        <Feld label="Neues Passwort" hinweis="Mindestens 8 Zeichen">
          <PasswortEingabe name="passwort" autoComplete="new-password" />
        </Feld>
        <Feld label="Passwort wiederholen">
          <PasswortEingabe name="passwort2" autoComplete="new-password" placeholder="Passwort wiederholen" />
        </Feld>
        {status.fehler && <Meldung>{status.fehler}</Meldung>}
        <Absenden>Passwort speichern</Absenden>
      </form>
    </>
  );
}
