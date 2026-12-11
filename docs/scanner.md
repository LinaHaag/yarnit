# Wolle scannen

Stand: 11.12.2026. Recherche, welche Wolldaten es schon gibt, und vorgeschlagener Ablauf für den Scanner.
Noch nicht entschieden (siehe offene Entscheidung 5 in [funktionen-machbarkeit.md](funktionen-machbarkeit.md)).

## Ergebnis der Recherche

Es gibt **keine offene, fertige Wolldatenbank** und **keine Datenbank Strichcode → Wolle**.

| Quelle | Inhalt | Zugang | Bewertung |
| --- | --- | --- | --- |
| [Ravelry](https://www.ravelry.com) | Grösster Wollkatalog: Marke, Stärke, Lauflänge, Gewicht, Faser, Nadelstärke, Fotos | API mit kostenlosem Entwicklerkonto (ravelry.com/pro/developer) | Beste Daten. API-Bedingungen nur mit Login lesbar, **noch nicht geprüft** (kommerzielle Nutzung, Speichern/Cachen, Namensnennung). Kein Strichcode-Feld bekannt. |
| [Yarn Colorways API](https://temperature-blanket-web-app.pages.dev/api/yarn-colorways) (temperature-blanket.com) | Marken, Garne, Stärke-Klasse, Farben mit ungefährem Hex-Wert | Nur über RapidAPI, Gratis-Plan 500 Aufrufe/Monat, kein Download | Lizenz CC BY 4.0 (kommerziell erlaubt mit Namensnennung). Keine Faser, Lauflänge oder Strichcode, also nur für Farben. |
| [Open Products Facts](https://world.openproductsfacts.org) | Offene Strichcode-Datenbank für Nicht-Lebensmittel | Freie API, ohne Login | Geprüft am 11.12.2026: nur etwa 15 Garne, meist nur Strichcode oder Marke + Name, keine Lauflänge, Faser oder Nadelstärke. **Als Datenquelle unbrauchbar**, aber möglicher Ort, um gesammelte Strichcodes zu teilen. Lizenz ODbL: eine daraus abgeleitete, veröffentlichte Datenbank muss unter derselben Lizenz offen sein. |
| [Craft Yarn Council](https://www.craftyarncouncil.com/standards/yarn-weight-system) | Standard-Stärkeklassen 0 Lace … 7 Jumbo mit Nadelstärke und Maschenprobe | Öffentliche Referenz | Feste Grundlage für Regeln: Stärkeklasse → Nadelstärke, Maschenprobe |
| [Open Filament Database](https://github.com/gitmedd/open-filament-database) | Offene JSON-Datenbank für 3D-Druck-Filament, Community pflegt per Pull Request | GitHub | Keine Wolle, aber Vorbild, falls wir eine eigene offene Liste aufbauen |

Nicht brauchbar: kleine GitHub-Hobbyprojekte ohne Datensatz (yarniverse-explorer, YarnHelp, YarnProject),
Bild-Datensätze auf Roboflow/Mendeley (Fehlererkennung in der Produktion, keine Produkte),
allgemeine Strichcode-Dienste (EAN-Search, Barcode Lookup: kostenpflichtig, kaum Wolldaten).

## Vorgeschlagener Ablauf

1. **Banderole fotografieren (Hauptweg).** Claude liest Marke, Garnname, Farbe, Partie (Dye Lot), Gewicht,
   Lauflänge, Faser und Nadelstärke und gibt JSON nach festem Schema zurück. Funktioniert ohne Datenbank.
2. **Abgleich (optional).** Gelesene Werte mit der Ravelry-Garnsuche abgleichen, um fehlende Felder zu
   ergänzen und eine feste Garn-ID zu bekommen. Nur wenn die API-Bedingungen das erlauben.
3. **Strichcode merken.** Wird beim Scan neben der Banderole auch der Strichcode erkannt, speichern wir das
   Paar Strichcode → Garn in einer eigenen Liste. Später reicht der Strichcode allein. Optional teilen wir
   die Paare über Open Products Facts.
4. **Farben (optional).** Farbmuster über die Yarn Colorways API, mit Namensnennung.

Regeln (Stärkeklasse → Nadelstärke, Lauflänge pro Knäuel → benötigte Knäuel) rechnet der Code,
nicht die KI (Grundsatz aus [funktionen-machbarkeit.md](funktionen-machbarkeit.md)).

## Entscheidungen (11.12.2026)

- **Eigene Wolldatenbank, die mit jedem Scan wächst.** Neue Garne landen in der Datenbank der App.
  Ein Skript exportiert regelmässig alle Garne als JSON in ein eigenes, öffentliches GitHub-Repository
  (Vorbild: Open Filament Database).
- **Neues Garn erst nach Bestätigung.** Unbekannter Strichcode → Banderole fotografieren → das Formular
  wird vorausgefüllt → Nutzerin prüft und korrigiert → erst dann für alle gespeichert.
- **Ohne Claude-API-Schlüssel nutzbar (11.12.2026).** Die Claude API kostet extra (nicht im Claude-Abo).
  Standard ist darum kostenlose Texterkennung im Browser (Tesseract.js) plus feste Regeln, dazu ein
  Formular mit Vorschlägen. Claude ist ein optionales Upgrade: ist ein Schlüssel gesetzt, liest Claude,
  sonst (oder wenn Claude fehlschlägt) Tesseract. Startbestand optional per Stapel-Fotos über Claude Code.
- **Strichcode im Browser:** Paket [`barcode-detector`](https://www.npmjs.com/package/barcode-detector)
  (Polyfill der Barcode Detection API, ZXing als WebAssembly, liest EAN-13/UPC). `html5-qrcode` nicht
  verwenden (nicht mehr gepflegt).

## Umsetzung (MVP, 11.12.2026)

| Teil | Datei | Was |
| --- | --- | --- |
| Seite | `app/scan/` | Kamera liest Strichcode → bekannt: Garn anzeigen. Unbekannt: Banderole fotografieren (oder «Ohne Foto selbst ausfüllen») → vorausgefülltes Formular → prüfen → speichern. Ohne Kamera: Strichcode eintippen oder nur Banderole fotografieren (die Ziffern unter dem Strichcode werden mitgelesen). |
| Strichcode | `app/scan/barcode-camera.tsx`, `lib/gtin.ts` | `barcode-detector` (EAN-13, EAN-8, UPC-A). Prüfziffer wird geprüft, UPC-A als EAN-13 mit führender 0 gespeichert. Die `.wasm`-Datei kommt von unserem Server (`public/zxing/`, wird von `scripts/copy-vendor-assets.mjs` kopiert), nicht vom CDN. |
| Banderole lesen (Standard, kostenlos) | `lib/ocr-label.ts`, `lib/parse-label-text.ts` | Tesseract.js im Browser (Deutsch + Englisch, LSTM, ca. 8 MB beim ersten Mal, dann im Cache), Dateien von unserem Server (`public/tesseract/`). Feste Regeln machen aus dem Text: Gramm/Unzen, Meter/Yards, Nadel-mm (US-Grössen werden ignoriert), Faser-% (mehrsprachig → deutscher Name), Stärkeklasse aus Wörtern wie DK/Aran/Sock/4-fädig, Farbnummer, Partie, Strichcode-Ziffern (mit Prüfziffer), Marke (aus unserer Liste + häufige Marken), Name (nur aus unserer Liste). Tests: `npm test`. |
| Banderole lesen (optional, Claude) | `lib/read-label.ts`, `GET/POST /api/label-reading` | Nur wenn `ANTHROPIC_API_KEY` gesetzt ist (`GET` meldet das). Claude (`claude-opus-5-5`, Effort `low`) mit festem JSON-Schema. Server-seitiger Fallback bei Ablehnung ist an. Foto wird im Browser auf max. 1600 px verkleinert. |
| Formularhilfen | `app/scan/yarn-form.tsx`, `GET /api/yarns` | Vorschläge für Marke und Name aus unserer Liste. Ist Marke + Name schon bekannt (andere Farbe): Knopf «Übernehmen» für Nadel, Gewicht, Lauflänge, Faser. Nadelstärke wird mit **zwei Zahlenrädern «von» und «bis»** gewählt. Sie gehen erst auf, wenn man die Zeile «Nadelstärke» antippt, und mit «Fertig» wieder zu (wie beim Wecker: drehen, antippen oder Pfeiltasten; `app/scan/zahlenrad.tsx`). Die Räder zeigen die üblichen metrischen Grössen 1,5–25 mm; «bis» auf «–» heisst eine einzige Grösse. Gelesene Werte werden auf die nächste übliche Grösse gerundet. Falscher Strichcode: Meldung sagt, ob eine Ziffer nicht stimmt (Prüfziffer) oder die Anzahl Ziffern falsch ist. |
| Aussehen | `app/scan/ui.tsx`, `app/globals.css`, `public/design/` | Nach Figma (siehe unten). |
| Korrigieren | `PUT /api/yarns/:barcode`, «Angaben bearbeiten» | Auf «Gefunden» und «Gespeichert» kann man die Angaben eines gespeicherten Garns korrigieren oder ergänzen. Der Strichcode bleibt fest. **Noch ohne Login: jede:r kann ändern**, es gibt keinen Verlauf (siehe «Offen»). |
| Kamera-Erlaubnis | `app/scan/barcode-camera.tsx` | Die Seite fragt beim Öffnen direkt nach der Kamera. Ist sie blockiert oder fragt der Browser nicht: Knopf «Kamera erlauben» (fragt direkt im Klick, wie Safari es verlangt) und Hinweis auf die Website-Einstellungen. Eigene Meldungen für «keine Kamera» und «Kamera von anderer App belegt». |
| Garndicke | `lib/garndicke.ts` | Wird **nicht eingetippt**, sondern aus der Nadelstärke berechnet (Mitte von «von–bis», Grenzen nach Craft Yarn Council) und angezeigt, z. B. «Dünn · Sockenwolle». Ohne Nadel gilt ein Wort von der Banderole (DK, Aran …), sonst bleibt sie leer. Grund: Die Stärke-Klasse steht auf vielen europäischen Banderolen nicht, die Nadel fast immer. Tests: `lib/garndicke.test.ts`. |
| Datenmodell | `lib/yarn-schema.ts` | Pro Strichcode: Marke, Name, Farbname, Farbnummer, Garndicke (Feld `weightClass`, Klasse 0–7), Gramm, Meter, Faser (Material + %), Nadel mm (von–bis). Partie (Dye Lot) wird gelesen und angezeigt, aber **nicht** gespeichert: sie gilt nur für ein Knäuel, nicht für alle mit demselben Strichcode. |
| Speicher | `lib/yarn-store.ts`, `GET /api/yarns/:barcode`, `POST /api/yarns` | **Vorläufig** eine JSON-Datei `.data/yarns.json` (nicht in Git). Wird ersetzt, sobald der Datenbank-Anbieter feststeht; nur diese Datei ändert sich. Ein Strichcode kann nur einmal angelegt werden (409). |
| Export | `npm run export-yarns -- <ordner>` | Schreibt `yarns/<strichcode>.json` pro Garn und `index.json` in den Ordner (Standard `./export`, nicht in Git). Gedacht für einen Checkout des öffentlichen Repos. |

Einrichten: nichts nötig. Optional Claude: `ANTHROPIC_API_KEY` in `.env.local` (Vorlage `.env.example`), kostet pro neu
erfasstem Garn ca. 1 Cent.
Kamera geht nur über https oder `localhost`; zum Testen auf dem Handy braucht es https.

## Design (11.12.2026)

**Ablauf** nach der Figma-Datei «Yarn it!», Seite «Lo-Fi», Abschnitt **03 · Scan-Flow Wolle**.
**Aussehen** nach dem Designkonzept **«Yarnet · Hell & Klar»** (Screenshot «Design Library · Key-Elemente», von Lara am
11.12.2026 geteilt). Es ersetzt den lila Look der Figma-Seite «Design Library». Das Konzept liegt noch nicht als Figma-Seite
vor; Farben und Schrift sind aus dem Screenshot abgelesen.

- **Regel aus dem Konzept:** UI bleibt weiss. Pastell nur als Fläche für Inhalte (Wolle, Projekt, Pattern) und für
  Fortschritt. Türkis = Hauptaktion, Pink = aktiver Zustand, Gelb/Lila = Kategorien. Schrift: Work Sans.
- **Kamera:** dunkler Vollbild-Screen, Kamera-Leiste (✕, Titel, Blitz nur wenn das Gerät Licht hat), Scan-Rahmen, unten ein
  Bottom Sheet mit «Strichcode eintippen» und «Banderole fotografieren». Ist die Kamera blockiert: «Kamera erlauben».
- **Nicht gefunden / nicht erkannt:** Bottom Sheet wie im Lo-Fi «Zustand – Scan fehlgeschlagen».
- **Banderole wird gelesen:** wie «KI liest aus» im Konzept: pinke Kopf-Fläche mit Kreis «% gelesen» und dem Foto,
  darunter die Schritte Foto ✓ · Text erkennen (Balken) · Zuordnen, unten «Abbrechen».
- **Ergebnis:** Lo-Fi **Variante C – Ergebnis-Seite** (nicht Variante A), weil viele Felder zu prüfen sind. Karten in
  `surfaceAlt` statt mit Rahmen, Stift pro Feld. Nadelstärke über Zahlenräder von–bis, darunter die berechnete «Garndicke». «Für dich» (Nadel
  nach Maschenprobe) fehlt noch, weil es noch kein Profil mit Maschenprobe gibt.
- **Gefunden / Gespeichert:** wie «Drops Alpaca» im Konzept: Kopf-Fläche in einem sehr hellen Ton der Garnfarbe (ohne erkannte Farbe beige) mit Wollknäuel in der Garnfarbe, Marke klein über dem Namen,
  dunkler Chip mit der Farbe, drei Ringe (Gramm, Meter, mm Nadel), Details, «Angaben bearbeiten», «Nächstes Garn scannen».
- **Tokens:** in `app/globals.css`. Palette mit den Konzept-Namen (`ink`, `line`, `surface-alt`, `tuerkis`, `pink`, `gelb` …)
  und semantische Namen (`marke-primaer`, `text-hinweis` …), die darauf zeigen.
- **Abweichungen für Lesbarkeit:** `inkMuted` (#A0A6B2) ist auf Weiss zu blass für Text. Hinweistext ist darum etwas
  dunkler (#767C89). Auf der pinken Fläche steht dunkler statt weisser Text.
- **Icons:** die Lo-Fi-Icons als SVG in `public/design/`, per CSS-Maske eingefärbt. Wollknäuel als einfaches SVG im Code
  (`Knaeuel` in `app/scan/ui.tsx`), da es die Illustrationen aus dem Konzept noch nicht als Datei gibt.

Noch nicht umgesetzt: «Volle Knäuel / Angebrochen» und «Nachkaufen» (gehören zum eigenen Material, das es noch nicht gibt),
«Passt zu», Modus-Schalter «Erfassen / Laden-Modus», Tab-Bar. Die Farbe des Knäuels und des Farbpunkts kommt aus dem **Farbnamen** (`lib/garnfarbe.ts`): Farbwörter auf
Deutsch/Englisch (und ein paar französische/italienische) wie «Signal Red», «Salbei», «Dunkelblau», «Wollweiss» werden einem
ungefähren Farbwert zugeordnet; «hell»/«dunkel» machen ihn heller/dunkler. Farbnummern helfen nicht (jede Marke zählt anders).
Ohne erkanntes Farbwort bleibt das Knäuel grau. Der Farbwert wird nicht gespeichert, nur angezeigt.

## Offen

- Öffentliches GitHub-Repo für die Wolldaten anlegen (Konto/Organisation klären) und Lizenz wählen (z. B. ODbL oder CC BY 4.0).
- Datenbank-Anbieter (ersetzt `.data/yarns.json`), danach den Export regelmässig automatisch laufen lassen.
- Korrigieren geht jetzt, aber ohne Login, Verlauf oder Rate Limit: jede:r kann Angaben überschreiben. Vor dem Live-Gang Schutz vor Missbrauch und einen Änderungsverlauf einbauen.
- Texterkennung bisher nur mit gezeichneten Test-Banderolen geprüft; mit echten Handyfotos (gewölbt, glänzend) testen und Regeln nachschärfen.

- Ravelry-API-Bedingungen lesen (braucht Login). Klären: kommerzielle Nutzung, Speichern/Cachen, Namensnennung, Rate Limits.
- Eigene Strichcode-Liste privat halten oder offen teilen (ODbL bei Open Products Facts)?
