"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, Icon, Kopfzeile, eingabeClass } from "@/app/ui/bausteine";
import { Seite } from "@/app/ui/seite";
import { mitAnbieter } from "./actions";

/**
 * Handy-Spalte im Lo-Fi-Stil. Optional mit Kopfzeile (Zurück, Titel). Login-Flows ohne Tab-Bar;
 * das Konto gehört zum Profil und hat die Tab-Bar (ohne aktiven Tab).
 */
export function AuthSeite({
  titel,
  zurueck,
  tabBar = false,
  children,
}: {
  titel?: string;
  zurueck?: string;
  tabBar?: boolean;
  children: ReactNode;
}) {
  return (
    <Seite tabBar={tabBar}>
      {titel && <Kopfzeile titel={titel} zurueck={zurueck} />}
      <div className="flex flex-1 flex-col gap-4 px-5 pt-2 pb-8">{children}</div>
    </Seite>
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
        className="absolute inset-y-0 right-1 cursor-pointer px-3 text-sm font-medium text-sand-800 hover:text-ink"
      >
        {sichtbar ? "Verbergen" : "Zeigen"}
      </button>
    </span>
  );
}

/** Meldung über dem Hauptknopf (Fehler oder Bestätigung). */
export function Meldung({ typ = "fehler", children }: { typ?: "fehler" | "erfolg"; children: ReactNode }) {
  const farbe = typ === "fehler" ? "bg-ziegel-100 text-ziegel-600" : "bg-salbei-100 text-ink";
  return (
    <p role={typ === "fehler" ? "alert" : "status"} className={`flex items-start gap-3 rounded-lg px-4 py-3 text-[13px] leading-[18px] font-medium ${farbe}`}>
      <Icon name={typ === "fehler" ? "warn" : "check"} size={20} />
      <span>{children}</span>
    </p>
  );
}

export function Trenner() {
  return (
    <div className="flex items-center gap-3 text-xs text-sand-800" aria-hidden>
      <span className="h-px flex-1 bg-sand-100" />
      oder
      <span className="h-px flex-1 bg-sand-100" />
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
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <span className="flex size-[72px] items-center justify-center rounded-full bg-blau-300 text-ink" aria-hidden>
          <Icon name="mail" />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-2xl leading-7 font-semibold text-text-primaer">Schau in dein Postfach</h2>
          <p className="text-sm leading-5 text-sand-800">{text}</p>
        </div>
      </div>
      {children}
      <p className="text-center text-xs text-sand-800">Keine Mail? Schau im Spam-Ordner nach.</p>
    </div>
  );
}
