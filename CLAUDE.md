# Yarnit

@AGENTS.md

## Projektkontext in `docs/`

Im Ordner [`docs/`](docs/) sammeln wir den Kontext zum Projekt (z. B. Ziele, Features, Architektur, Entscheidungen, Datenmodell).

- **Lesen:** Lies vor jeder Aufgabe die für die Aufgabe relevanten Dateien in `docs/`. Fang mit [`docs/README.md`](docs/README.md) an, dort steht eine Übersicht aller Dateien.
- **Aktuell halten:** Wenn sich durch deine Arbeit etwas ändert, das in `docs/` beschrieben ist (oder beschrieben sein sollte), passe die betroffene Datei im selben Schritt an. Neue Themen bekommen eine eigene Datei, die du in der Übersicht in `docs/README.md` einträgst.
- **Widersprüche:** Wenn Code und `docs/` nicht zusammenpassen, weise darauf hin, statt stillschweigend eines von beiden zu ändern.

<!-- Weitere Abschnitte folgen. -->

## Stand des Projekts (zuletzt aktualisiert: 11.12.2026)

Kurzüberblick, damit niemand doppelt baut. Details stehen in den verlinkten Dateien in `docs/`.
**Halte diesen Abschnitt aktuell:** Wenn du eine Funktion fertig baust, etwas Grosses umbaust oder eine Entscheidung
triffst, passe die Liste hier im selben Commit an (Datum oben mitändern).

**Branches:** `main` ist der gemeinsame Stand und enthält alles unten (Scanner, Wolldatenbank, Login seit PR #4).
Neue Arbeit immer auf einem eigenen Branch von `main` (z. B. `feature/lofi-mvp`), per Pull Request zurück nach `main`.
Nicht zu zweit auf demselben Branch committen.

**Schon gebaut:**
- **Wolle scannen** (`app/scan/`, [docs/scanner.md](docs/scanner.md)): Strichcode per Kamera oder eintippen, Banderole
  fotografieren und mit Claude auslesen (`app/api/label-reading`), Ergebnis-Karte, Angaben bearbeiten, Farbe aus dem
  Farbnamen, Garndicke aus der Nadelstärke.
- **Wolldatenbank:** 667 echte Garne mit Strichcode als Startbestand (`data/garne-startbestand.json`, Quelle Yarnplaza,
  nichts erfunden). Gespeichert in **Supabase** (Tabellen `yarns`, `yarn_changes`, Migration in `supabase/migrations/`).
  Zugriff nur über unseren Server (`lib/yarn-store*.ts`, API `app/api/yarns`). Ohne Supabase-Schlüssel fällt die App
  auf `.data/yarns.json` plus Startbestand zurück.
- **Login** (`app/(auth)/`, [docs/login.md](docs/login.md)): Anmelden, Registrieren, Passwort vergessen/neu, Konto,
  mit Supabase Auth (E-Mail & Passwort; Knöpfe für Apple/Google sind im Code, die Anbieter
  müssen in Supabase eingerichtet sein). Man muss angemeldet sein, um die App zu nutzen.
- **Design «Hell & Klar»:** UI weiss, Türkis = Hauptaktion, Pink = aktiv, Pastell nur für Inhalte (Wolle, Projekte).
  Bausteine in `app/scan/ui.tsx`. Ein Wollknäuel für die ganze App: `app/scan/knaeuel.tsx` (Sticker-Stil).
  Login und Registrieren haben eine Woll-Szene als Kopf (`app/(auth)/login-kopf.tsx`).

**Noch offen:** Projekte, Patterns, eigenes Material («Volle Knäuel / Angebrochen», «Nachkaufen»), «Passt zu»,
Tab-Bar, Veröffentlichen auf Vercel, rechtliche Prüfung der Shop-Daten, offene Login-Fragen (siehe login.md, «Offen»). Siehe
[docs/funktionen-machbarkeit.md](docs/funktionen-machbarkeit.md) und [docs/anforderungen.md](docs/anforderungen.md).

**Einrichten auf einem neuen Rechner:** `npm install`, `.env.example` nach `.env.local` kopieren und ausfüllen
(Supabase-URL, Secret Key, Publishable Key, optional Anthropic-Schlüssel), dann `npm run dev`. Schlüssel nie in Git
oder in den Chat; sie bekommt man von Lara oder im Supabase-Dashboard. Startbestand neu laden: `npm run import-startbestand`.

**Next.js-Eigenheiten hier:** Next 16 mit `cacheComponents`. Seiten, die vor dem Rendern weiterleiten, brauchen
`export const instant = false`; vor Zeitwerten nach Request-Daten `await io()` aus `next/cache` (siehe `lib/supabase-auth.ts`).
