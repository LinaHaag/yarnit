# Patterns (Bibliothek, Detail, Erfassen)

Stand: 16.12.2026. Lo-Fi: «05 Patterns» und «02 Hinzufügen – Pattern erfassen». Gebaut in Etappe 2 (`feature/lofi-2-patterns`).

## Entscheide (11.12.2026)

- **Reihenfolge** (Entscheid 16.12.2026): «Meine Patterns» steht im Umschalter links und ist Standard (`/patterns`),
  «Entdecken» rechts (`/patterns?tab=entdecken`).
- **Entdecken** zeigt Beispiel-Patterns (Tabelle `patterns` mit `user_id = null`, 6 Stück aus der Migration
  `0002_lofi_mvp.sql`). Die Quellen sind **Platzhalter** («Beispielquelle (Platzhalter)», example.com) und werden später
  durch echte Gratis-Patterns mit Erlaubnis ersetzt.
- **Steckbriefe** (16.12.2026, Entscheid Lina): 5 gratis Hobbii-Patterns (Bubba, Nynne, Mini Lamb, Scallops rund und
  rechteckig) stehen als **Steckbrief mit Link** in Entdecken: Garne mit Farbe, Nadel, Material, Grösse, eigene
  Kurzbeschreibung und Link zur Hobbii-Seite unter «Original». **Keine Anleitung, kein PDF, kein Foto:** Die Anleitungen
  sind gratis, aber urheberrechtlich geschützt (© Hobbii, «Alle Rechte vorbehalten»); Hobbiis AGB und
  Datenschutzerklärung erlauben das Weiterverbreiten nicht. Daten in `data/katalog-patterns.json`, laden mit
  `npm run import-katalog` (feste IDs `…0101` bis `…0105`, mehrmals laufen lassen ist gefahrlos). Im Detail Tag
  «Steckbrief» und unter «Anleitung» der Hinweis, die Anleitung beim Original zu holen und selbst zu erfassen. Volle
  Anleitungen erst mit Erlaubnis von Hobbii.
- **Mehr Steckbriefe mit Bild** (16.12.2026, Entscheid Lara, seit 17.12.2026 in `main`; Katalog muss mit `npm run import-katalog` geladen werden):
  91 weitere Gratis-Patterns von hobbii.ch (Liste «Gratis», Seiten 1 und 2; IDs `…0106` bis `…0196`), dazu Bilder
  für alle 96. Hobbii hat rund 2'100 Gratis-Anleitungen (45 Seiten); weitere Seiten nach Bedarf. Begründung: Ohne Bild weiss man nicht, was man häkelt. **Bilder werden nicht kopiert**, sondern
  live von Hobbiis CDN angezeigt (`bildUrl` in der Datei → `image_path` mit voller https-Adresse; `istExternesBild` in
  `lib/daten.ts` gibt https-Adressen unverändert weiter, wie beim Vorschaubild aus dem Link-Import), mit «Bild: hobbii.ch»
  im Detail (Seite des Originals).
  Yarnit bleibt offen (keine Zugangsliste). **Rechtliche Grauzone, bewusst so entschieden:** Die Bilder sind
  urheberrechtlich geschützt (© Hobbii bzw. Designer), es gibt keine Erlaubnis. Einbinden ohne Kopie gilt in der EU oft
  als zulässig, sicher ist es nicht (Schweiz weniger klar). Risiko: Abmahnung oder gesperrte Bild-Adressen. Bei einer
  Beschwerde oder vor einem grösseren Start: Bilder entfernen (`bildUrl` löschen, `npm run import-katalog`) oder
  Erlaubnis von Hobbii holen. Nicht übernommen: «Everyday T-Shirt» und «Chic – Tasche» (tunesisch häkeln, kennt die App
  nicht) und «Twinlace» (Seite nur auf Englisch). Garne und Nadeln stehen nicht auf Hobbiis Seite, nur in den PDFs: Diese
  Steckbriefe haben deshalb keine Garnliste («Garn und Nadel stehen in der Anleitung beim Original»).
- **Keine Wishlist:** Herz = merken. Gemerkte sind markiert und lassen sich filtern. **Meine Patterns** = eigene
  (hochgeladene/erfasste) plus gemerkte.
- **Ordner** wählt man nicht beim Erfassen, sondern danach (Ordner-Icon im Detail, «Patterns hinzufügen» im Ordner).
- **Filter** wie im Lo-Fi: Herkunft, Technik, Objekt, Garndicke, Nadelgrösse, «Nur Alles da», Sortieren. Seit 16.12.2026
  hat jede Kategorie einen Chip «Alle» (Standard, aktiv); wer einen oder mehrere Werte wählt, schaltet «Alle» automatisch
  ab. Ist nichts mehr gewählt, gilt wieder «Alle». In der Adresse mit Komma, z. B. `?technik=stricken&dicke=3,4`. Alles steht in
  der Adresse (`/patterns?tab=entdecken&technik=haekeln…`), Logik in `lib/pattern-filter.ts` (getestet).
- **«Alles da»:** für jedes Garn des Patterns ein eigenes Garn gleicher Dicke, das reicht (oder Menge unbekannt), und
  eine eigene Nadel im Bereich. «Reicht / fehlen ~x g» nur, wenn das Pattern Meter nennt, immer als Schätzung.
- **Erfassen ohne KI** (beim Testen gibt es keinen Schlüssel):
  - **PDF:** wird hochgeladen (privater Bucket), der Text (`unpdf`) wird zur Anleitung. Eingescannte PDFs ohne Text →
    «nicht lesbar», das PDF bleibt als Original.
  - **Link:** YouTube → Beschreibung des Videos (aus der Watch-Seite) wird zur Anleitung, Link und Länge werden
    gespeichert. Andere Webseiten → sichtbarer Text der Seite. Verlinkte PDFs werden wie PDFs gelesen.
    Seit 17.12.2026: Titel ohne Seitenname, Vorsatz («Crochet the») und «Free Pattern»,
    Sonderzeichen wie «&mdash;» richtig (`seitenTitel`). **Vorschaubild der Seite** (og:image) wird als Bild
    **verlinkt, nicht kopiert** (`seitenBild`; `image_path` ist dann eine https-Adresse, `istExternesBild` in
    `lib/daten.ts`). Verschwindet das Bild beim Original, ist es auch bei uns weg.
  - **Blog-Anleitungen ohne Rundennummern** (seit 17.12.2026, `anleitungOhneNummern`): Findet das Auslesen keine
    «Rd 1»-Angaben, erkennt es Rundenzeilen an Maschen-Kürzeln plus Maschenzahl («*inc* x 6 [12]», «6sc into MR»),
    nummeriert sie («Rd 2: …»), fasst gleiche Runden hintereinander zusammen («Rd 7–9»), trennt Teile bei einem neuen
    Magic Ring («Wings – MAKE 2» → Abschnitt mit 2 Wiederholungen) und lässt Zeilen wie «Change to black» als Hinweis
    stehen. Text davor (Blog-Einleitung) fällt weg, Aufzählungen daraus kommen als «Vor dem Start» in die Hinweise;
    nach dem Schlussgruss («Happy crocheting», Kommentare, Werbung) ist Schluss. Werbung in «*** … ***» fällt aus der
    Kurzbeschreibung. Wer das Pattern vorher importiert hat, muss den Link neu einfügen.
  - **Fotos** («Anleitung scannen»): Seiten werden nur angehängt, alles andere von Hand.
  - **Manuell erfassen:** leerer Editor.
  - **Auslesen ohne KI** (seit 16.12.2026, `entwurfAusText` in `lib/pattern-text.ts`): Überschriften in GROSSBUCHSTABEN
    oder «Titel:» teilen den Text in Blöcke. Teile wie «KOPF», «AUGEN x 2» werden Abschnitte (Wiederholungen aus «x 2»,
    Runden aus der höchsten «Rd/Runde/Reihe»-Nummer). MATERIAL → Garne («Bouclé» + «2 Knäuel Farbe …»), Nadel, weiteres
    Material («2 Sicherheitsaugen 9 mm»). GARN → Lauflänge pro Knäuel («50 g = 80 m»), daraus Gesamtmenge und geschätzte
    Garndicke. ABKÜRZUNGEN, INFOS UND TIPPS, GRÖSSE, MASSE und «Design:» → «Abkürzungen und Hinweise»; INFORMATION ZUR
    ANLEITUNG → Kurzbeschreibung; Titel nach «HÄKELANLEITUNG»; Objekt aus Stichwörtern (z. B. Kuschelfreund → Amigurumi).
    Shop-Blöcke (Hashtags, Bestellen, Fragen) und Fusszeilen fallen weg. Ohne Überschriften bleibt der ganze Text ein
    Abschnitt.
  - **Älterer Aufbau** (seit 16.12.2026, Test mit «Nynne – Stirnband», siehe test-befunde.md): Überschriften mit
    Doppelpunkt, Garne als «Name Fb. 22», Nadel «Nr. 4,5» ohne «mm» (Stopfnadeln bleiben Material), VERBRAUCH
    «Garn A/Garn B 25/12 (30/14) 35/16g» → Gramm der ersten Grösse (ganze Zeile in den Hinweisen), BREITE/LÄNGE in die
    Hinweise, «insgesamt 16 Reihen» als Reihenzahl. «Beschreibung» mit Schritten wird ein Abschnitt ohne Runden statt
    Kurzbeschreibung. Shop-Kennungen am Zeilenende (`hobbii-pattern-sku:…`) werden abgeschnitten, die Zeile bleibt.
    Titel aus der ersten kurzen Zeile, wenn der Dateiname nichts sagt (`nichtssagend`).
  - Ohne Garndicke im Pattern zeigt das Detail «Garndicke fehlt» statt «Fehlt» (`verfuegbarkeit`, Art `dicke-fehlt`). Getestet mit einem Beispiel im Aufbau eines Shop-PDFs; alles prüft man im Schritt «Ergebnis».
  - **Bild aus dem PDF** (Entscheid 16.12.2026): Das Foto mit der grössten Fläche auf den ersten zwei Seiten wird gleich
    als Pattern-Bild abgelegt (`pdfTitelbild` in `lib/pattern-import.ts`, JPEG über `sharp`, max. 1600 px; Logos, Banner
    und kleine Bilder fallen weg). Im Editor ersetzbar oder entfernbar. Speichert man das Pattern nicht, bleibt das Bild
    wie das PDF im Bucket liegen.
  - **Lauflänge aus der Wolldatenbank** (Entscheid 16.12.2026): Hat ein Garn keine Meter, aber die Wolldatenbank kennt
    den Namen genau (mit oder ohne Marke, Farbe wie «Fb. 22» wird ignoriert), zeigt der Editor «In der Wolldatenbank: …
    Übernehmen?». Erst beim Antippen kommen Knäuelgrösse, Lauflänge und Dicke dazu, die Meter werden aus den Gramm
    gerechnet (`lib/garn-vorschlag.ts`, getestet). Nur teilweise gleiche Namen («Alpaca» ≠ «Alpaca Silk») gelten nicht.
  - Lange Texte lassen sich mit «An Leerzeilen in Abschnitte teilen» zerlegen.
- **Farbe pro Garn** (Entscheid 16.12.2026): optionales Feld «Farbe» (`PatternGarn.color`, z. B. «Oatmilk 03»). Gleiches
  Garn in mehreren Farben = ein Eintrag pro Farbe mit eigener Menge. Ohne Farbe zeigt die Detailansicht nichts dazu
  (kein leeres Feld). Hast du ein Garn mit gleichem Namen (und gleicher Farbnummer oder gleichem Farbnamen), zeigt die
  Detailansicht «Gleiches Garn» bzw. «Gleiche Farbe» und nennt es zuerst (`gleichesGarn` in `lib/rechnen.ts`). Passend
  ist weiterhin, was die gleiche Dicke hat. Keine Migration nötig (Garne sind JSON).
  - **Auslesen:** «Name» + «3 Knäuel Oatmilk (03)» + «1 Knäuel Cognac (17)», «1 Knäuel Name in den Farben» mit Farben auf
    den Zeilen darunter, «in der Farbe Rose 09», «Name Fb. 22». Lauflänge aus GARN/GARNQUALITÄT gilt für jede Farbe.
- **Teile ohne Überschrift** (16.12.2026, Test Scallops rechteckig): Wechselt in einem Block das Wort vor der
  Rundenangabe («Reihe 1 …» → «Umrandung Runde 1 …»), teilt die App dort in eigene Abschnitte (`nachTeilen` in
  `lib/pattern-text.ts`). Einheitliche «Runde 1, 2, 3 …» bleiben ein Abschnitt. «PATTERN INFORMATION» ist die
  Kurzbeschreibung, der Gruss am Schluss («Ta-da!», «Viel Spass!») fällt weg.
- **Weitere Erkennung** (16.12.2026, Test Scallops und Mini Lamb): Blöcke nach «INFO UND TIPPS» ohne Runden sind Tipps
  (Hinweise), die Anleitung beginnt bei «Los geht’s» oder «Runde 1». Weitere Nadeln mit anderer Grösse sind eigene
  Nadeln (siehe «Mehrere Nadeln»). Sätze im Material («wird mit doppeltem Faden verarbeitet») als «Hinweis:». «(2 STÜCK)» = 2 Wiederholungen.
  Lange Beschreibung: erste Sätze als Kurzbeschreibung. Überschriften mit ß («MAßE») werden erkannt.
- **Garnmenge mit Knäueln** (16.12.2026): Pro Garn «Name/Rolle», Anzahl Knäuel, g und m pro Knäuel sowie Gesamtmenge.
  Die App rechnet gegenseitig aus (`garnMengeRechnen` in `lib/garndicke.ts`): Knäuel × Knäuelgrösse = Gesamt; Gesamt und
  Knäuel → Knäuelgrösse; Gesamt und Knäuelgrösse → Knäuel (auf halbe aufgerundet). Die Anzahl Knäuel hat +/- in halben
  Schritten und lässt sich auch eintippen (z. B. 1.5 oder 3.25), `Stepper` mit `eintippen`. Eine Knäuelgrösse, die die App
  selbst ausgerechnet hat, wird beim Hochzählen neu gerechnet (die Gesamtmenge bleibt); selbst eingegebene bleibt.
- **Bearbeiten** (16.12.2026): «Pattern bearbeiten» zeigt alle Felder direkt offen, ohne Stift und «Fertig»
  (`allesOffen` am `PatternEditor`). Beim Erfassen bleiben die zugeklappten Zeilen.
- **Abschnitt löschen** (16.12.2026): Nach dem Löschen erscheint «… gelöscht» mit «Rückgängig», der Abschnitt kommt an
  dieselbe Stelle zurück. Seit 17.12.2026 unten über der Speichern-Leiste, verschwindet nach 8 Sekunden.
- **Verlassen ohne Speichern** (17.12.2026): «Zurück» fragt «Änderungen verwerfen?», wenn etwas geändert oder (beim
  Erfassen) noch nichts gespeichert ist; beim Neuladen warnt der Browser. Beim Erfassen bleibt das Ergebnis als Entwurf
  im Browser (`lib/entwurf.ts`, localStorage, 7 Tage, pro Gerät) und ist nach dem Neuladen wieder da; Speichern oder
  «Verwerfen» löscht ihn.
- **Text einfügen** (17.12.2026): vierte Quelle beim Erfassen. Kopierter Text (Video-Beschreibung, E-Mail, Notiz) wird
  wie ein PDF ausgelesen (`/api/patterns/import` mit `text`), Quelle «manuell», ohne Original. Name = erste kurze Zeile.
- **Pattern löschen** (17.12.2026) nimmt Original-PDF, Fotos und Bild aus dem Speicher, ausser ein Projekt braucht sie.
- **Fachbegriffe** (17.12.2026): «?» bei Garndicke und Lauflänge erklärt sie (`app/ui/begriff.tsx`, Texte in
  `lib/begriffe.ts`); die Dicke steht mit deutschem Wort («Sport · fein»).
- **Auslesen** (17.12.2026, Usability-Test): «1 Knäuel Farbe Petrol» ohne Garnnamen unter einem Garn ist dasselbe Garn
  (mit Lauflänge); weitere Nadeln anderer Art (Nadelspiel neben Rundstricknadel) sind eigene Nadeln; «Diese 12
  Runden insgesamt 3 x stricken» = 3 Wiederholungen. Die Summe heisst «Runden», wenn die Anleitung in Runden geht.
- **Mehrere Nadeln** (17.12.2026, UX-Etappe 4, P3-03): Ein Pattern hat eine Haupt-Nadel und bis zu 6 weitere
  (`needles.weitere` im selben jsonb-Feld, keine Migration), jede mit Art, Grösse, Seillänge (nur Rundstricknadel,
  `cableCm`) und «Wofür» (`note`, aus Klammern wie «(nur für die Blume)»). Editor: «Weitere Nadel hinzufügen»; Detail und
  Projekt zeigen jede Nadel mit «Hast du»; «Alles da» braucht alle Nadeln (`alleNadeln` in `lib/rechnen.ts`).
- **Material in einer Zeile** (17.12.2026): «Material: 2 Knäuel Cool Wool, Farbe Rot, 50 g = 160 m; Häkelnadel 4 mm,
  Schere» wird wie ein MATERIAL-Block gelesen (`kompaktZerlegen`); die Zeilen danach bleiben im laufenden Abschnitt.
- **Beispiel-Patterns** (17.12.2026): Abkürzungen deutsch (fM, Zun, Abn, Lm, Km, Stb), Migration
  `0005_garn_notiz_beispiele.sql`.
- **Herz** (17.12.2026): heisst für den Screenreader «‹Pattern› merken»; nach dem Merken Hinweis «Gemerkt – du findest es
  unter Meine Patterns». **«Alles da»** zeigt «Teilweise da», wenn das Garn reicht, aber die Nadel fehlt; bei gleichem
  Garn rechnet die Fehlmenge in Gramm.
- **Garndicke geschätzt** (16.12.2026): Lässt man die Dicke offen, schätzt die App sie aus den Metern pro 100 g
  (`garndickeAusLauflaenge`, z. B. 160 m/100 g → Aran) und markiert sie als «geschätzt» (`weightEstimated`). Wählt man
  selbst eine Dicke, gilt diese. Unter den Chips steht pro Dicke die typische Lauflänge und Nadel.
- **Detail** (16.12.2026): Bild immer ganz sichtbar in der Mitte, dahinter dasselbe Bild unscharf. Nadel- und
  Garn-Zeilen nur mit Icon (Icon passend zum Nadeltyp, siehe design-hifi.md «Icons»), weiteres Material
  ohne Icons. Ohne passendes Garn steht «Fehlt – Du hast kein passendes Garn registriert», «~x g fehlen» nur, wenn ein
  passendes Garn da ist, aber nicht reicht.
- **Anleitung = Abschnitte** mit Titel, Text und optional Wiederholungen und Runden je Wiederholung (für den
  Rundenzähler im Projekt). Keine Grössen-Varianten (zu gross fürs MVP). Entscheid 16.12.2026: Beim Erfassen
  wählt man keine Grösse; später soll man die Grösse beim **Projekt starten** wählen (für wen es ist), noch offen.

## Screens und Code

| Screen | Route | Datei |
| --- | --- | --- |
| Bibliothek (Meine Patterns / Entdecken, Ordner, Chips, Suche, Filter-Sheet, leerer Zustand) | `/patterns` | `app/patterns/page.tsx`, `teile.tsx`, `karte.tsx` |
| Pattern-Detail (Garn mit passenden eigenen Garnen, Nadeln mit «Hast du», Material, Original, Abkürzungen und Hinweise, Anleitung, Herz, «Als Projekt starten», In Ordner speichern) | `/patterns/[id]` (`?neu=1` zeigt «Pattern gespeichert») | `app/patterns/[id]/page.tsx` |
| Bearbeiten (nur eigene) | `/patterns/[id]/bearbeiten` | `…/bearbeiten/formular.tsx` |
| Ordner | `/patterns/ordner/[id]` | `app/patterns/ordner/[id]/page.tsx` |
| Pattern erfassen: Start, Seiten scannen, wird gelesen, nicht lesbar, Ergebnis prüfen | `/patterns/neu` | `app/patterns/neu/erfassen.tsx`, Editor `app/patterns/editor.tsx` |

API: `POST /api/patterns/import` mit `{ pdfPfad }` oder `{ link }` → Entwurf. Netz-Code in `lib/pattern-import.ts`, reine
Funktionen in `lib/pattern-text.ts` (getestet). Server-Aktionen: `app/aktionen/patterns.ts`, Prüfung mit zod in
`lib/pattern-schema.ts`.

**Sicherheit beim Link-Abruf:** nur http/https, keine Zugangsdaten im Link, nur Port 80/443, alle Adressen des Hosts
müssen öffentlich sein (keine privaten/lokalen IPs, Schutz vor SSRF), höchstens 3 Weiterleitungen (jede geprüft),
8 Sekunden, 3 MB (PDF 12 MB). Offen: Zwischen Prüfung und Abruf löst `fetch` den Namen nochmals auf (DNS-Rebinding);
vor dem Live-Gang über einen festen Resolver oder einen Proxy abrufen.

## Offen

- Echte Gratis-Patterns mit Erlaubnis statt der Platzhalter.
- Mit KI-Schlüssel: Patterns mit anderem Aufbau und Fotos auslesen (das Auslesen ohne KI deckt nur klar gegliederte
  Texte ab, siehe funktionen-machbarkeit.md).
- Doppelfädig (zwei Garne zusammen) wird nicht eigens erfasst; die Garne stehen einzeln da.
- YouTube liest die Beschreibung aus der Watch-Seite; das kann brechen, wenn YouTube die Seite ändert (Alternative: YouTube Data API mit Schlüssel).
