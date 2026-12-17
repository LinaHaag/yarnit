# Projekte (Übersicht, Eröffnen, Detail, Arbeitsmodus)

Stand: 12.12.2026. Lo-Fi: «06 Projekte» (Übersicht Variante B, «Projekt – wie ein Pattern») und «05 Patterns – 4 Projekt
eröffnen» (Variante B). Gebaut in Etappe 3 (`feature/lofi-3-projekte`).

## Entscheide (11.12.2026)

- **Status:** nur «laufend» und «fertig» (kein «pausiert»).
- **Projekt = Kopie des Patterns:** Beim Eröffnen werden Anleitung, Garn, Nadeln, Material und Original kopiert.
  Bearbeiten ändert nur das Projekt. Von Null an: nur der Name ist Pflicht, Garn, Nadel und Anleitung sind optional.
- **Fortschritt** kommt nur aus Häkchen: abgehakte Abschnitte zählen ganz, angefangene Wiederholungen anteilig
  (z. B. 3 von 6 Squares = halber Abschnitt). Ohne Anleitung kein Fortschritt (wird nicht angezeigt).
- **Rundenzähler** pro Abschnitt, unabhängig vom Fortschritt. Kennt der Abschnitt seine Runden je Wiederholung, springt
  der Zähler beim Erreichen auf 0 und die Wiederholung ist fertig; nach der letzten ist der Abschnitt abgehakt. Man kann
  auch ohne Zählen abhaken.
- **Home «Weiter mit»:** zuletzt bearbeitetes laufendes Projekt (jede Änderung am Stand, an Notizen oder am Garn zählt),
  mit aktuellem Abschnitt und Fortschritt; «Weiter» öffnet den Arbeitsmodus. Ohne Projekt: «Neues Projekt beginnen».
- **Rundenzähler auf Home (12.12.2026):** gehört zu **keinem** Projekt, ist einzeln zurücksetzbar (mit «Rückgängig» bis zur
  nächsten Runde) und ändert nie einen Fortschritt. Nicht verwechseln mit dem Zähler pro Abschnitt oben. Der Stand liegt im
  Browser (`localStorage`, getrennt pro Person), gilt also nur auf diesem Gerät.
- **Garn im Projekt** bleibt im Material in voller Menge stehen («In Projekt verwendet»). Beim **Abschliessen** fragt die
  App, ob sie das Garn abziehen soll. Vorschlag = Gramm (oder Meter) laut Pattern, in Knäuel umgerechnet und auf halbe
  Knäuel aufgerundet, höchstens so viel wie vorhanden; änderbar. Die abgezogenen Gramm zählen im Profil als «verarbeitet».
- **Notizen** pro Abschnitt (oder zum Projekt ohne Abschnitt), mit Foto.

## Screens und Code

| Screen | Route | Datei |
| --- | --- | --- |
| Übersicht: Karussell «Weitermachen», «Alle Projekte» mit Laufend / Fertig | `/projekte` (`?status=fertig`) | `app/projekte/page.tsx` |
| Projekt eröffnen: Von Null an oder aus Pattern → 1 Name, 2 Material (Garn-Vorschläge, «Alle Garne anzeigen», Nadel aus dem Zubehör oder eigene), 3 Kommentar; «Überspringen» / «Projekt jetzt erstellen» | `/projekte/neu` (`?pattern=<id>`) | `app/projekte/neu/eroeffnen.tsx` |
| Projekt-Detail: Fortschritt, Du bist hier, Dein Garn (Garn tauschen), Nadeln, Material, Original, Anleitung zum Abhaken mit Wiederholungen, Zähler und Notizen, «… abhaken» unten, Toast mit «Rückgängig», Menü (bearbeiten, abschliessen, wieder öffnen, löschen) | `/projekte/[id]` | `app/projekte/[id]/page.tsx`, `app/projekte/teile.tsx` |
| Arbeitsmodus: aktiver Abschnitt gross, Wiederholungen, Rundenzähler, Notizen-Sheet, ‹ ›, «… fertig»; Bildschirm bleibt an (Wake Lock). Seit 17.12.2026: nach der letzten Runde/Wiederholung automatisch weiter mit Hinweis, am Ende «Geschafft!» mit «Projekt abschliessen» | `/projekte/[id]/arbeiten` | `…/arbeiten/arbeitsmodus.tsx` |
| Bearbeiten (gleicher Editor wie Pattern, alle Felder offen, plus Nadelgrösse und Kommentar; zeigt «Dein Garn: …» beim Pattern-Garn) | `/projekte/[id]/bearbeiten` | `…/bearbeiten/formular.tsx` |
| Home «Weiter mit» | `/` | `app/weiter-mit.tsx` |
| Home Rundenzähler ohne Projekt | `/` | `app/rundenzaehler.tsx`, Logik `lib/home-zaehler.ts` |

Server-Aktionen: `app/aktionen/projekte.ts`. Rechenregeln (Fortschritt, Zähler, Abzug-Vorschlag): `lib/rechnen.ts`.
Der Stand wird im Browser sofort angezeigt und der Reihe nach gespeichert; schlägt Speichern fehl, springt er zurück.
Tabellen: `projects` (Stand als JSON in `state`), `project_notes`.

## Offen

- Soll der Stand des Home-Rundenzählers auf allen Geräten gleich sein? Dann braucht es eine Tabelle in Supabase.
- Arbeitsmodus ohne Internet: was sieht man, und was passiert mit gezählten Runden?
