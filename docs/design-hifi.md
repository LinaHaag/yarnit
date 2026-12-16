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
- **Nächste Etappen:** Home und Material, Patterns, Projekte, Profil, jeweils Screen für Screen nach Figma.
