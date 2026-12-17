# Projektkontext

Hier sammeln wir den Kontext zu Yarnit, für das Team und für Claude. Jede Datei behandelt ein Thema und wird aktuell gehalten, sobald sich etwas ändert.
Den Kurzüberblick (was schon gebaut ist, was offen ist, Einrichten) gibt es in [`CLAUDE.md`](../CLAUDE.md), Abschnitt «Stand des Projekts».

## Übersicht

| Datei | Inhalt |
|---|---|
| [`anforderungen.md`](anforderungen.md) | Anforderungen als User Stories (35 Stück) mit Akzeptanzkriterien, Priorität und Status. Themen: Sicherheit, Datenschutz, Responsive UX, Barrierefreiheit, Dokumentation, Versionierung, Qualitätssicherung, Zuverlässigkeit, Performance und Beispiel-Funktionen. Die Übersichtstabelle hat eine Spalte **Progress** (`Open`, `In Progress`, `Blocked`, `Done`). Dort tragt ihr den Fortschritt ein. |
| [funktionen-machbarkeit.md](funktionen-machbarkeit.md) | Funktionen aus dem Lo-Fi: Machbarkeit, Umsetzung, Workarounds (Fokus KI), offene Entscheidungen |
| [login.md](login.md) | Login: Umsetzung im Code (Supabase Auth, Seiten, Einrichten), Entscheidung E-Mail & Passwort (Variante A), Lo-Fi in Figma (Abschnitt «10 · Login»: Anmelden, Fehler, Registrieren, Passwort zurücksetzen), offene Punkte |
| [design-lofi.md](design-lofi.md) | Look im Moment: Lo-Fi im Code (grau, Inter, nur Handy), Bausteine in `app/ui/`, Tab-Bar |
| [design-hifi.md](design-hifi.md) | Finales Design in Figma: Design Library und 79 Hi-Fi-Screens, im Code in Etappen |
| [material.md](material.md) | Eigenes Material: Garn nach Nadelstärke, Garnprofil, Sammlungen, Zubehör, Entscheide, Daten |
| [patterns.md](patterns.md) | Patterns: Entdecken / Meine Patterns, Herz, Ordner, Filter, Detail mit «Alles da», Erfassen ohne KI (PDF-Text, YouTube-Beschreibung, Fotos, manuell) |
| [profil.md](profil.md) | Profil: Statistik aus echten Daten, Grössentabelle mit eigenen Massen, Weg zum Konto |
| [projekte.md](projekte.md) | Projekte: Übersicht, Projekt eröffnen (3 Schritte), Detail mit Abhaken, Rundenzähler und Notizen, Arbeitsmodus, Abschliessen mit Garn-Abzug |
| [veroeffentlichen.md](veroeffentlichen.md) | Test-Link auf Vercel: Adresse, Schlüssel, neu veröffentlichen, nötige Supabase-Einstellungen |
| [test-befunde.md](test-befunde.md) | Sammelliste aus dem Durchtesten: Fehler, Wünsche und Designpunkte, nach Bereich, noch nicht umgesetzt (u. a. Test «Pattern aus PDF erfassen» vom 16.12.2026) |
| [usability-test-prompt.md](usability-test-prompt.md) | Fertiger Prompt für einen Usability- und Accessibility-Test durch Claude mit 5 Personas im Browser; Ergebnis landet in `usability-test-JJJJ-MM-TT.md` |
| [usability-test-2026-12-16.md](usability-test-2026-12-16.md) | Ergebnis des Usability-Tests vom 16.12.2026 (P1–P4, P5 ausgelassen): Probleme nach Schweregrad, Accessibility, Empfehlung, angelegte Testdaten |
| [scanner.md](scanner.md) | Wolle scannen: Recherche zu Wolldatenbanken (Ravelry, Open Products Facts, Wollshops u. a.), Startbestand mit 667 echten Strichcodes, Garne aus dem Schweizer Handel (Manor) und Garnkatalog ohne Strichcode (yarni.ch), Speicher in Supabase, Ablauf, Umsetzung, Design (Hell & Klar) |

Neue Kontext-Datei? Lege sie hier im Ordner an (z. B. `ziele.md`, `features.md`, `architektur.md`) und trage sie in die Tabelle oben ein.
