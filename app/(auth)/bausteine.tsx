"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, Icon, eingabeClass } from "@/app/scan/ui";
import { mitAnbieter } from "./actions";
import { WollSzene } from "./login-kopf";

/** Handy-Spalte wie beim Scanner. Optional mit Kopfzeile und Zurück-Link, auf Wunsch über der kompakten Woll-Szene. */
export function AuthSeite({
  titel,
  zurueck,
  szene = false,
  children,
}: {
  titel?: string;
  zurueck?: string;
  szene?: boolean;
  children: ReactNode;
}) {
  const kopfzeile = titel && (
    <header className={`flex items-center gap-1 px-1 py-2 ${szene ? "absolute inset-x-0 top-0" : ""}`}>
      {zurueck ? (
        <Link
          href={zurueck}
          aria-label="Zurück"
          className={`flex size-11 items-center justify-center rounded-full text-text-primaer ${szene ? "bg-hintergrund-flaeche/70" : ""}`}
        >
          <Icon name="back" />
        </Link>
      ) : (
        <span className="size-11" />
      )}
      <h1 className="flex-1 text-center text-base leading-6 font-semibold text-text-primaer">{titel}</h1>
      <span className="size-11" />
    </header>
  );
  return (
    <div className="flex flex-1 justify-center bg-hintergrund-gedaempft">
      <div className="flex min-h-dvh w-full max-w-[430px] flex-col bg-hintergrund-seite">
        {szene ? (
          <div className="relative">
            <WollSzene kompakt />
            {kopfzeile}
          </div>
        ) : (
          kopfzeile
        )}
        <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-6">{children}</main>
      </div>
    </div>
  );
}

/** Hauptknopf eines Formulars: zeigt «Lädt …», solange die Aktion läuft. */
export function Absenden({ children, stil = "primaer" }: { children: ReactNode; stil?: "primaer" | "sekundaer" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" stil={stil} laedt={pending} className="w-full">
      {children}
    </Button>
  );
}

/** Passwortfeld mit «Zeigen» / «Verbergen». */
export function PasswortEingabe({
  name,
  autoComplete,
  fehler,
  placeholder = "Passwort",
}: {
  name: string;
  autoComplete: string;
  fehler?: boolean;
  placeholder?: string;
}) {
  const [sichtbar, setSichtbar] = useState(false);
  return (
    <span className="relative flex">
      <input
        name={name}
        type={sichtbar ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        aria-invalid={fehler || undefined}
        className={`${eingabeClass(fehler)} pr-24`}
      />
      <button
        type="button"
        onClick={() => setSichtbar((s) => !s)}
        className="absolute inset-y-0 right-1 cursor-pointer px-3 text-sm font-semibold text-text-marke"
      >
        {sichtbar ? "Verbergen" : "Zeigen"}
      </button>
    </span>
  );
}

/** Meldung über dem Hauptknopf (Fehler oder Bestätigung). */
export function Meldung({ typ = "fehler", children }: { typ?: "fehler" | "erfolg"; children: ReactNode }) {
  const farbe = typ === "fehler" ? "bg-status-fehler-weich text-status-fehler" : "bg-status-erfolg-weich text-status-erfolg";
  return (
    <p role={typ === "fehler" ? "alert" : "status"} className={`flex items-start gap-2 rounded-s px-3 py-2.5 text-sm leading-5 ${farbe}`}>
      {typ === "fehler" ? <Icon name="warn" size={18} /> : <span aria-hidden>✓</span>}
      <span>{children}</span>
    </p>
  );
}

export function Trenner() {
  return (
    <div className="flex items-center gap-3 text-sm text-text-hinweis" aria-hidden>
      <span className="h-px flex-1 bg-line" />
      oder
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** «Mit Apple / Google …» – startet die Anmeldung beim Anbieter. */
export function Anbieter({ verb }: { verb: "anmelden" | "registrieren" }) {
  return (
    <form action={mitAnbieter} className="flex flex-col gap-3">
      <AnbieterKnopf wert="apple">Mit Apple {verb}</AnbieterKnopf>
      <AnbieterKnopf wert="google">Mit Google {verb}</AnbieterKnopf>
    </form>
  );
}

function AnbieterKnopf({ wert, children }: { wert: string; children: ReactNode }) {
  const { pending, data } = useFormStatus();
  return (
    <Button type="submit" name="anbieter" value={wert} stil="sekundaer" laedt={pending && data?.get("anbieter") === wert} disabled={pending} className="w-full">
      {children}
    </Button>
  );
}

/** Bestätigung nach einer Mail: «Schau in dein Postfach». */
export function Postfach({ text, children }: { text: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-tuerkis-weich text-3xl text-text-marke" aria-hidden>
          ✓
        </span>
        <h2 className="text-2xl leading-8 font-semibold text-text-primaer">Schau in dein Postfach</h2>
        <p className="text-base leading-6 text-text-sekundaer">{text}</p>
      </div>
      {children}
      <p className="rounded-s bg-hintergrund-zart px-3 py-2.5 text-sm text-text-hinweis">Keine Mail? Schau im Spam-Ordner nach.</p>
    </div>
  );
}
