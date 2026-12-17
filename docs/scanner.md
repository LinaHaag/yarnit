# Wolle scannen

Stand: 11.12.2026. Recherche, welche Wolldaten es schon gibt, und vorgeschlagener Ablauf für den Scanner.
Noch nicht entschieden (siehe offene Entscheidung 5 in [funktionen-machbarkeit.md](funktionen-machbarkeit.md)).

## Ergebnis der Recherche

Es gibt **keine offene, fertige Wolldatenbank** und **keine offene Datenbank Strichcode → Wolle**. Online-Wollshops zeigen den Strichcode aber oft pro Farbe an. Daraus haben wir einen Startbestand gebaut (siehe «Startbestand»).

| Quelle | Inhalt | Zugang | Bewertung |
| --- | --- | --- | --- |
| [Ravelry](https://www.ravelry.com) | Grösster Wollkatalog: Marke, Stärke, Lauflänge, Gewicht, Faser, Nadelstärke, Fotos | API mit kostenlosem Entwicklerkonto (ravelry.com/pro/developer) | Beste Daten. API-Bedingungen nur mit Login lesbar, **noch nicht geprüft** (kommerzielle Nutzung, Speichern/Cachen, Namensnennung). Kein Strichcode-Feld bekannt. |
| [Yarn Colorways API](https://temperature-blanket-web-app.pages.dev/api/yarn-colorways) (temperature-blanket.com) | Marken, Garne, Stärke-Klasse, Farben mit ungefährem Hex-Wert | Nur über RapidAPI, Gratis-Plan 500 Aufrufe/Monat, kein Download | Lizenz CC BY 4.0 (kommerziell erlaubt mit Namensnennung). Keine Faser, Lauflänge oder Strichcode, also nur für Farben. |
| [Open Products Facts](https://world.openproductsfacts.org) | Offene Strichcode-Datenbank für Nicht-Lebensmittel | Freie API, ohne Login | Geprüft am 11.12.2026: nur etwa 15 Garne, meist nur Strichcode oder Marke + Name, keine Lauflänge, Faser oder Nadelstärke. **Als Datenquelle unbrauchbar**, aber möglicher Ort, um gesammelte Strichcodes zu teilen. Lizenz ODbL: eine daraus abgeleitete, veröffentlichte Datenbank muss unter derselben Lizenz offen sein. |
| [Craft Yarn Council](https://www.craftyarncouncil.com/standards/yarn-weight-system) | Standard-Stärkeklassen 0 Lace … 7 Jumbo mit Nadelstärke und Maschenprobe | Öffentliche Referenz | Feste Grundlage für Regeln: Stärkeklasse → Nadelstärke, Maschenprobe |
| [Yarnplaza / Wolplein](https://www.yarnplaza.com) (Wollshop) | Pro Farbe eine Produktseite mit **EAN-Strichcode**, Farbnummer, Gewicht, Lauflänge, Faser, Nadelstärke | Öffentliche Shop-Seiten (Shopify, Produktdaten als JSON) | Geprüft am 11.12.2026: **beste Quelle für Strichcode → Garn.** Daraus stammt unser Startbestand (siehe unten). Kein offizielles Datenangebot: vor einer Veröffentlichung im öffentlichen Repo klären, ob das erlaubt ist. |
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
| Formularhilfen | `app/scan/yarn-form.tsx`, `GET /api/yarns` | Vorschläge für Marke und Name aus unserer Liste. Ist Marke + Name schon bekannt (andere Farbe): Knopf «Übernehmen» für Nadel, Gewicht, Lauflänge, Zusammensetzung. **Zusammensetzung** (früher «Faser»): Zeile antippen öffnet pro Material ein kleines Zahlenrad für den Anteil (1–100 %) und daneben eine Auswahl des Materials (Wolle, Schurwolle, Merino, Baumwolle, Polyamid … aus `lib/material.ts`, gleiche Namen wie die Texterkennung) mit «Andere …» zum Eintippen. «+ Material hinzufügen» schlägt den Rest bis 100 % vor; die Summe wird angezeigt («✓ 100 %» oder z. B. «90 % von 100»). Nadelstärke wird mit **zwei Zahlenrädern «von» und «bis»** gewählt. Sie gehen erst auf, wenn man die Zeile «Nadelstärke» antippt, und mit «Fertig» wieder zu (wie beim Wecker: drehen, antippen oder Pfeiltasten; `app/scan/zahlenrad.tsx`). Die Räder zeigen die üblichen metrischen Grössen 1,5–25 mm; «bis» auf «–» heisst eine einzige Grösse. Gelesene Werte werden auf die nächste übliche Grösse gerundet. Falscher Strichcode: Meldung sagt, ob eine Ziffer nicht stimmt (Prüfziffer) oder die Anzahl Ziffern falsch ist. |
| Aussehen | `app/ui/`, `app/globals.css` | Lo-Fi-Look (siehe [design-lofi.md](design-lofi.md)). |
| Ins eigene Material | `app/aktionen/material.ts` (`garnHinzufuegen`) | Seit Etappe 1: «Gefunden» → Anzahl Knäuel → «Zu meinem Material hinzufügen». Neu erfasstes Garn: Formular mit «Anzahl Knäuel» und «Färbepartie», Speichern legt es in der Wolldatenbank **und** im eigenen Material ab. Gleicher Strichcode im Material zählt nur Knäuel dazu. Danach: «Zum Garnprofil», «Weitere Farbe erfassen» (übernimmt alle Angaben, nur Farbe und Strichcode neu; auch über «+ Farbe» im Garnprofil, `/scan?weitere=<id>`), «Nächstes Garn scannen». «Ohne Strichcode erfassen» (`/scan?ohne=1`) legt Garn nur im eigenen Material an. |
| Korrigieren | `PUT /api/yarns/:barcode`, «Angaben bearbeiten» | Auf «Gefunden» und «Gespeichert» kann man die Angaben eines gespeicherten Garns korrigieren oder ergänzen. Der Strichcode bleibt fest. Seit Etappe 1 nur angemeldet (Seite und API prüfen die Sitzung); jede Änderung steht in `yarn_changes`. |
| Kamera-Erlaubnis | `app/scan/barcode-camera.tsx` | Die Seite fragt beim Öffnen direkt nach der Kamera. Ist sie blockiert oder fragt der Browser nicht: Knopf «Kamera erlauben» (fragt direkt im Klick, wie Safari es verlangt) und Hinweis auf die Website-Einstellungen. Eigene Meldungen für «keine Kamera» und «Kamera von anderer App belegt». |
| Garndicke | `lib/garndicke.ts` | Wird **nicht eingetippt**, sondern aus der Nadelstärke berechnet (Mitte von «von–bis», Grenzen nach Craft Yarn Council) und angezeigt, z. B. «Dünn · Sockenwolle». Ohne Nadel gilt ein Wort von der Banderole (DK, Aran …), sonst bleibt sie leer. Grund: Die Stärke-Klasse steht auf vielen europäischen Banderolen nicht, die Nadel fast immer. Tests: `lib/garndicke.test.ts`. |
| Datenmodell | `lib/yarn-schema.ts` | Pro Strichcode: Marke, Name, Farbname, Farbnummer, Farbton (`colorHex`, optional), Garndicke (Feld `weightClass`, Klasse 0–7), Gramm, Meter, Faser (Material + %), Nadel mm (von–bis). Partie (Dye Lot) wird gelesen und angezeigt, aber **nicht** gespeichert: sie gilt nur für ein Knäuel, nicht für alle mit demselben Strichcode. |
| Startbestand | `data/garne-startbestand.json`, `lib/startbestand.ts` | 667 echte Strichcodes, siehe «Startbestand» unten. Mit Supabase einmal per `npm run import-startbestand` importiert, ohne Supabase direkt aus der Datei gelesen. |
| Speicher | `lib/yarn-store.ts` (wählt), `lib/yarn-store-supabase.ts`, `lib/yarn-store-datei.ts`, `GET /api/yarns/:barcode`, `POST /api/yarns` | **Supabase** (seit 11.12.2026), wenn `SUPABASE_URL` und `SUPABASE_SECRET_KEY` gesetzt sind. Sonst lokal ohne Konto: JSON-Datei `.data/yarns.json` (nicht in Git) plus Startbestand. Ein Strichcode kann nur einmal angelegt werden (409). Jede Korrektur wird in Supabase mit Stand davor/danach in `yarn_changes` festgehalten. Feld `source`: `label-photo` (von einer Nutzerin erfasst) oder `startbestand`, dazu beim Startbestand `sourceUrl`. |
| Supabase | `supabase/migrations/0001_yarns.sql`, `npm run import-startbestand` | Projekt «yarnit» (Organisation «Yarnit», Region Europa, Gratis-Plan). Tabellen `yarns` und `yarn_changes`, RLS an ohne Policies, Rechte nur für `service_role`: Browser und öffentlicher Schlüssel kommen nicht an die Daten, nur unser Server mit dem Secret Key. Der Import lädt den Startbestand und überschreibt nichts, was schon in Supabase ist (darf mehrfach laufen). Eingerichtet und Startbestand (667) importiert am 11.12.2026. |
| Export | `npm run export-yarns -- <ordner>` | Schreibt `yarns/<strichcode>.json` pro Garn und `index.json` in den Ordner (Standard `./export`, nicht in Git). Gedacht für einen Checkout des öffentlichen Repos. Exportiert nur die eigene Datei, **nicht** den Startbestand. |

Einrichten: lokal nichts nötig (ohne Supabase-Schlüssel läuft alles über `.data/yarns.json`). Für die gemeinsame Datenbank: `SUPABASE_URL` und `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys → Secret keys) in `.env.local`. Den Secret Key nie in den Browser-Code, ins Git oder in Chats. Optional Claude: `ANTHROPIC_API_KEY` in `.env.local` (Vorlage `.env.example`), kostet pro neu
erfasstem Garn ca. 1 Cent.
Kamera geht nur über https oder `localhost`; zum Testen auf dem Handy braucht es https.

## Startbestand (11.12.2026)

Damit schon beim ersten Scan etwas gefunden wird: **667 Garne mit echtem Strichcode** in `data/garne-startbestand.json`.

- **Quelle:** Produktseiten des Wollshops Yarnplaza (Wolplein), abgerufen am 11.12.2026. Pro Garn steht die Seite in `sourceUrl`.
- **Garnlinien:** DROPS Merino Extra Fine (34), Alpaca (40), Nepal (29), Karisma (36), Safran (46), Paris (5), Baby Merino (38);
  Scheepjes Catona 50 g (145), Stone Washed (48); Lana Grossa Cool Wool (46), Meilenweit 6-fach 150 Unito (7);
  Lang Yarns Merino 120 (37); Stylecraft Special DK (122); Katia Basic Merino (34).
- **Nichts geschätzt:** Strichcode, Farbnummer und Farbname kommen aus den Produktdaten der Seite. Gewicht, Lauflänge, Faser und
  Nadel stehen auf jeder Farbseite einer Linie gleich. Bei 2 Farben (DROPS Alpaca 9048, Karisma 093) fehlen sie auf der Seite,
  dort sind die Felder leer. Garndicke wird wie in der App aus der Nadel berechnet (darum z. B. DROPS Alpaca, Nadel 3 mm, als
  «Dünn · Sockenwolle», obwohl DROPS sie als Sport einordnet).
- **Geprüft:** Alle Strichcodes haben eine gültige Prüfziffer, keiner kommt doppelt vor (Test `lib/startbestand.test.ts`).
  Die Präfixe passen zu den Herstellern (707172 Garnstudio/DROPS, 871773 Scheepjes, 403349 Lana Grossa, 761186 Lang Yarns,
  503453 Stylecraft, 8435 Katia). Stichprobe: Lana Grossa Cool Wool 431 = 4033493003872 auch bei einem zweiten Shop (Verelana).
- **Bekannte Schwächen:** Die Farbnamen sind die englischen Namen des Shops, teils aus dem Niederländischen übersetzt und nicht
  immer die des Herstellers (z. B. DROPS Paris 75 «Room» = «Rahm», Alpaca 9057 «Zonnekus», Stylecraft 1204 «Camation»).
  10 Farben haben keinen Farbnamen (nur Nummer). Faser «mercerized cotton» (Catona) ist als «Baumwolle» gespeichert.
- **Aktualisieren/Erweitern:** neue Linien auf dieselbe Art aus den Produktseiten holen; Werte nie von Hand ergänzen.

## Design (11.12.2026)

**Seit Etappe 1 (Lo-Fi im Code) überholt:** Der Scanner sieht jetzt aus wie der Lo-Fi (grau, Inter, keine Knäuel-Illustration,
keine Ringe, Fakten als Liste). Siehe [design-lofi.md](design-lofi.md). Der Ablauf unten gilt weiter; der Abschnitt bleibt
als Verlauf stehen.

**Figma (Lo-Fi, Abschnitt «03 · Scan-Flow Wolle»)** zeigt seit 11.12.2026 genau diesen umgesetzten Ablauf in 8 Screens mit
Annotation: 1 Kamera · 2 Garn nicht gefunden · 3 Banderole wird gelesen · 4 Ergebnis prüfen · 5 Nadelstärke wählen ·
6 Farbe & Zusammensetzung · 7 Gefunden / Gespeichert · 8 Angaben bearbeiten. Die früheren Varianten A/C und «Scan
fehlgeschlagen» sind dort entfernt; sie liegen im Figma-Versionsverlauf unter «Vor Update: 03 · Scan-Flow Wolle».
Der Lo-Fi bleibt grau; Farben und Look stehen unten.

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
  `surfaceAlt` statt mit Rahmen. **Alle einstellbaren Zeilen sind zugeklappt** (Wert + Stift) und gehen erst beim
  Antippen auf, «Fertig» klappt sie wieder zu. Offen sind am Anfang nur fehlende Pflichtangaben (Name, Strichcode).
  Farbnummer, Farbname und Farbton stecken zusammen in der Zeile «Farbe»; zu zeigt sie einen Farbpunkt. Nadelstärke über Zahlenräder von–bis, darunter die berechnete «Garndicke». «Für dich» (Nadel
  nach Maschenprobe) fehlt noch, weil es noch kein Profil mit Maschenprobe gibt.
- **Gefunden / Gespeichert:** wie «Drops Alpaca» im Konzept: Kopf-Fläche in einem sehr hellen Ton der Garnfarbe (ohne erkannte Farbe beige) mit Wollknäuel in der Garnfarbe, Marke klein über dem Namen,
  dunkler Chip mit der Farbe, drei Ringe (Gramm, Meter, mm Nadel), Details, «Angaben bearbeiten», «Nächstes Garn scannen».
- **Tokens:** in `app/globals.css`. Palette mit den Konzept-Namen (`ink`, `line`, `surface-alt`, `tuerkis`, `pink`, `gelb` …)
  und semantische Namen (`marke-primaer`, `text-hinweis` …), die darauf zeigen.
- **Abweichungen für Lesbarkeit:** `inkMuted` (#A0A6B2) ist auf Weiss zu blass für Text. Hinweistext ist darum etwas
  dunkler (#767C89). Auf der pinken Fläche steht dunkler statt weisser Text.
- **Icons:** die Lo-Fi-Icons als SVG in `public/design/`, per CSS-Maske eingefärbt. Wollknäuel als einfaches SVG im Code
  (`Knaeuel` in `app/scan/knaeuel.tsx`, Sticker-Stil mit dunkler Umrandung und Strängen in zwei Tönen der Garnfarbe,
  seit 11.12.2026; siehe `docs/login.md`), da es die Illustrationen aus dem Konzept noch nicht als Datei gibt.

Noch nicht umgesetzt: «Volle Knäuel / Angebrochen» und «Nachkaufen» (gehören zum eigenen Material, das es noch nicht gibt),
«Passt zu», Modus-Schalter «Erfassen / Laden-Modus», Tab-Bar. Die Farbe des Knäuels und des Farbpunkts kommt aus dem **Farbnamen** (`lib/garnfarbe.ts`): Farbwörter auf
Deutsch/Englisch (und ein paar französische/italienische) wie «Signal Red», «Salbei», «Dunkelblau», «Wollweiss» werden einem
ungefähren Farbwert zugeordnet; «hell»/«dunkel» machen ihn heller/dunkler. Farbnummern helfen nicht (jede Marke zählt anders).
Im Formular gibt es darunter die Zeile **«Farbton»** mit Farbfeldern (und «eigene Farbe»): vorbelegt aus dem Farbnamen,
antippen, wenn er nicht passt. Der Farbton wird als `colorHex` (#rrggbb) mit dem Garn gespeichert und hat Vorrang vor dem
Farbnamen. Ist gar keine Farbe bekannt, bleibt das Knäuel grau auf beigem Grund, mit dem Knopf «Farbe wählen».
Seit 17.12.2026 (Usability-Test): 32 Farbtöne (`FARBTOENE` in `lib/garnfarbe.ts`), jeder mit Namen nur für den
Screenreader («Rot»), in der Oberfläche ohne Namen (Entscheid Lina: die genaue Farbe zeigt das Foto). Ohne Strichcode ist
nur der Name Pflicht («Hersteller (optional)»), mit Strichcode auch der Hersteller; die Meldung steht beim fehlenden Feld
und der Fokus springt hinein. «+»/«−» bei «Anzahl Knäuel» zählen ganze Knäuel, halbe per Eintippen. Ist das Garn
(gleicher Strichcode) schon im Material, steht vor dem Hinzufügen «Schon in deinem Material: … Nach dem Hinzufügen: …».
Lauflänge, Garndicke und Färbepartie haben ein «?» bzw. einen Satz zur Erklärung (`lib/begriffe.ts`).
Auf «Gefunden» gibt es keinen Hinweis «Kennen wir schon» mehr, nur nach dem Speichern eine Bestätigung.

## Offen

- Öffentliches GitHub-Repo für die Wolldaten anlegen (Konto/Organisation klären) und Lizenz wählen (z. B. ODbL oder CC BY 4.0).
- Live gehen: Vercel-Projekt anlegen, `SUPABASE_URL` und `SUPABASE_SECRET_KEY` dort als Umgebungsvariablen eintragen.
- Export (`npm run export-yarns`) liest noch `.data/yarns.json`, nicht Supabase. Umstellen, sobald das öffentliche Repo steht.
- **Offene Frage ans Team (12.12.2026):** Wer darf die gemeinsamen Garnangaben zu einem Strichcode ändern, und wer prüft Korrekturen? Vor einer grösseren Veröffentlichung entscheiden.
- Korrigieren geht nur noch angemeldet, aber ohne Rate Limit: jede angemeldete Person kann Angaben der gemeinsamen Wolldatenbank überschreiben. Vor dem Live-Gang Schutz vor Missbrauch einbauen.
- Texterkennung bisher nur mit gezeichneten Test-Banderolen geprüft; mit echten Handyfotos (gewölbt, glänzend) testen und Regeln nachschärfen.

- Ravelry-API-Bedingungen lesen (braucht Login). Klären: kommerzielle Nutzung, Speichern/Cachen, Namensnennung, Rate Limits.
- Eigene Strichcode-Liste privat halten oder offen teilen (ODbL bei Open Products Facts)?
- Startbestand stammt aus einem Shop: vor dem Veröffentlichen im öffentlichen Repo klären, ob das erlaubt ist (oder nur die eigenen Scans exportieren, wie jetzt).
