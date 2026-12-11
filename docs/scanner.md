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
| Formularhilfen | `app/scan/yarn-form.tsx`, `GET /api/yarns` | Vorschläge für Marke und Name aus unserer Liste. Ist Marke + Name schon bekannt (andere Farbe): Knopf «Übernehmen» für Stärke, Gewicht, Lauflänge, Faser, Nadel. Ist eine Stärke gewählt und die Nadel leer: Empfehlung nach Craft Yarn Council zum Übernehmen. |
| Datenmodell | `lib/yarn-schema.ts` | Pro Strichcode: Marke, Name, Farbname, Farbnummer, Stärkeklasse 0–7, Gramm, Meter, Faser (Material + %), Nadel mm (von–bis). Partie (Dye Lot) wird gelesen und angezeigt, aber **nicht** gespeichert: sie gilt nur für ein Knäuel, nicht für alle mit demselben Strichcode. |
| Speicher | `lib/yarn-store.ts`, `GET /api/yarns/:barcode`, `POST /api/yarns` | **Vorläufig** eine JSON-Datei `.data/yarns.json` (nicht in Git). Wird ersetzt, sobald der Datenbank-Anbieter feststeht; nur diese Datei ändert sich. Ein Strichcode kann nur einmal angelegt werden (409). |
| Export | `npm run export-yarns -- <ordner>` | Schreibt `yarns/<strichcode>.json` pro Garn und `index.json` in den Ordner (Standard `./export`, nicht in Git). Gedacht für einen Checkout des öffentlichen Repos. |

Einrichten: nichts nötig. Optional Claude: `ANTHROPIC_API_KEY` in `.env.local` (Vorlage `.env.example`), kostet pro neu
erfasstem Garn ca. 1 Cent.
Kamera geht nur über https oder `localhost`; zum Testen auf dem Handy braucht es https.

## Offen

- Öffentliches GitHub-Repo für die Wolldaten anlegen (Konto/Organisation klären) und Lizenz wählen (z. B. ODbL oder CC BY 4.0).
- Datenbank-Anbieter (ersetzt `.data/yarns.json`), danach den Export regelmässig automatisch laufen lassen.
- Korrigieren bereits gespeicherter Garne und Schutz vor Missbrauch (Login, Rate Limit) fehlen noch.
- Texterkennung bisher nur mit gezeichneten Test-Banderolen geprüft; mit echten Handyfotos (gewölbt, glänzend) testen und Regeln nachschärfen.

- Ravelry-API-Bedingungen lesen (braucht Login). Klären: kommerzielle Nutzung, Speichern/Cachen, Namensnennung, Rate Limits.
- Eigene Strichcode-Liste privat halten oder offen teilen (ODbL bei Open Products Facts)?
