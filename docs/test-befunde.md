# Test-Befunde

Hier sammelt Lina, was ihr beim Durchtesten der App auffällt. **Noch nicht umgesetzt.** Die Punkte werden später
gesammelt angegangen. Wenn ein Punkt erledigt ist, wird er abgehakt und mit Datum und Branch notiert.

Art: **Fehler** (funktioniert nicht wie gedacht), **Wunsch** (soll anders oder neu sein), **Design** (Aussehen).

## Material

### Zubehör

- [x] **Rundstricknadeln: mehrere Grössen auf einmal erfassen** (Wunsch, 16.12.2026) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`).
  - Heute: Rundstricknadeln werden einzeln erfasst (eine Grösse pro Mal), siehe [material.md](material.md).
  - **Schalter «Modular» an:** Wie bei normalen Stricknadeln mehrere Grössen auf einmal wählen (es werden ja nur die
    Spitzen erfasst, die Seile separat).
  - **Schalter «Modular» aus:** Entweder-oder, je nachdem was man zuerst wählt:
    - **mehrere Grössen + eine Seillänge** (gilt für alle gewählten Grössen), oder
    - **mehrere Seillängen + nur noch eine Grösse** wählbar.
    - Wer andere Kombinationen hat, erfasst einfach ein zweites Mal.
  - **Seillänge offen lassen** gibt es schon und bleibt. Wichtig: Auch ohne Länge gilt die Nadel als **fixe
    (verbundene) Rundstricknadel**, nicht als modular und nicht als einzelne Nadeln.
  - Zur Erinnerung, so soll es bleiben: Nur **modulare** Rundstricknadeln zählen bei Patterns, die normale
    Stricknadeln verlangen, mit (Vorschläge, «Alles da»). Fixe zählen dort nicht. Im Code heute schon so
    (`ersatzFuer` in `lib/rechnen.ts`), beim Umbau nicht kaputtmachen.

- [x] **Vorgabe für die Anzahl je nach Nadeltyp** (Wunsch, 16.12.2026) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`).
  - Stricknadeln und modulare Rundstricknadeln (Spitzen): Anzahl **2** vorausgefüllt.
  - Nadelspiel: Anzahl **5** vorausgefüllt.
  - Man kann die Zahl weiterhin ändern.
  - Die Anzahl zählt **einzelne Nadeln**: 2 = ein Paar (geklärt 16.12.2026).

## Patterns

### Übersicht

- [x] **«Meine Patterns» zuerst** (Wunsch, 16.12.2026) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`). «Entdecken» neu unter `?tab=entdecken`.
  - Heute: Umschalter «Entdecken | Meine Patterns», Entdecken ist Standard (`/patterns`), Meine über `?tab=meine`
    (`app/patterns/page.tsx`).
  - Neu: **«Meine Patterns» links und Standard** beim Öffnen von Patterns, **«Entdecken» rechts**, über den Umschalter
    erreichbar.
  - Beim Umsetzen alle Links auf `/patterns` bzw. `?tab=meine` prüfen (z. B. nach dem Speichern, Herz, Ordner),
    damit man nach wie vor am richtigen Ort landet.

### Pattern erfassen / Editor

- [x] **Anzahl Knäuel mit +/- Knöpfen** (Design, 16.12.2026) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`). Schritt 0.5, Zahl eintippbar.
  - Beim Garn im Pattern ist «Knäuel» heute ein normales Eingabefeld (`app/patterns/editor.tsx`, Mengenfelder).
  - Soll wie sonst in der App mit **+/-** dargestellt werden (Baustein `Stepper` in `app/ui/interaktiv.tsx`).
  - **Halbe Knäuel erlaubt**, und man soll auch **eine eigene Zahl eintippen** können (z. B. 1,5 oder 3,25), nicht nur
    über +/- (geklärt 16.12.2026).

- [x] **«Pattern bearbeiten»: Felder direkt bearbeitbar, ohne Stift** (Wunsch, 16.12.2026) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`).
  - Heute: Jede Zeile ist zugeklappt mit Wert und Stift, erst nach Antippen öffnet sie sich mit «Fertig»
    (`EditZeile` in `app/patterns/editor.tsx`).
  - Neu: Wie beim Erfassen eines Patterns sollen die Felder (Name, Technik, Objekt, Kurzbeschreibung, Garne, Nadeln,
    Material, Gut zu wissen, Anleitung) **direkt offen und bearbeitbar** sein.

- [x] ~~**«Pattern bearbeiten»: Bild hinzufügen lässt sich nicht antippen**~~ Geht wieder (16.12.2026, Lina), nicht
  mehr nachvollziehbar. Nur beobachten, nichts umbauen. (Fehler, 16.12.2026)
  - Zeile «Bild (optional) – Kein Bild, antippen zum Hinzufügen» mit «+»: Antippen tut nichts, kein Foto-Auswahlfenster.
  - Gefunden am Pattern «Nynne – Stirnband». Code: `BildZeile` in `app/patterns/editor.tsx` (Datei-Feld in einem
    `<label>`); Ursache noch nicht untersucht.

### Pattern aus PDF erfassen: Test mit «Nynne – Stirnband» (16.12.2026)

Getestet von Claude mit Linas Account, lokal (`localhost:3000`, Stand `main` nach PR #12). PDF: Hobbii-Anleitung von
2019, 6 Seiten, mit Fotos pro Schritt. Anders aufgebaut als «Bubba der Frosch» (der klappte fast vollständig):
Überschriften mit Doppelpunkt statt in Grossbuchstaben, drei Grössen in Klammern, Verbrauch in Gramm für zwei Garne
in einer Zeile, keine Lauflänge, Nadel als «Nr. 4,5» ohne «mm». Das Pattern ist danach von Hand korrigiert und
gespeichert («Meine Patterns»).

**Was gut lief**

- Hochladen und Lesen ging schnell (wenige Sekunden), der PDF-Text ist sauber.
- Technik «Häkeln» erkannt. Shop-Teile («Bestelle Garn …», Copyright, «Seite 2») sind weg.
- Überschriften mit Doppelpunkt erkannt: «Häkelschrift» und «Anleitung - Montage» wurden eigene Abschnitte,
  «Maschenprobe», «Grösse» und «Abkürzungen» landeten in «Abkürzungen und Hinweise».
- Der Hinweis oben sagt, was erkannt wurde.
- Von Hand korrigieren klappt: Abschnitte löschen und umbenennen, Material entfernen, Nadel setzen, Garne ergänzen.
- Nach dem Speichern: Detail ist übersichtlich, Nadel zeigt «Hast du: 4.5 mm», Anleitung mit beiden Abschnitten.

**Was schlecht lief** (nach Schwere)

- [x] **Text geht verloren** (Fehler): Hobbii klebt eine unsichtbare Kennung (`hobbii-pattern-sku:…`) ans Ende der
  letzten Zeile jeder Seite. Der Filter für Fusszeilen wirft dann die ganze Zeile weg. Verloren gingen u. a.
  «hMg: hinteres Maschenglied», «einen “Knoten” bilden.», «vernähen.» und zweimal «dein hStb gehäkelt werden soll.»;
  übrig blieben einzelne Punkte «.». Das fällt beim Prüfen kaum auf.
  → Nur den Fusszeilen-Teil abschneiden (z. B. `hobbii-pattern-sku:\S+`, «Powered by …»), den Rest der Zeile behalten. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`).
- [x] **Nadel nicht erkannt, als Material gelandet** (Fehler): «Häkelnadel Nr. 4,5» hat kein «mm».
  → «Nr.» als Grösse lesen; Zeilen mit «nadel» nie ins weitere Material legen. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`). Stopf-/Sticknadeln bleiben Material.
- [x] **Garne als Material statt als Garn** (Fehler): «Alpaca Silk Fb. 22» und «Kid Silk Fb. 13» wurden weiteres
  Material, keine Garne. Ohne «Knäuel»-Zeile erkennt der Leser kein Garn.
  → «Fb.»/«Farbe» in der Zeile oder Namen aus der Zeile «Verbrauch» als Garn werten. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`).
- [x] **Verbrauch nicht verstanden** (Fehler): «Verbrauch: Alpaca Silk/Kid Silk 25/12 (30/14) 35/16g» wurde ein
  eigener Abschnitt in der Anleitung, ebenso «Breite: ca. 11,5 cm». Beides gehört zu Garnmenge bzw. Hinweisen.
  → Überschriften «Verbrauch», «Breite», «Länge» kennen; «a/b» auf die Garne verteilen. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`). Übernommen wird die erste Grösse, die ganze Zeile steht in den Hinweisen.
- [x] **Falsche Kurzbeschreibung** (Fehler): Die Überschrift «Beschreibung:» meint hier die Foto-Anleitung Schritt
  für Schritt; daraus wurde ein langer, unpassender Text. «Beschreibung» nur als Kurzbeschreibung nehmen, wenn sie
  vor der Anleitung steht und kurz ist, sonst als Abschnitt. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`). Als Abschnitt ohne Runden, damit der Rundenzähler nicht doppelt zählt.
- [x] **Name «download»** (Fehler): Der Titel steht in der ersten Zeile nach der Kopfzeile («Nynne – Stirnband»),
  erkannt wird nur der Titel nach «HÄKELANLEITUNG». Fallback: erste kurze Zeile ohne Ziffern/Shopnamen. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`). Nur wenn der Dateiname nichts sagt («download», «scan_0012» …).
- [x] **Objekt leer** (Fehler): «Stirnband» ist in keiner Stichwortliste. Stirnband, Haarband, Ohrenwärmer,
  Handschuhe, Stulpen → Accessoire. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`).
- [x] **«Fehlt – Du hast kein passendes Garn registriert» stimmt nicht ganz** (Fehler): Erscheint auch, wenn das
  Pattern keine Garndicke hat; dann kann die App gar nicht suchen. Bei unbekannter Dicke eher «Garndicke fehlt, darum
  kein Vorschlag» oder nichts zeigen. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`). Neu: «Garndicke fehlt – Ergänze sie, dann sucht die App passendes Garn».
- [x] **Reihen fehlen** (Wunsch): «16 Reihen» steht im Text, die Rundenzahl blieb leer. Sätze wie «insgesamt 16 Reihen»
  lesen. Das Feld heisst «Runden je Wiederholung», bei Reihen-Patterns passt «Runden/Reihen» besser. ✅ Erledigt 16.12.2026 (`feature/pattern-auslesen-2`). Feld heisst jetzt «Runden/Reihen je Wiederholung».
- [ ] **Grössen** (Wunsch, zurückgestellt): Entscheid 16.12.2026: Beim Erfassen keine Grösse wählen, erst beim
  **Projekt starten** (man weiss vorher nicht, für wen). Noch nicht umsetzen, offen für später. Drei Grössen in Klammern («78(84)90 lm», «25/12 (30/14) 35/16g»). Die App hat keine
  Grössen; Garnmenge musste von Hand für eine Grösse gewählt werden. Mindestens die gewählte Grösse speichern
  können («Ich mache Grösse 54»), damit die Menge stimmt.
- [x] **Ohne Lauflänge keine Dicke, kein Vorschlag** (Wunsch) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`): Vorschlag zum Antippen aus der
  Wolldatenbank bei genau gleichem Namen. Alpaca Silk und Kid Silk sind dort (noch) nicht drin, nur z. B. DROPS. Das PDF nennt nur Gramm. Bei bekannten Garnnamen
  (Alpaca Silk, Kid Silk) könnte die Wolldatenbank die Lauflänge liefern.
- [x] **Bilder aus dem PDF** (Wunsch) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`): grösstes Foto der ersten Seiten automatisch als Bild. Das PDF hat Fotos (Titelbild, Schritte); die App nimmt keins als Bild.
  Erstes grosses Bild als Vorschlag fürs Pattern-Bild.
- [x] **Zahlen mit Punkt** (Design) ✅ Entschieden und erledigt (16.12.2026, `feature/pattern-auslesen-2`): überall Schweizer Schreibweise mit Punkt
  («4.5 mm», «1.5 Knäuel»), auch bei Eingaben und Hilfetexten. Eintippen mit Komma geht weiterhin.
- [x] **Löschen ohne Rückfrage** (Wunsch) ✅ Erledigt (16.12.2026, `feature/pattern-auslesen-2`): «Rückgängig» nach dem Löschen. Abschnitt löschen geht sofort, ohne Rückgängig.
- [x] ~~**Felder ohne Beschriftung für Screenreader**~~ Falscher Befund (16.12.2026): Die Felder stecken im `<label>`
  von `Feld` und haben damit einen Namen («Knäuel», «Gesamt (g)» …). Im Browser nachgeprüft.

**Nach den Korrekturen** (16.12.2026, `feature/pattern-auslesen-2`): Dasselbe PDF ergibt jetzt Name «Nynne –
Stirnband», Häkeln, Accessoire, Häkelnadel 4,5, Garne «Alpaca Silk, Fb. 22» (25 g) und «Kid Silk, Fb. 13» (12 g),
kein falsches Material, Abschnitte «Häkelschrift» (16 Reihen), «Beschreibung», «Anleitung - Montage» ohne
Textverlust, Verbrauch, Grösse, Breite, Maschenprobe und alle Abkürzungen in den Hinweisen. Offen bleiben die Wünsche
(Grössen, Lauflänge aus der Wolldatenbank, Bild aus dem PDF, Rückgängig) und der Entscheid zu den Zahlen.

**Fazit:** Für Hobbii-PDFs im neuen Aufbau (Grossbuchstaben) klappt das Auslesen ohne KI gut, für ältere oder andere
Aufbauten nur teilweise. Am dringendsten ist der Textverlust (unbemerkt falsche Anleitung). Danach Nadel, Garne,
Verbrauch und Titel. Für Grössen und Patterns ganz ohne Gliederung lohnt sich das Auslesen mit KI.
