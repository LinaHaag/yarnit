# Yarnit

@AGENTS.md

## Projektkontext in `docs/`

Im Ordner [`docs/`](docs/) sammeln wir den Kontext zum Projekt (z. B. Ziele, Features, Architektur, Entscheidungen, Datenmodell).

- **Lesen:** Lies vor jeder Aufgabe die für die Aufgabe relevanten Dateien in `docs/`. Fang mit [`docs/README.md`](docs/README.md) an, dort steht eine Übersicht aller Dateien.
- **Aktuell halten:** Wenn sich durch deine Arbeit etwas ändert, das in `docs/` beschrieben ist (oder beschrieben sein sollte), passe die betroffene Datei im selben Schritt an. Neue Themen bekommen eine eigene Datei, die du in der Übersicht in `docs/README.md` einträgst.
- **Widersprüche:** Wenn Code und `docs/` nicht zusammenpassen, weise darauf hin, statt stillschweigend eines von beiden zu ändern.

<!-- Weitere Abschnitte folgen. -->

## Stand des Projekts (zuletzt aktualisiert: 17.12.2026)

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
  nichts erfunden), seit 17.12.2026 dazu 386 Farben aus dem Schweizer Handel (`data/garne-schweiz.json`, Manor) und ein
  **Garnkatalog ohne Strichcode** (8566 Farben, `data/garnkatalog.json`, yarni.ch): bei unbekanntem Strichcode «Ist es
  dieses Garn?», beim Speichern lernt die App den Strichcode (`lib/garnkatalog.ts`, [docs/scanner.md](docs/scanner.md)). Gespeichert in **Supabase** (Tabellen `yarns`, `yarn_changes`, Migration in `supabase/migrations/`).
  Zugriff nur über unseren Server (`lib/yarn-store*.ts`, API `app/api/yarns`). Ohne Supabase-Schlüssel fällt die App
  auf `.data/yarns.json` plus Startbestand zurück.
- **Login** (`app/(auth)/`, [docs/login.md](docs/login.md)): Anmelden, Registrieren, Passwort vergessen/neu, Konto,
  mit Supabase Auth (E-Mail & Passwort; Knöpfe für Apple/Google sind im Code, die Anbieter
  müssen in Supabase eingerichtet sein). Man muss angemeldet sein, um die App zu nutzen.
- **Lo-Fi im Code** (Etappen auf Branches `feature/lofi-1…4`, [docs/design-lofi.md](docs/design-lofi.md)): Die App sieht
  bewusst aus wie der Lo-Fi in Figma (grau, Inter, nur Handy), das finale Design kommt später. Bausteine in `app/ui/`,
  Tab-Bar mit «+». Login ist überall Pflicht (`proxy.ts`, `sitzung()` in `lib/daten.ts`). Alle Entscheide vom 11.12.2026:
  [docs/funktionen-machbarkeit.md](docs/funktionen-machbarkeit.md), Abschnitt «Entscheide für den Lo-Fi im Code».
- **Eigenes Material** (Etappe 1, [docs/material.md](docs/material.md)): Garn nach Nadelstärke, Garnprofil, Sammlungen,
  Favoriten, Zubehör (seit 16.12.2026 Rundstricknadeln mehrfach, Anzahl-Vorgabe 2/5); Scanner legt Garn ins Material, «Ohne Strichcode erfassen». Tabellen in
  `supabase/migrations/0002_lofi_mvp.sql` (muss im Supabase-SQL-Editor laufen), Fotos im privaten Bucket `yarnit`.
- **Patterns** (Etappe 2, [docs/patterns.md](docs/patterns.md)): Entdecken (Beispiel-Patterns, Quellen Platzhalter, seit 16.12.2026 dazu 5 Hobbii-Steckbriefe mit Link, ohne Anleitung: `npm run import-katalog`). Seit 17.12.2026 in `main`: 96 Steckbriefe mit Bild live von Hobbii (nicht kopiert, rechtliche Grauzone, siehe patterns.md) und
  Meine Patterns (eigene + gemerkte), Ordner, Filter, Detail mit «Alles da», Erfassen ohne KI (PDF-Text, YouTube-
  Beschreibung, Fotos anhängen, manuell), Editor für Anleitung in Abschnitten. Seit 16.12.2026 (`feature/pattern-auslesen`)
  liest es klar gegliederte Texte aus (Abschnitte, Garne mit Knäueln, Material, Abkürzungen und Hinweise), rechnet
  Knäuel ↔ Gesamtmenge und schätzt die Garndicke aus der Lauflänge. Seit 16.12.2026 (`feature/pattern-auslesen-2`): älterer Shop-Aufbau
  (Nynne-Test), Titelbild aus dem PDF, Lauflänge aus der Wolldatenbank zum Antippen, «Meine Patterns» ist Standard,
  «Pattern bearbeiten» mit offenen Feldern, Knäuel mit +/-, «Rückgängig» beim Abschnitt-Löschen. Grösse wählen erst beim
  Projekt starten (später). Seit 16.12.2026 (`feature/pattern-farben`): optionale **Farbe pro Garn** (ein Eintrag pro
  Farbe, «Gleiche Farbe» im Detail), besseres Auslesen (Tipps, GARNQUALITÄT, zweite Nadel, Objekte, Teile wie «Umrandung Runde 1» als eigene Abschnitte).
- **Projekte** (Etappe 3, [docs/projekte.md](docs/projekte.md)): Übersicht (Karussell), Projekt eröffnen aus Pattern oder
  von Null an, Detail mit Abhaken, Wiederholungen, Rundenzähler und Notizen mit Foto, Arbeitsmodus (seit 17.12.2026: zeigt bei Rundenangaben nur die aktuelle Runde, der grosse Knopf «Runde n fertig, weiter» bzw. «+» bringt die nächste, Hinweise wie «Change to black» als «Zuerst»; Link-Import liest auch Blog-Anleitungen ohne Rundennummern und verlinkt das Vorschaubild; Migration `0004_beispiel_runden.sql` muss in Supabase laufen), Abschliessen mit
  Garn-Abzug; Home zeigt «Weiter mit» und einen eigenen Rundenzähler ohne Projekt (`app/rundenzaehler.tsx`, pro Gerät).
- **Profil** (Etappe 4, [docs/profil.md](docs/profil.md)): Garn-Geschichte aus echten Daten (verarbeitet, Vorrat, Projekte,
  «Am liebsten»), Grössentabelle mit eigenen Massen, Weg zum Konto. Maschenproben und Laden-Modus sind gestrichen.

- **Test-Link** ([docs/veroeffentlichen.md](docs/veroeffentlichen.md)): https://yarnit-eight.vercel.app, Vercel-Projekt
  `yarnit`, mit GitHub verbunden (17.12.2026): jeder Merge nach `main` wird automatisch veröffentlicht. Migration 0002 ist in Supabase ausgeführt.

- **Lo-Fi in Figma** (Seite «Lo-Fi - aktiv», [docs/design-lofi.md](docs/design-lofi.md)): am 12.12.2026 mit der App abgeglichen,
  mit Spezifikation pro Screen und farbigen Markierungen (z. B. orange = Ziel, MVP weicht ab). Auslesen mit KI bleibt das Ziel.

- **Hi-Fi in Figma** ([docs/design-hifi.md](docs/design-hifi.md)): Zahlen überall mit Punkt («4.5 mm»). Design Library und alle 79 Screens (12.12.2026). Im Code in Etappen: Etappe 1 (Farben, Schriften, Bausteine, Tab-Bar, Login) auf `feature/hifi-1-grundlage`, Etappe 2 (Home, Material) auf `feature/hifi-2-home-material`, Etappe 3 (Patterns) auf `feature/hifi-3-patterns`, Etappe 4 (Projekte) auf `feature/hifi-4-projekte`, Etappe 5 (Profil, dazu Zubehör mehrfach erfassen, modulare Rundstricknadeln und Seile, Pattern-Filter mit Mehrfachauswahl) auf `feature/hifi-5-profil` (16.12.2026). Migration `0003_zubehoer_modular_seile.sql` muss in Supabase laufen.

- **UX-Verbesserungen Etappe 1** (`feature/ux-1-quick-wins`, 17.12.2026): Quick Wins aus dem Usability-Test, von Lina in
  Figma (Seite «UX Testing», B1–B12) freigegeben. Sheets sperren keine Seite mehr, offene Felder in «Projekt bearbeiten»,
  Rückfrage «Änderungen verwerfen?», Fehler am Feld (`Feld` in `app/ui/bausteine.tsx`), 32 Farbtöne mit Screenreader-Namen,
  besseres Auslesen, Arbeitsmodus rückt selbst weiter. Abgehakt in [docs/test-befunde.md](docs/test-befunde.md).
- **UX-Verbesserungen Etappe 2** (`feature/ux-2-etappe`, 17.12.2026): «Text einfügen» beim Pattern erfassen, Entwürfe
  bleiben beim Neuladen (Pattern erfassen, Projekt starten; `lib/entwurf.ts`), Arbeitsmodus mit fester Leiste und
  Querformat, «?» bei Fachbegriffen, Pattern löschen räumt Dateien weg, Runden pro Abschnitt richtig gezählt.
- **UX-Verbesserungen Etappe 3** (`feature/ux-3-zoom`, 17.12.2026): kleinste Schrift 13 px, Leisten unten scrollen bei
  wenig Höhe mit (Variante `niedrig:` in `globals.css`). Kein eigenes Layout für 200 % Seiten-Zoom (Entscheid Lina,
  siehe [docs/design-hifi.md](docs/design-hifi.md)).
- **UX-Verbesserungen Etappe 4** (`feature/ux-4-auslesen-notiz`, 17.12.2026): mehrere Nadeln pro Pattern (mit Seillänge
  und «Wofür»), «Material:» in einer Zeile wird ausgelesen, Notizfeld am Garn, deutsche Abkürzungen in den
  Beispiel-Patterns. Migration `0005_garn_notiz_beispiele.sql` muss in Supabase laufen (bis dahin geht alles, nur
  ohne Notiz).

**Noch offen:** Wer darf gemeinsame Garnangaben ändern (siehe scanner.md)? Datenschutzerklärung. alles im Browser durchtesten (Usability-Test vom 16.12.2026 mit Befunden in
[docs/test-befunde.md](docs/test-befunde.md), Abschnitt «Usability-Test mit Personas»; Screenreader-Test P5 offen), rechtliche Prüfung der Shop-Daten, offene Login-Fragen (siehe login.md, «Offen»). Siehe
[docs/funktionen-machbarkeit.md](docs/funktionen-machbarkeit.md) und [docs/anforderungen.md](docs/anforderungen.md).

**Einrichten auf einem neuen Rechner:** `npm install`, `.env.example` nach `.env.local` kopieren und ausfüllen
(Supabase-URL, Secret Key, Publishable Key, optional Anthropic-Schlüssel), dann `npm run dev`. Schlüssel nie in Git
oder in den Chat; sie bekommt man von Lara oder im Supabase-Dashboard. Startbestand neu laden: `npm run import-startbestand`, Steckbriefe für Entdecken: `npm run import-katalog`.

**Next.js-Eigenheiten hier:** Next 16 mit `cacheComponents`. Seiten, die vor dem Rendern weiterleiten, brauchen
`export const instant = false`; vor Zeitwerten nach Request-Daten `await io()` aus `next/cache` (siehe `lib/supabase-auth.ts`).
