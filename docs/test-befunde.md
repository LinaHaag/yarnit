# Test-Befunde

Hier sammelt Lina, was ihr beim Durchtesten der App auffällt. **Noch nicht umgesetzt.** Die Punkte werden später
gesammelt angegangen. Wenn ein Punkt erledigt ist, wird er abgehakt und mit Datum und Branch notiert.

Art: **Fehler** (funktioniert nicht wie gedacht), **Wunsch** (soll anders oder neu sein), **Design** (Aussehen).

## Material

### Übersichten mit Garn-Vorschau

- [ ] **Farb-/Bildvorschau zeigt nur einen Strich statt Kreise** (Fehler + Design, 16.12.2026, neu nach Start der
  Umsetzungs-Session)
  - Wo: Home, Kachel «Material» (ein senkrechter Strich unter «1 Knäuel · 7 Nadeln») und Material, «Deine
    Sammlungen» (Favoriten, In Projekt verwendet, eigene Sammlungen: drei graue Striche).
  - Soll: **kleine Kreise** als Teaser, je Garn die Farbe bzw. das Foto (`Garnkreis`). Bei mehreren **leicht
    überlappend wie im Hi-Fi in Figma**.
  - Vermutete Ursache: `Farbpunkt` in `app/ui/bausteine.tsx` ist ein `<span>` ohne `block`/`inline-block`, daher
    greifen Breite und Höhe nicht und nur der Rand ist als Strich zu sehen. Ausserdem rufen Home und Sammlungen
    `Farbpunkte` mit `einzeln` auf, also nebeneinander statt überlappend.
  - Leere Sammlungen (0 Farben): **gar nichts anzeigen**, keine Platzhalter-Kreise (geklärt 16.12.2026). Heute
    werden dort drei graue Platzhalter gezeigt (`[null, null, null]` in `SammlungKachel`, `app/material/page.tsx`).

### Garnprofil (`app/material/garn/[id]/page.tsx`)

Gesehen an «Baby Merino, DROPS, 014 Lilac» (16.12.2026).

- [ ] **«Foto hinzufügen» im Bildausschnitt** (Design, 16.12.2026)
  - Heute: weisse, eckige Karte mit grossem Farbkreis in der Mitte, der Text-Knopf «Foto hinzufügen» steht
    **unterhalb** der Karte.
  - Soll: Karte und Farbkreis bleiben wie heute. Nur der Knopf «Foto hinzufügen» wandert **in die Karte, unten
    rechts** (geklärt 16.12.2026).
- [ ] **«Farbe wechseln» nur bei mehreren Farben** (Wunsch, 16.12.2026)
  - Hat das Garn nur eine Farbe, wird der Abschnitt «Farbe wechseln» (Chip mit Farbe + «+ Farbe») nicht gezeigt.
  - Der Knopf **«+ Farbe»** kommt dann in die Karte «Insgesamt» (Knäuel-Zähler), **oben rechts** (geklärt
    16.12.2026).
  - Bei mehreren Farben bleibt «+ Farbe» wie heute im Abschnitt «Farbe wechseln» (geklärt 16.12.2026).
- [ ] **Farbkreis in den Angaben** (Design, 16.12.2026)
  - Zeile «Farbe» in der Angabenliste: Falls eine Farbe hinterlegt ist, kleiner Farbkreis **nach** dem Farbnamen
    («014 Lilac ●»).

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

### Pattern aus PDF erfassen: Test mit «Scallops – Rechteckiges Tischset» (16.12.2026, Lina)

- [x] **Ganze Anleitung in einem Schritt** (Fehler): Nach «Los geht’s» landete alles in einem Abschnitt, obwohl die
  Anleitung zwei Teile hat («Reihe 1 … Reihen 2-24», dann «Umrandung Runde 1-3»), aber ohne eigene Überschriften.
  ✅ Erledigt (16.12.2026, `feature/pattern-farben`): Wechselt das Wort vor «Runde/Reihe» («Umrandung Runde 1:»),
  beginnt ein neuer Abschnitt mit diesem Namen. Der Übergangssatz («Jetzt wird die Umrandung … gehäkelt») gehört zum
  neuen Abschnitt, Fortsetzungszeilen wie «[40]» bleiben beim alten. Ergebnis: «Anleitung» (24 Reihen), «Umrandung» (3).
- [x] **«PATTERN INFORMATION» als Anleitungsschritt** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): wird
  Kurzbeschreibung.
- [x] **Gruss am Schluss im letzten Schritt** («Ta-da! Das war’s.», «Viel Spass!» und Name): ✅ Erledigt (16.12.2026,
  `feature/pattern-farben`): fällt weg.
- Gut: Garne mit Farben (Oatmilk, Hunter Green), Dicke, Nadel, Material, Bild und Abkürzungen und Hinweise stimmten.

### Pattern aus PDF erfassen: Test mit «Scallops – Rundes Tischset» und «Mini Lamb» (16.12.2026)

Beide Hobbii-PDFs über die App erfasst (lokal, nach `feature/pattern-auslesen-2`) und **so gespeichert, wie die App sie
ausliest**, ohne Korrektur von Hand. So sieht man, was das automatische Erfassen kann.

**Was gut lief**
- **Bild:** Bei beiden kam automatisch das richtige Titelfoto (quadratisches Foto auf Seite 1). Das Banner oben und die
  Logos wurden übersprungen. In der Detailansicht ganz sichtbar mit unscharfem Hintergrund.
- Name, Technik, Nadel (6 mm bzw. 3 mm), Abkürzungen, Design und «Info und Tipps» in den Hinweisen; Shop-Teile
  (Hashtags, Bestellen, Fragen) fallen weg.
- Scallops: Garn A «Friends Cotton 8/8, Oatmilk (03)» mit 3 Knäueln, 150 g, 225 m und geschätzter Dicke Aran.
- Mini Lamb: Abschnitte Kopf und Körper (21 Runden), Hut (10), Ohren, Schwanz, Zusammenfügen, Tulpe (14).

**Was schlecht lief**
- [x] **Farben: gleiches Garn in mehreren Farben** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): Ein Eintrag pro Farbe, Farbe im eigenen Feld, Lauflänge gilt für alle Farben. Die App kennt keine Farbe pro Garn.
  - Scallops: «3 Knäuel Oatmilk (03)» und «1 Knäuel Cognac (17)» sind dasselbe Garn. Garn B heisst nur «Cognac» und hat
    weder Lauflänge noch Dicke, obwohl beides von Garn A bekannt ist.
  - Mini Lamb: «1 Knäuel Friends Cotton 8/8 in den Farben» und darunter die Farben je auf einer Zeile. Die Farben
    landen im weiteren Material («Oatmilk 03», «Candyfloss 45») oder vermischt im nächsten Garnnamen («Chocolate 12,
    Friends Cotton 8/6 in den Farben»).
- [x] **«GARNQUALITÄT» nicht erkannt** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`). Mini Lamb nennt Lauflänge und Faser unter «GARNQUALITÄT» statt «GARN».
  Der Block wurde ein Abschnitt der Anleitung; darum fehlen bei allen drei Garnen Lauflänge und Dicke.
- [x] **Zweite Nadel fehlt** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): Weitere Nadeln mit anderer Grösse stehen im weiteren Material («Häkelnadel 2.5 mm (nur für die Tulpe)»). «Häkelnadel 2,5 mm (nur für die Tulpe)» ging verloren, nur 3 mm blieb.
- [x] **Umbruch im Material** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): Zeilen werden verbunden, Sätze wie dieser kommen als «Hinweis:» in die Hinweise. «Das Garn wird mit doppeltem Faden / verarbeitet» wurde zu zwei Materialien. Ist
  ein Hinweis (doppelfädig), gehört in die Hinweise.
- [x] **Tipps als Abschnitte** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): Nach «INFO UND TIPPS» sind Blöcke ohne Runden Hinweise; die Anleitung beginnt bei «Los geht’s» bzw. «Runde 1». Bei Scallops wurden «Unsichtbar abmaschen» und «Magischer Ring» Abschnitte der
  Anleitung. Die eigentliche Anleitung (Runde 1–14, beginnt mit «Los geht’s!» ohne Überschrift) hängt im Abschnitt
  «Wellenrand». Technik-Erklärungen unter «INFO UND TIPPS» gehören in die Hinweise.
- [x] **Überschriften-Varianten** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): Fotoanleitung → Hinweise, Abmessungen/Maße → Grösse-Angaben, Informationen → Kurzbeschreibung. «INFORMATIONEN ZUR ANLEITUNG» (Mehrzahl), «ABMESSUNGEN» und «FOTOANLEITUNG»
  wurden Abschnitte statt Kurzbeschreibung bzw. Hinweise. «MAßE» (mit ß) klebt als Text in der Grössen-Zeile.
- [x] **Kurzbeschreibung leer** (Wunsch): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): erste Sätze (bis ca. 350 Zeichen), der ganze Text in den Hinweisen. Bei beiden steht eine Beschreibung im PDF, sie ist aber länger als 600
  Zeichen und landete in den Hinweisen (Scallops) bzw. als Abschnitt (Mini Lamb). Besser: die ersten zwei, drei Sätze
  als Kurzbeschreibung.
- [x] **«(2 STÜCK)» nicht als Wiederholung** (Fehler): ✅ Erledigt (16.12.2026, `feature/pattern-farben`). «LAMMOHREN (2 STÜCK)» sollte 2 Wiederholungen ergeben (wie «x 2»).
- [x] **Objekt leer** (Wunsch): ✅ Erledigt (16.12.2026, `feature/pattern-farben`): Lamm, Schaf, Hase, Osterfreunde … → Amigurumi; Tischset, Untersetzer, Topflappen → Anderes. Tischset und Lamm/Osterfreunde haben kein Stichwort. Vorschlag: Lamm, Osterhase,
  Kuscheltier, «Mini-…freunde» → Amigurumi; Tischset, Untersetzer, Topflappen → Anderes (oder neues Objekt «Wohnen»).

**Fragen von Lina (16.12.2026)**
- **Klappt das automatische Bild?** Ja, bei allen vier getesteten Hobbii-PDFs. Grenzen: Ein PDF ohne Foto auf den ersten
  zwei Seiten (oder ein eingescanntes) bekommt kein Bild; bei anderen Shops könnte statt dem Foto eine Zeichnung kommen.
  Im Editor lässt es sich ersetzen.
- **Was ist, wenn Farben bei Wolle relevant sind?** Entschieden 16.12.2026 (Lina), umgesetzt (16.12.2026, `feature/pattern-farben`): Farbfeld
  **optional**; ohne Farbe zeigt die Detailansicht nichts dazu (oft ist die Farbe Geschmackssache). Ursprünglicher Vorschlag: pro Garn ein
  optionales Feld **Farbe** (Name und Nummer, z. B. «Oatmilk 03»), ein Eintrag pro Farbe mit eigener Menge. Beim
  Vergleich mit dem eigenen Material zählt wie heute die Dicke; hast du genau dieses Garn in dieser Farbe, zeigt die App
  das zusätzlich an («Gleiches Garn, gleiche Farbe»).
- **Geht das automatische Dicke-Erkennen?** Ja, wenn das PDF die Lauflänge nennt (Scallops: 50 g = 75 m → Aran). Bei
  Mini Lamb hat es nur wegen «GARNQUALITÄT» nicht geklappt; danach gäbe es 8/8 → Aran, 8/6 (105 m) → DK, Bouclé → Aran.
  Aus der Nadel schätzen ist unsicher: Für Amigurumi nimmt man kleinere Nadeln als üblich (3 mm für Aran-Baumwolle).
  Darum Nadel höchstens als letzte Schätzung.

## Usability-Test mit Personas (16.12.2026, Claude)

Aus [usability-test-2026-12-16.md](usability-test-2026-12-16.md) übernommen (Details, Belege und Lösungsvorschläge dort
unter der jeweiligen ID). Sortiert nach Schweregrad (4 = Blocker … 1 = klein). P5 (Screenreader) wurde nicht getestet.

### Blocker und Datenverlust

- [x] **Bearbeiten-Seite gesperrt nach «Mehr»-Menü** (Fehler, 4, P4-01): Nach «Mehr → Projekt und Anleitung
  bearbeiten» bleibt das Sheet als unsichtbarer modaler `<dialog>` auf der versteckten Detailseite offen, die neue Seite
  reagiert auf nichts, bis man neu lädt. Sheet beim Navigieren schliessen, `close()` beim Ausblenden
  (`app/projekte/teile.tsx`, `app/ui/interaktiv.tsx`). Vermutlich bei allen Sheets mit Links prüfen. *Erledigt 17.12.2026: Sheet schliesst sich beim Verlassen der Seite, Menü-Links schliessen das Menü; «Projekt bearbeiten» hat jetzt offene Felder (Wunsch Lina).*
- [x] **«Zurück» im Pattern-Erfassen verwirft alles ohne Rückfrage** (Fehler, 4, P3-01): auch das ausgelesene PDF. *Erledigt 17.12.2026: Rückfrage «Änderungen verwerfen?» im Editor, Browser warnt beim Neuladen.*
- [x] **Neuladen im «Projekt starten» setzt auf Schritt 1 zurück, Eingaben weg** (Wunsch, 2, P4-02). *Erledigt 17.12.2026 (`feature/ux-2-etappe`): Eingaben bleiben als Entwurf im Browser (auch «Pattern erfassen»), mit «Neu beginnen».*

### Scanner und Material

- [x] **«+» beim Erfassen zählt halbe Knäuel** (Fehler, 3, P2-01): 3 × «+» = 2.5. Beim Erfassen Schritt 1. *Erledigt 17.12.2026: ganze Knäuel, halbe per Eintippen.*
- [x] **Ohne Strichcode: Hersteller ist Pflicht, Meldung nennt falsches Feld** (Fehler, 2, P1-01/02): «Hersteller und
  Name fehlen … Banderole», obwohl nur der Hersteller fehlt. Ohne Strichcode nur den Namen verlangen. *Erledigt 17.12.2026: ohne Strichcode nur Name Pflicht, Meldung pro Feld.*
- [x] **Farbtöne heissen «Farbton #f3a9c0»; gewählter Farbton zählt nicht als Farbe** (Fehler, 2, P1-04). *Erledigt 17.12.2026: 32 Farbtöne mit Namen nur für den Screenreader, in der Oberfläche ohne Namen (Entscheid Lina: die genaue Farbe zeigt das Foto).*
- [x] **Doppelt gescannt ohne Hinweis und ohne neue Summe** (Wunsch, 2, P2-02). *Erledigt 17.12.2026: Hinweis «Schon in deinem Material …» und neue Summe.*
- [x] **Suche «blau» findet «Light Blue» nicht** (Wunsch, 2, P2-04): Farbnamen aus der Wolldatenbank sind englisch. *Erledigt 17.12.2026: Suche auch über die Farbfamilie des Farbtons, Zahlen gelten für die Treffer.*
- [x] **Kein Notizfeld beim eigenen Garn** (Wunsch, 2, P2-03). *Erledigt 17.12.2026 (`feature/ux-4-auslesen-notiz`): Zeile «Notiz» beim Erfassen und Bearbeiten, «Deine Notiz» im Garnprofil. Braucht Migration `0005_garn_notiz_beispiele.sql`.*
- [ ] **Grössen-Chips im Zubehör springen beim Antippen** (Design, 2, P2-07).
- [ ] Kleinkram (1): «Weiter» wird am gleichen Ort zu «Speichern» (P2-08); Anzahl «2» bei Stricknadeln ohne «Paar»,
  fixe Rundstricknadel ohne «fix» (P2-09); Gesamtmenge hinkt dem Stepper nach (P2-10); «In 1 Sammlung» ohne Namen
  (P2-11); «andere Dicke» bei Garn ohne Dicke (P1-06).

### Patterns

- [x] **Zweite Farbe ohne Angaben ausgelesen** (Fehler, 3, P3-02): «2 Knäuel Senfgelb; 1 Knäuel Petrol» desselben
  Garns → Garn B ohne Name, Dicke, g, m. Widerspricht patterns.md («Lauflänge gilt für jede Farbe»). *Erledigt 17.12.2026 (`feature/ux-1-quick-wins`).*
- [ ] **Nadelspiel und Seillänge gehen verloren; zweite Nadel landet unter «Weiteres Material»** (Fehler, 2, P3-03, P4-09). *Erledigt 17.12.2026 (`feature/ux-4-auslesen-notiz`): weitere Nadeln sind eigene Nadeln am Pattern (`needles.weitere`) mit Seillänge und «Wofür», im Editor «Weitere Nadel hinzufügen», im Detail je mit «Hast du», «Alles da» prüft alle.*
- [x] **«Diese 12 Runden insgesamt 3 x stricken» nicht als Wiederholung; Summe «38 Reihen» statt 62 Runden** (Fehler, 2, P3-04). *Erledigt 17.12.2026: 3 Wiederholungen, «Runden» bei Rundstricken.*
- [x] **«Text einfügen» als Quelle fehlt** (Wunsch, 2, P3-05): z. B. kopierte YouTube-Beschreibung, mit dem PDF-Auslesen. *Erledigt 17.12.2026 (`feature/ux-2-etappe`).*
- [x] **«Alles da»: kein Kopf-Status, wenn Garn reicht, Nadel aber fehlt; «Fehlen ~115 g» bei 100 g Bedarf** (Fehler, 2, P3-11). *Erledigt 17.12.2026: «Teilweise da», Fehlmenge bei gleichem Garn in Gramm.*
- [x] **«Rückgängig» nach Abschnitt-Löschen ausser Sicht** (Design, 2, P3-08): als Toast unten zeigen. *Erledigt 17.12.2026 (`feature/ux-1-quick-wins`).*
- [x] **Fokussiertes Feld unter der Speichern-Leiste** (Fehler, 2, P3-07, WCAG 2.4.11). *Erledigt 17.12.2026 (`feature/ux-1-quick-wins`).*
- [x] **Fachbegriffe ohne Erklärung** (Wunsch, 2, P1-05): DK, Lauflänge, Färbepartie; sc/inc/dec in deutschen Beispielen. *Erledigt 17.12.2026: «?» bei Garndicke, Lauflänge, Färbepartie (`app/ui/begriff.tsx`), Dicke mit deutschem Wort; deutsche Abkürzungen in den Beispiel-Patterns seit `feature/ux-4-auslesen-notiz` (Migration 0005).*
- [ ] Kleinkram (1): ungültiger YouTube-Link meldet «keine Beschreibung» (P3-06); Original-PDF «0 MB» (P3-10); leeres
  Pattern ohne Hinweis «bearbeiten» (P3-12); «Zurück» im Detail immer zu Entdecken (P1-08); keine Rückmeldung beim Herz
  (P1-09, *erledigt 17.12.2026: Hinweis «Gemerkt …»*); zwei Patterns heissen «Scallops» (P1-11).

### Projekte und Arbeitsmodus

- [x] **Querformat und lange Abschnitte: Zähler und Abhaken ausserhalb des Bildschirms** (Design, 3, P4-03): feste
  Bedienleiste unten, quer zweispaltig. *Erledigt 17.12.2026: feste Leiste unten, im Querformat zweispaltig über die ganze Breite.*
- [x] **Rundenzähler-Knöpfe im Arbeitsmodus nur 40 × 40 px** (Design, 2, P4-04). *Entscheid Lina 17.12.2026: 40 px reicht, bleibt so.*
- [x] **Nach der letzten Runde: «erledigt», Zähler 0 / 12, kein Wechsel zum nächsten Abschnitt** (Wunsch, 2, P4-05);
  Knopf «Wiederholung 2 fertig» missverständlich. *Erledigt 17.12.2026: automatisch weiter mit Hinweis, am Ende «Geschafft!» mit «Projekt abschliessen».*
- [x] **«Projekt bearbeiten» zeigt die Pattern-Garne statt des gewählten eigenen Garns** (Fehler, 2, P4-08). *Erledigt 17.12.2026: «Dein Garn: …» beim Pattern-Garn.*
- [ ] Kleinkram (1): 33 % neben «1 von 4 Abschnitten» (P4-07, *erledigt 17.12.2026: Text nennt die aktuelle Wiederholung*); neues leeres Projekt übernimmt «Weiter mit» (P4-10);
  Projektnamen in der Übersicht abgeschnitten.

### Allgemein und Barrierefreiheit

- [x] **Formularfehler nicht mit dem Feld verbunden** (Fehler, 3, P1-03): kein `aria-invalid`/`aria-describedby`/
  `role="alert"`, Fokus bleibt, Pflichtfelder nicht markiert. Im gemeinsamen `Feld`-Baustein lösen. *Erledigt 17.12.2026: `Feld` verbindet Fehler/Hinweis (`aria-describedby`, `aria-invalid`), Pflicht mit «*», Fokus ins Feld (Garn-Formular).*
- [x] **200 % Zoom bricht das Layout** (Fehler, 3, P2-05): Querscrollen, Überlappungen, Tab-Bar abgeschnitten.
  *Bewusst nicht umgesetzt (Entscheid Lina 17.12.2026): Im Test per `zoom: 2` nachgestellt (≈ 188 px breit); auf dem Handy
  kommt das praktisch nicht vor, WCAG 1.4.10 verlangt 320 px. Umgesetzt nur: Leisten unten scrollen bei wenig Höhe mit
  (Querformat), kleinste Schrift 13 px. Offen: Test mit grosser Systemschrift auf einem echten Handy.*
- [ ] **Wartezeiten ohne Anzeige** (Wunsch, 2, P1-07): «+» → Scanner ~2 s, Projekt erstellen bis 7 s.
- [x] **Kleine Schrift 12–13 px** (Design, 2, P2-06). *Erledigt 17.12.2026: kleinste Schrift 13 px (Abweichung vom Hi-Fi).*
- [x] **Knopf-Namen ohne Bezug** (Fehler, 2, P1-10, P3-09): alle Herzen «Merken», «Abschnitt 4 löschen». *Erledigt 17.12.2026: «Granny-Mütze merken», ««Bündchen» löschen».*
- [x] **Arbeitsmodus: ganzer Abschnitt als `aria-live`, Zähler doppelt live** (Fehler, 2, P4-06). *Erledigt 17.12.2026: nur noch eine kurze Ansage (Abschnitt, Runde, Anleitung), die Zahl sagt der Zähler.*
- [ ] **Screenreader- und Tastatur-Test (P5) nachholen**: Kontrast, Fokus, Fokusfalle in Sheets, Überschriften, reduzierte Bewegung.
- [x] **Abhaken aufheben lässt 100 % stehen** (Fehler, 2, gefunden 17.12.2026): Haken bei einem Abschnitt ohne
  Wiederholungen weg, «3 von 4 Abschnitten», aber Fortschritt 100 %. `abhaken(…, false)` behielt `repeatsDone`
  (`lib/rechnen.ts`). *Erledigt 17.12.2026.*
- [x] **Pattern löschen lässt das Original-PDF im Speicher** (Fehler, 1, gefunden 17.12.2026): `patternLoeschen` räumt
  `source_file` und Fotos im Bucket `yarnit` nicht weg. *Erledigt 17.12.2026: löscht eigene Dateien, die kein Projekt mehr braucht.*
- [x] **Abschnitt «Runde 4–6» zählte 6 Runden statt 3** (Fehler, 2, gefunden 17.12.2026): Bei weiterlaufenden
  Rundennummern kamen im Arbeitsmodus leere Runden. `rundenAus` zählt jetzt von der ersten bis zur letzten Nummer.
  *Erledigt 17.12.2026.*
- [x] **«Nadelspiel 3.5 mm» wurde zur Rundstricknadel, sobald im Text «Runde» stand** (Fehler, 2, gefunden 17.12.2026).
  *Erledigt 17.12.2026: Art aus der Zeile der Nadel.*
- [x] **Kompakter Text: Garn auf der Zeile «Material: 2 Knäuel Cool Wool, Farbe Rot, 50 g = 160 m» wird nicht erkannt**
  (Wunsch, 2, gefunden 17.12.2026 beim Test von «Text einfügen»). Mit Überschrift «MATERIAL» und eigener Zeile geht es.
  *Erledigt 17.12.2026 (`feature/ux-4-auslesen-notiz`): die Zeile wird an «;», «+» und vor neuen Einträgen (Anzahl,
  Nadel, Zubehör) zerlegt, Lauflänge und Farbe gehören zum Garn (`kompaktZerlegen` in `lib/pattern-text.ts`).*
