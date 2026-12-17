# Hi-Fi-Design in Figma

Stand 16.12.2026. Das finale Design liegt in Figma (Datei «Yarn it!») und kommt **in Etappen in den Code**.

- **Design Library** ([Seite](https://www.figma.com/design/R15IPFnblU4iEj04py7CGx/?node-id=301-1303)): Farben, Schriften und
  Abstände als Variablen und Stile («Yarnit · …», «Yarnit/…»), Icons und alle Komponenten mit Zuständen.
- **Hi-Fi** ([Seite](https://www.figma.com/design/R15IPFnblU4iEj04py7CGx/?node-id=234-11343)): 79 Screens (390 × 844 oder länger), gleiche
  Namen und Reihenfolge wie «Lo-Fi - aktiv», eine Section pro Bereich (01 Home bis 07 Profil, 09 Login).
- **Schriften:** Bricolage Grotesque (Titel), DM Sans (Text).
- **Garnkreis:** zeigt entweder die beim Erfassen gewählte Farbe oder das Foto des Garns. Andere Varianten gibt es nicht.
- **Inhalt:** kommt aus dem Lo-Fi. Fehlt ein Element, zuerst in der Library ergänzen, dann im Screen verwenden.

## Im Code (Etappen)

Nur das Aussehen ändert sich. Datenbank, Login und gespeicherte Daten bleiben unberührt (keine Migration).

- **Etappe 1 – Grundlage** (Branch `feature/hifi-1-grundlage`, 16.12.2026):
  - Farben, Radien und Schatten der Library in `app/globals.css`. Die Lo-Fi-Namen (`grau-*`, `ink`, `text-hinweis` …) bleiben
    und zeigen auf die Hi-Fi-Werte, damit alle Seiten auf einmal umgestellt sind. Neue Namen: `creme-50`, `sand-*`,
    `ink-700/800/900`, `gelb/pink/salbei/blau-100/300`, `ziegel-*`.
  - Schriften in `app/layout.tsx`: DM Sans für Text, Bricolage Grotesque für grosse Titel (`font-display`; h1–h3 mit
    `text-lg` und grösser bekommen sie automatisch).
  - Bausteine in `app/ui/`: runde Knöpfe (optional mit gelbem Pfeilkreis, `pfeil`), weisse Felder, weisse Karten ohne Rand,
    gelbe Auswahl-Chips und Fortschrittsbalken, schwebende Tab-Bar, Sheets mit Radius 30, Leerzustand mit pinkem Kreis.
  - Login, Registrieren, Passwort vergessen/neu im neuen Look.
  - **Abweichung seit 17.12.2026 (Usability-Test P2-06):** kleinste Schrift 13 px statt 12 px (`--text-xs` in
    `globals.css`, auch die Tab-Bar). Variante `niedrig:` (Höhe unter 480 px, vor allem Querformat): Tab-Bar und Leisten
    unten scrollen mit, statt die halbe Höhe zu belegen.
  - **Entscheid Lina 17.12.2026:** kein eigenes Layout für sehr schmale Ansichten (200 % Seiten-Zoom ≈ 188 px). Das kommt
    auf dem Handy praktisch nicht vor (Zoomen mit zwei Fingern vergrössert nur), WCAG 1.4.10 verlangt 320 px, und die
    Anpassungen (Tab-Bar nur Icons, einspaltige Raster) sahen nicht gut aus. Später mit grosser Systemschrift auf einem
    echten Handy testen.
  - Radien heissen `rounded-sm/md/lg/xl` (8/14/20/30). Nicht `rounded-s` oder `rounded-l` verwenden: das sind in Tailwind
    Seiten-Klassen (nur Anfang bzw. nur links), dann sind die linken Ecken kleiner.
- **Etappe 2 – Home und Material** (Branch `feature/hifi-2-home-material`, 16.12.2026):
  - Home: «Weiter mit» als weisse Karte mit Bild und Pfeil-Knopf, Kacheln mit farbigen Kreisen, Rundenzähler mit grosser
    Zahl, Initialen oben rechts (`ProfilKnopf name=…`).
  - Material: Kennzahlen, Sammlungen mit Symbol (Favoriten pink, In Projekt blau, eigene gelb), Gruppentitel mit Strich je
    Garndicke, Sorten mit Farbzeilen, Scannen-Knopf mit gelbem Kreis. Garnprofil, Zubehör und Nadel-Kategorie im neuen Look.
  - `Garnkreis` in `app/ui/bausteine.tsx`: Foto des Garns, sonst die gewählte Farbe.
  - Mit echten Garnen noch nicht im Browser angeschaut (Testkonto war leer).
- **Etappe 3 – Patterns** (Branch `feature/hifi-3-patterns`, 16.12.2026):
  - Übersicht: Pattern-Karten weiss mit Bild und rundem Herz (pink = gemerkt), Ordner mit blauem Kreis, Suchfeld als
    weisse Pille, Filter-Knopf rund. Filter-Sheet mit Creme-Chips und Schalter (`schalterClass`).
  - Detail: Garn-Karten mit Farbzeilen und Badges («Reicht» Salbei, «Fehlen» Pink), Nadel-Karte, weiteres Material,
    Original, «Gut zu wissen», Anleitung in Abschnitt-Karten; Aktionsleiste mit Pfeil-Knopf über der Tab-Bar.
  - Erfassen und Editor: weisse Kacheln mit farbigen Kreisen, Felder in weissen Karten mit Creme-Fläche
    (`eingabeClass(fehler, creme)`), in Sheets automatisch Creme.
  - `Tag`: Standard Creme (für weisse Karten), `weiss` für Tags direkt auf dem Creme-Hintergrund.
  - Vollbild-Flows (Scan, Erfassen, Projekt eröffnen, Bearbeiten) haben jetzt auch den Creme-Hintergrund.
- **Etappe 4 – Projekte** (Branch `feature/hifi-4-projekte`, 16.12.2026):
  - Übersicht: Karussell «Weitermachen» mit grossem Bild, Abschnitt und Wiederholung als Tags, gelber Balken;
    «Alle Projekte» als weisse Karten mit Prozent rechts; Initialen oben rechts.
  - Detail: Fortschritt als weisse Karte, «Du bist hier» mit gelbem Rand und Pfeil-Knopf, Garn mit Garnkreis,
    Nadel-Karte, weiteres Material, Original mit pinkem Kreis, Abschnitte als Karten (aktueller mit gelbem Rand).
  - Arbeitsmodus: grosser Anleitungstext in weisser Karte, Wiederholungen als gelbe Balken, Runden- und Notizen-Karte.
  - Projekt eröffnen: «Von Null an» mit gelbem Kreis, Patterns als Karten, Schritte mit Display-Titel und weissen
    Material-Karten.
- **Etappe 5 – Profil** (Branch `feature/hifi-5-profil`, 16.12.2026): Profil-Karte mit Initialen, gelbe Kachel
  «kg verarbeitet», vier Statistik-Kacheln mit farbigen Kreisen, Projekt-Balken Gelb/Salbei, «Am liebsten»,
  Grössentabelle und «Konto & Einstellungen» als Karten mit Zeilen; «Konto löschen» in Ziegel. Die Gruppe «App»
  (Mitteilungen, Datenschutz, Hilfe) aus Figma fehlt im Code, weil es die Funktionen noch nicht gibt.
- Damit sind alle Bereiche im Hi-Fi. Offen: Scan-Flow (Section 03) im Detail, Logos für Apple/Google.

## Zahlen (Entscheid 16.12.2026)

Überall Schweizer Schreibweise mit Dezimalpunkt: «4.5 mm», «1.5 Knäuel», «3.5–4.5 mm». Angezeigt mit `zahl()` aus
`lib/rechnen.ts` (`de-CH`), auch in Eingabefeldern, Hilfetexten und beim Scanner. Eintippen mit Komma geht weiterhin.
Ausnahme: Text, der wörtlich aus einem Pattern übernommen wird (Anleitung, Hinweise), bleibt wie im Original.

## Icons (16.12.2026)

- Lucide, Strichstärke 1.75, alle Namen in `ICONS` in `app/ui/bausteine.tsx`. Der Stift (`edit`) heisst immer
  «bearbeiten» und steht nie für etwas anderes.
- **Zubehör und Nadeltypen** haben eigene, im Lucide-Stil gezeichnete Icons. Die Zuordnung steht nur an einer Stelle,
  `ZUBEHOER_ICON`: Häkelnadel (Schaft mit Haken und Griffplatte), Stricknadeln (zwei gekreuzte Nadeln mit Knopf),
  Rundstricknadel (zwei Spitzen mit Seil), Nadelspiel (drei Nadeln im Dreieck), Seil (aufgerollt), Sonstiges (Schere).
  Gilt im Zubehör, bei den Nadeln im Pattern und im Projekt.
- Platzhalter ohne Bild: Patterns zeigen `patterns` (Buch), Projekte `projekte` (Notizbuch).
