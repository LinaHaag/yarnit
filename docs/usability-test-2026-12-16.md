# Usability- und Accessibility-Test, 16.12.2026

Getestet von Claude im eingebauten Browser auf https://yarnit-eight.vercel.app (Handy-Grösse 375 × 812), mit Linas
Konto, 4 von 5 fiktiven Personas (P4 teilweise, P5 auf Wunsch weggelassen). Prompt: [usability-test-prompt.md](usability-test-prompt.md). Kein Code geändert.

Ausgangslage im Konto: 0 Knäuel, 7 Nadeln, kein Projekt.

**Bildlich in Figma** (17.12.2026): Seite «UX Testing» in der Yarnit-Datei. Befunde B1–B12 als Vorher/Nachher auf Kopien der
Hi-Fi-Screens, B13–B18 als Karten ohne Bild, jeweils mit Freigabe-Feld. Umgesetzt wird erst, was dort freigegeben ist.

## 1 · Kurzfazit

Die Personas kommen mit den Grundaufgaben (Garn erfassen, Pattern merken, Projekt starten, im Projekt zählen) durch,
aber oft mit Mühe. Das Erfassen per PDF klappt erstaunlich gut, beim Material und im Arbeitsmodus fühlt sich die App
schnell und klar an. Probleme entstehen an Übergängen: zwischen Seiten, beim Zurückgehen und beim Neuladen.
Die 3 wichtigsten Probleme:
1. **Bearbeiten-Seite nach dem «Mehr»-Menü gesperrt** (P4-01, Blocker): Ein unsichtbar offener modaler Dialog macht die
   nächste Seite unbedienbar, bis man neu lädt.
2. **Datenverlust ohne Rückfrage** beim «Zurück» im Pattern-Erfassen und beim Neuladen im Projekt-Assistenten
   (P3-01, P4-02).
3. **Formulare und Zähler für Screenreader und grosse Schrift nicht fertig**: Fehler nicht mit dem Feld verbunden,
   200 % Zoom bricht das Layout, Zähler-Knöpfe klein und im Querformat ausser Sicht (P1-03, P2-05, P4-03/04).
Dazu kommen Auslese-Lücken bei mehrfarbigen Patterns (P3-02/03/04) und viele Fachbegriffe ohne Erklärung für Anfängerinnen.

## 2 · Aufgaben-Erfolg

| Aufgabe | P1 Mia | P2 Ursula | P3 Leonie | P4 Sandra | P5 Jana |
|---|---|---|---|---|---|
| Garn erfassen | ⚠️ (Hersteller Pflicht, Fehlermeldung falsch) | ⚠️ (+ zählt halbe Knäuel) | – | – | nicht getestet |
| Material wiederfinden | – | ⚠️ («blau» findet nichts) | – | – | nicht getestet |
| Pattern erfassen | – | – | ⚠️ (PDF gut, Garn B/Nadelspiel fehlen, kein Text einfügen) | – | nicht getestet |
| Pattern finden & merken | ✅ | – | ✅ (Ordner, Filter) | – | nicht getestet |
| Projekt starten | ✅ | – | – | ⚠️ (Neuladen verwirft alles) | nicht getestet |
| Im Projekt arbeiten | ✅ | – | – | ⚠️ (Querformat, kleine Knöpfe) | nicht getestet |
| Projekt abschliessen | – | – | – | nicht getestet (abgebrochen) | nicht getestet |
| Profil/Masse | – | – | – | – | nicht getestet |

«–» = nicht Aufgabe dieser Persona. Projekt bearbeiten (P4): ❌ ohne Neuladen (P4-01).

## 3 · Übersicht aller Probleme

| Nr | Problem | Bereich | Art | Schweregrad | Personas | Lösung | Aufwand | Bekannt? |
|---|---|---|---|---|---|---|---|---|
| 1 | Bearbeiten-Seite gesperrt nach «Mehr»-Menü (modaler Dialog bleibt offen) | Projekte | Fehler | 4 | P4 | Sheet beim Navigieren schliessen, `close()` beim Ausblenden (`app/ui/interaktiv.tsx`) | S | nein |
| 2 | «Zurück» im Pattern-Erfassen verwirft alles ohne Rückfrage | Patterns | UX/Datenverlust | 4 | P3 | Zustand behalten oder Rückfrage | M | nein |
| 3 | Fehler nicht mit Feld verbunden, Fokus bleibt, kein `required` | Scanner, allg. Formulare | A11y | 3 | P1 (P5) | `aria-invalid`, `aria-describedby`, `role=alert`, Fokus aufs Feld | S | nein |
| 4 | 200 % Zoom bricht Layout, Tab-Bar abgeschnitten | Allgemein | A11y | 3 | P2 | Umbrüche, Tab-Bar kompakt | M | nein |
| 5 | Querformat/lange Abschnitte: Zähler und Abhaken ausser Sicht | Arbeitsmodus | UX/A11y | 3 | P4 | Sticky-Leiste, Querformat zweispaltig | M | nein |
| 6 | Garn B (2. Farbe) ohne Angaben ausgelesen | Patterns | Fehler | 3 | P3 | Angaben vom ersten Garn übernehmen | S | nein |
| 7 | «+» im Scanner zählt halbe Knäuel | Scanner | Logik | 3 | P2 | Schritt 1 beim Erfassen | S | nein |
| 8 | Neuladen im Projekt-Assistenten verwirft alles | Projekte | UX | 2 | P4 | `sessionStorage` | S | nein |
| 9 | Nadelspiel und Seillänge gehen beim Auslesen verloren; 3.5-mm-Nadel unter «Weiteres Material» | Patterns/Projekte | Fehler | 2 | P3, P4 | mehrere Nadeln auslesen | M | nein |
| 10 | «3 x stricken» nicht als Wiederholung erkannt, Summe/«Reihen» falsch | Patterns | Logik | 2 | P3 | Muster erkennen, Runden/Reihen | S | nein |
| 11 | Kein «Text einfügen» als Quelle | Patterns | UX | 2 | P3 | PDF-Parser auch für Text | S | nein |
| 12 | Hersteller Pflicht ohne Strichcode; Meldung nennt falsches Feld | Scanner | UX/Text | 2 | P1 | nur Name Pflicht, Meldung je Feld | S | nein |
| 13 | Fachbegriffe ohne Erklärung (DK, Lauflänge, sc) | Allgemein | Text | 2 | P1 | Glossar-Tooltips | M | nein |
| 14 | Farbtöne heissen «#f3a9c0», gewählter Farbton zählt nicht als Farbe | Scanner | A11y/Logik | 2 | P1 | deutsche Namen | S | nein |
| 15 | Herz-Knöpfe alle «Merken», Löschen «Abschnitt 4 löschen» | Patterns | A11y | 2 | P1, P3 | Namen ins `aria-label` | S | nein |
| 16 | «Alles da»: kein Kopf-Status bei «Garn ja, Nadel nein», «Fehlen ~115 g» bei 100 g Bedarf | Patterns | Logik | 2 | P3 | Status «teilweise», Einheit wie Pattern | S | nein |
| 17 | Wartezeiten ohne Anzeige (Sheet → Scanner ~2 s, Projekt erstellen bis 7 s) | Navigation | Performance | 2 | P1, P4 | `loading.tsx`, Skeletons | M | nein |
| 18 | Doppelt gescannt ohne Hinweis/neue Summe | Scanner | UX | 2 | P2 | Bestand zeigen | S | nein |
| 19 | Suche «blau» findet englische Farbnamen nicht | Material | Logik | 2 | P2 | Farbfamilie/Übersetzung | M | nein |
| 20 | Kein Notizfeld beim Garn | Material | UX | 2 | P2 | Feld + Migration | M | nein |
| 21 | Kleine Schrift 12–13 px | Allgemein | Design | 2 | P2 | min. 14 px | M | nein |
| 22 | Grössen-Chips springen beim Antippen | Material | UX | 2 | P2 | Platz reservieren | S | nein |
| 23 | Zähler-Knöpfe im Arbeitsmodus 40 px | Arbeitsmodus | A11y | 2 | P4 | ≥ 56 px | S | nein |
| 24 | Letzte Runde: «erledigt», Zähler 0, kein Wechsel; «Wiederholung 2 fertig» missverständlich | Arbeitsmodus | Logik | 2 | P4 | Toast «Weiter zu …» | S | nein |
| 25 | Ganzer Abschnitt `aria-live`, Zähler doppelt live | Arbeitsmodus | A11y | 2 | P4 | Live nur für Status | S | nein |
| 26 | Projekt bearbeiten zeigt Pattern-Garne statt gewählter | Projekte | Logik | 2 | P4 | gewähltes Garn zeigen | S | nein |
| 27 | Fokus-Feld unter Speichern-Leiste | Patterns | A11y 2.4.11 | 2 | P3 | `scroll-padding-bottom` | S | nein |
| 28 | «Rückgängig» nach Abschnitt-Löschen ausser Sicht | Patterns | UX | 2 | P3 | Toast unten | S | nein |
| 29 | Kleinkram: «andere Dicke» bei unbekannter Dicke, Zurück immer zu Entdecken, kein Feedback beim Herz, 2× «Scallops», «Weiter»→«Speichern» am gleichen Ort, Paar/Anzahl bei Nadeln, Menge hinkt nach, Sammlungsname fehlt, YouTube-Fehlermeldung, «0 MB», leeres Pattern ohne Hinweis, 33 % vs. 1 von 4, «Weiter mit» nach Anlegen | div. | div. | 1 | P1–P4 | siehe Einzel-Findings | S | nein |

## 4 · Accessibility-Zusammenfassung

Nur nebenbei geprüft (P5 nicht durchgeführt), daher unvollständig.

| Kriterium | Ergebnis | Beleg |
|---|---|---|
| 1.1.1 Nicht-Text-Inhalt | nicht erfüllt (teilweise) | Farbtöne «Farbton #f3a9c0» (P1-04) |
| 1.3.4 Ausrichtung | teilweise | Querformat geht, aber Bedienung ausser Sicht (P4-03) |
| 1.4.3 Kontrast | nicht geprüft | – |
| 1.4.4 Text vergrössern / 1.4.10 Reflow | nicht erfüllt | 200 %: Querscrollen, Überlappungen (P2-05) |
| 2.4.6 Überschriften und Beschriftungen | nicht erfüllt (teilweise) | «Merken» ohne Pattern, «Abschnitt 4 löschen» (P1-10, P3-09) |
| 2.4.7 Fokus sichtbar | nicht geprüft | – |
| 2.4.11 Fokus nicht verdeckt | nicht erfüllt | Feld unter Speichern-Leiste (P3-07) |
| 2.5.8 Zielgrösse (min. 24 px) | erfüllt; 44 px-Ziel teilweise verfehlt | Zähler 40 px, Umschalter 40 px (P4-04, P2) |
| 3.3.1 / 3.3.2 Fehler, Beschriftungen | nicht erfüllt | P1-03 |
| 4.1.2 Name, Rolle, Wert | teilweise erfüllt | Chips `aria-pressed`, Kategorien `radio`, Editor-Felder `aria-expanded` – gut; Farbton-Namen fehlen |
| 4.1.3 Statusmeldungen | teilweise | Rundenzähler Home live (gut); Formularfehler nicht live; Arbeitsmodus zu viel live (P4-06) |
| 3.1.1 Sprache, Überschriften-Struktur, Tastatur, Fokusfalle in Sheets, reduzierte Bewegung | nicht geprüft | P5 ausgelassen |

## 5 · Logik und Konsistenz

- **Mengen/Einheiten:** Scanner zählt in halben Knäueln (P2-01), Pattern-Detail sagt «Fehlen ~115 g» bei 100 g Bedarf
  (rechnet vermutlich über Meter, P3-11), Fortschritt 33 % neben «1 von 4 Abschnitten» (P4-07). «Reihen» für Runden (P3-04).
- **Garn über die Kette Material → Pattern → Projekt:** Pattern-Garn B ohne Angaben (P3-02) → im Projekt-Assistenten
  «DK, 100 g» aus der Hand-Korrektur; im Projekt ist Cool Wool gewählt, «Projekt bearbeiten» zeigt aber Merino Soft DK
  (P4-08). Abzug beim Abschliessen nicht getestet.
- **Nadeln:** Pattern kennt nur eine Nadelart; Nadelspiel fällt weg, zweite Nadel wird «Weiteres Material» und nicht mit
  dem Zubehör abgeglichen (P3-03, P4-09). Abgleich Rundstricknadel 4 mm ↔ modulare 4 mm funktioniert.
- **«Alles da»:** Kopf-Status fehlt, wenn Garn reicht, Nadel aber fehlt (P3-11).
- **Begriffe:** englische Farbnamen aus der Wolldatenbank vs. deutsche Suche (P2-04); «sc/inc/dec» in deutschen Beispielen;
  «Hersteller» Pflicht ohne Strichcode, «weiss nicht» erscheint dann überall als Marke (P1-02).
- **Zahlenformat:** überall mit Punkt («3.5 mm») wie entschieden; Lauflänge «1'100 m» mit Apostroph – konsistent schweizerisch.
- **Zurück/Neuladen:** uneinheitlich: Rundenzähler überlebt das Neuladen, Pattern-Erfassen und Projekt-Assistent nicht.

## 6 · Empfehlung Reihenfolge

Vorschlag, nichts umgesetzt.

**Quick Wins (klein, grosse Wirkung)**
1. P4-01 Dialog beim Navigieren schliessen (Blocker, S).
2. Scanner: «+» in ganzen Knäueln, Hersteller ohne Strichcode optional, Fehlermeldung je Feld (P2-01, P1-01/02).
3. Formularfehler barrierefrei im gemeinsamen `Feld`-Baustein (P1-03) – wirkt in allen Formularen.
4. `aria-label` mit Namen (Merken, Abschnitt löschen, Farbtöne) (P1-04, P1-10, P3-09).
5. Auslesen: Garn B erbt vom ersten Garn, «n x stricken» → Wiederholungen (P3-02, P3-04).
6. Arbeitsmodus: Zähler-Knöpfe grösser, Toast nach letzter Runde, Live-Region verkleinern (P4-04/05/06).
7. Rückgängig-Hinweis als Toast, `scroll-padding-bottom` (P3-07/08).

**Danach (mittel/gross)**
8. Entwürfe behalten bei Zurück/Neuladen (Pattern-Erfassen, Projekt-Assistent) (P3-01, P4-02).
9. Arbeitsmodus mit fester Bedienleiste und Querformat-Layout (P4-03).
10. Layout für 200 % / grosse Schrift (P2-05, P2-06).
11. «Text einfügen» als Quelle, mehrere Nadeln auslesen (P3-05, P3-03).
12. Glossar für Fachbegriffe, deutsche Farbsuche, Notizfeld am Garn (P1-05, P2-04, P2-03).
13. P5 nachholen: vollständiger Screenreader-/Tastatur-Test.

## 7 · Findings pro Persona

### P1 · Mia, 23, Häkel-Anfängerin

> «Okay, unten ist ein grosses Plus, das tipp ich … Garn scannen, aber ich hab gar keinen Strichcode mehr, die Banderole
> ist weg.» … «Hersteller? Keine Ahnung, war aus einem Restekorb.» … «Was ist DK? Und sc?»

Ablauf: Home → «+» → Garn scannen → «Ohne Strichcode erfassen» → nur Name → Fehler → «weiss nicht» als Hersteller,
Farbton Rosa → gespeichert. Patterns → Entdecken → Herz bei «Amigurumi-Wal» → unter «Gemerkt» wiedergefunden.
Rundenzähler hoch/runter, neu laden, zurücksetzen. Projekt aus dem Wal, eigenes Garn gewählt, zwei Abschnitte abgehakt.

**P1-01 · Fehlermeldung nennt falsches Feld**
- Bereich: Scanner (Ohne Strichcode) · Art: Fehler / Text · Schweregrad: 2
- Wo: `/scan` → «Ohne Strichcode erfassen», Feld «Hersteller»
- Was passiert: Name ausgefüllt, Hersteller leer, «Speichern» → «Hersteller und Name fehlen. Bitte von der Banderole
  abtippen.» Der Name war da. Ausserdem hat Mia keine Banderole (Garn ohne Strichcode = oft ohne Banderole).
- Erwartet: «Hersteller fehlt.» und ein Hinweis, was man eintragen kann, wenn man es nicht weiss.
- Beleg: Screenshot, roter Rahmen nur um «Hersteller», Text darunter wie zitiert.
- Lösung: Meldung je nach fehlendem Feld; bei `?ohne=1` ohne «Banderole»-Satz (`app/scan/yarn-form.tsx`).
- Bekannt? nein

**P1-02 · Hersteller ist Pflicht, auch ohne Banderole**
- Bereich: Scanner · Art: UX / Logik · Schweregrad: 2
- Wo: `/scan?ohne=1`
- Was passiert: Ohne Hersteller kein Speichern. Mia tippt «weiss nicht», das steht danach überall als Marke
  («Gewählt: weiss nicht TEST P1 – …» im Projekt).
- Erwartet: Für eigenes Garn ohne Strichcode reicht ein Name (z. B. «rosa Restgarn»); Hersteller optional.
- Lösung: Beim Erfassen ohne Strichcode nur den Namen verlangen (es geht ja nicht in die Wolldatenbank).
- Bekannt? nein

**P1-03 · Fehler nicht mit dem Feld verbunden, Fokus bleibt stehen** (auch P5)
- Bereich: Scanner · Art: Accessibility (3.3.1, 3.3.2, 4.1.3) · Schweregrad: 3
- Wo: `/scan?ohne=1`, Feld «Hersteller»
- Was passiert: Nach «Speichern» bleibt der Fokus auf dem Knopf. Das Feld hat kein `aria-invalid`, kein
  `aria-describedby`, ist nicht als Pflicht markiert (`required`/`aria-required` fehlen), die Meldung hat kein
  `role="alert"`. Ein Screenreader sagt nichts.
- Beleg: JS: `{aria-invalid: null, aria-describedby: null, required: false}`; einzige Live-Regionen auf der Seite sind
  der Knäuel-Zähler und der Rundenzähler.
- Lösung: In `Feld` (`app/ui/`) bei Fehler `aria-invalid="true"` und `aria-describedby` auf die Meldung, Meldung mit
  `role="alert"`, Fokus aufs erste fehlerhafte Feld; Pflichtfelder mit `required` und «(Pflicht)» im Label.
- Bekannt? nein

**P1-04 · Farbton heisst für Screenreader «#f3a9c0»; gewählter Farbton zählt nicht als Farbe**
- Bereich: Scanner · Art: Accessibility (1.1.1, 4.1.2) und Logik · Schweregrad: 2
- Wo: `/scan?ohne=1` → Farbe → Farbton (radiogroup)
- Was passiert: Die 27 Farbkreise heissen «Farbton #f7f5f0», «Farbton #d0343c» … Mia wählt Rosa; danach steht in der
  Ergebnis-Karte «Farbe: Keine Angabe», obwohl oben der rosa Kreis ist.
- Erwartet: Namen wie «Rosa», «Dunkelrot»; ein gewählter Farbton gilt als Farbe (oder schlägt den Farbnamen vor).
- Lösung: Liste der Farbtöne mit deutschem Namen (`aria-label`), Farbname aus dem Farbton vorbelegen.
- Bekannt? nein

**P1-05 · Fachbegriffe ohne Erklärung**
- Bereich: Patterns / Scanner · Art: Text/Begriffe · Schweregrad: 2
- Wo: Pattern-Detail «Amigurumi-Wal» (Dicke «DK», «sc/inc/dec», «Laut Pattern, «Reicht» ist geschätzt»),
  Garn-Formular («Lauflänge», «Färbepartie», «Garndicke – Ergibt sich aus der Nadelstärke»)
- Was passiert: Mia versteht «DK», «Lauflänge», «Färbepartie» nicht und findet keine Erklärung. Die Beispiel-Anleitung
  benutzt englische Abkürzungen (sc, inc, dec) in einem deutschen Text.
- Erwartet: Kurzer Hilfetext oder (i)-Knopf: «Lauflänge = wie viele Meter ein Knäuel hat», «DK = mittel, Nadel 3.5–4.5 mm».
- Lösung: Kleine Glossar-Tooltips bei Garndicke, Lauflänge, Färbepartie; Dicke immer mit deutschem Wort
  («DK · mittel»); Beispiel-Patterns mit deutschen Abkürzungen (fM, Zun, Abn).
- Bekannt? nein

**P1-06 · «andere Dicke» bei Garn ohne Dicke**
- Bereich: Projekte (eröffnen) · Art: Logik / Text · Schweregrad: 1
- Wo: `/projekte/neu?pattern=…` → Schritt 2 → «Alle Garne anzeigen»
- Was passiert: Mias Garn hat gar keine Dicke, die Liste sagt «andere Dicke».
- Erwartet: «Dicke unbekannt».
- Lösung: Eigene Beschriftung, wenn `weightClass` fehlt (ähnlich wie «Garndicke fehlt» im Pattern-Detail).
- Bekannt? nein (verwandt: «Garndicke fehlt» in test-befunde.md, dort fürs Pattern gelöst)

**P1-07 · Wartezeit ohne Rückmeldung nach dem «+»-Menü; Projekt erstellen dauert ~7 s**
- Bereich: Navigation / Projekte · Art: Performance / UX · Schweregrad: 2
- Wo: «+» → «Garn scannen»: Sheet schliesst, Home bleibt ~2 s stehen, dann erst `/scan`. «Projekt jetzt erstellen»:
  «Lädt …» ca. 7 s. Tab «Entdecken»: ~2 s ohne Anzeige.
- Erwartet: Sofort sichtbarer Seitenwechsel oder Ladeanzeige; Mia tippt sonst nochmals.
- Lösung: `loading.tsx` bzw. Skeletons für `/scan`, `/patterns`; Sheet erst nach dem Wechsel schliessen. Ursache der
  7 s beim Erstellen prüfen (Vermutung: mehrere Server-Aufrufe nacheinander, kalte Vercel-Funktion).
- Bekannt? nein

**P1-08 · «Zurück» im Pattern-Detail führt immer zu «Entdecken»**
- Bereich: Patterns · Art: Logik / Navigation · Schweregrad: 1
- Wo: `/patterns/…0006` (Beispiel-Pattern), über «Meine Patterns → Gemerkt» geöffnet
- Was passiert: «Zurück» hat `href="/patterns?tab=entdecken"`, Mia kam aber von «Gemerkt».
- Lösung: Zurück mit `router.back()` oder Herkunft in der Adresse mitgeben.
- Bekannt? nein

**P1-09 · Keine Rückmeldung beim Herz**
- Bereich: Patterns · Art: UX · Schweregrad: 1
- Wo: `/patterns?tab=entdecken`, Herz auf einer Karte
- Was passiert: Herz wird pink, sonst nichts. Mia weiss nicht, wo das Pattern jetzt ist.
- Lösung: Kurzer Toast «Gemerkt – du findest es unter Meine Patterns» (einmalig oder immer).
- Bekannt? nein

**P1-10 · Herz-Knöpfe ohne Pattern-Namen** (auch P5)
- Bereich: Patterns · Art: Accessibility (2.4.6, 2.4.9) · Schweregrad: 2
- Wo: Karten in Meine/Entdecken
- Was passiert: Alle 11 Knöpfe heissen «Merken», ohne zu sagen, welches Pattern. In einer Liste von Knöpfen
  (VoiceOver-Rotor) unbrauchbar.
- Lösung: `aria-label="Amigurumi-Wal merken"` (`app/patterns/karte.tsx`).
- Bekannt? nein

**P1-11 · Zwei Patterns heissen gleich «Scallops»**
- Bereich: Patterns · Art: UX · Schweregrad: 1
- Wo: Meine Patterns: zwei Karten «Scallops», «Häkeln», «Anderes», unterscheidbar nur am Bild. In Entdecken heissen
  dieselben «Scallops – Rechteckiges Tischset» bzw. «– Rundes Tischset».
- Lösung: Beim Auslesen den Untertitel in den Namen übernehmen (Daten von Lina, nicht geändert). Vermutung: Auslese-Titel
  nimmt nur die erste Zeile.
- Bekannt? nein

**Was gut war**
- «Ohne Strichcode erfassen» ist gut zu finden, der Hinweis «Es landet nur in deinem Material» ist klar.
- Rundenzähler auf Home: Zahl bleibt nach dem Neuladen, «Zurücksetzen» wird zu «Rückgängig», aria-live ist da.
- Projekt aus Pattern: «alles optional», «Projekt jetzt erstellen» schon in Schritt 1; Abhaken mit Toast «Körper
  erledigt. Weiter mit Mitte.» und «Rückgängig», Fortschritt springt auf 67 %.
- Konsole: keine Fehler.

### P2 · Ursula, 61, erfahrene Strickerin mit grossem Vorrat

> «Ich tippe die Nummer unter dem Strichcode ab, langsam … so. Drei Knäuel Baby Merino, also dreimal Plus.» …
> «Zweieinhalb? Ich habe doch dreimal gedrückt!» … «Wo schreibe ich hin, dass die für Lenas Socken sind?» …
> «Ich suche das hellblaue Garn … blau … nichts gefunden?»

Ablauf: Strichcode DROPS Baby Merino (7071723002780) eingetippt, 3 × «+» → 2.5 Knäuel. Gleichen Strichcode nochmals →
«1 Knäuel (dazugezählt)». Lana Grossa Cool Wool mit Tippfehler (…121) → Meldung, korrigiert, erfasst. Scheepjes Stone
Washed erfasst. Vorrat 7.5 Knäuel / 325 g stimmt rechnerisch. Garnprofil: Menge auf 3, Farbname «Flieder», Favorit,
Sammlung «TEST P2 – Sockenwolle» mit zwei Garnen. Zubehör: Nadelspiel 3 mm, Stricknadeln 3.5/4/4.5, modulare
Rundstricknadeln 4 und 5 mm, Seile 60 und 80 cm, fixe Rundstricknadel 3.5 mm ohne Seillänge. Suche «blau» und «cool».
200 % per `document.documentElement.style.zoom = 2` (Simulation, kein echter Handy-Zoom).

**P2-01 · «+» beim Scannen zählt in halben Knäueln**
- Bereich: Scanner · Art: Logik / UX · Schweregrad: 3
- Wo: `/scan` → Strichcode gefunden → «Anzahl Knäuel»
- Was passiert: Start 1, dreimal «+» → 2.5. Ursula hat 4 volle Knäuel gekauft und muss 6 × tippen. Im Garnprofil
  ebenso (3.5 → «−» → 3).
- Erwartet: Beim Erfassen ganze Knäuel (Schritt 1); halbe nur beim Korrigieren angebrochener Knäuel oder per Eintippen.
- Lösung: `Stepper` im Scanner mit `schritt={1}`; im Garnprofil 1 als Standard und die Zahl eintippbar machen.
- Bekannt? nein (in test-befunde.md ist der Schritt 0.5 nur fürs Pattern-Formular gewünscht)

**P2-02 · Doppelt gescannt: kein Hinweis, dass das Garn schon da ist**
- Bereich: Scanner · Art: UX / Logik · Schweregrad: 2
- Wo: `/scan`, gleicher Strichcode ein zweites Mal
- Was passiert: Die Karte sieht aus wie beim ersten Mal, «Anzahl Knäuel 1». Nach dem Hinzufügen steht «1 Knäuel
  (dazugezählt)», aber nicht der neue Bestand (3.5).
- Erwartet: Vorher: «Du hast schon 2.5 Knäuel davon.» Nachher: «+1 Knäuel, jetzt 3.5».
- Lösung: Im Scanner prüfen, ob `stash_yarns` den Strichcode hat; Hinweis und neue Summe zeigen.
- Bekannt? nein

**P2-03 · Kein Notizfeld beim Garn**
- Bereich: Material · Art: UX (fehlende Funktion) · Schweregrad: 2
- Wo: `/material/garn/[id]/bearbeiten`
- Was passiert: Ursula will notieren «für Lenas Socken» oder «aus Wollladen Bern». Es gibt kein Feld dafür.
- Lösung: Optionales Feld «Notiz» am eigenen Garn (`stash_yarns.note`, Migration nötig).
- Bekannt? nein

**P2-04 · Suche findet deutsche Farbwörter nicht**
- Bereich: Material · Art: Logik / Text · Schweregrad: 2
- Wo: `/material?q=blau`
- Was passiert: «Kein Garn gefunden», obwohl «Cool Wool, Light Blue» im Vorrat ist. Die Farbnamen aus der Wolldatenbank
  sind englisch (Yarnplaza: «Lilac», «Light Blue», «Boulder Opal»). Die Kennzahlen darüber («4 Sorten, 7 Knäuel»)
  bleiben stehen, obwohl nichts gefunden wurde.
- Lösung: Suche zusätzlich über den Farbton (`colorHex` → Farbfamilie «blau») oder eine kleine Übersetzungsliste
  (blue → blau). Bei Treffern die Kennzahlen der Treffer zeigen.
- Bekannt? nein

**P2-05 · Bei 200 % Zoom bricht die Seite**
- Bereich: Allgemein · Art: Accessibility (1.4.4, 1.4.10) · Schweregrad: 3
- Wo: `/material` mit Zoom 200 %
- Was passiert: Seite wird 472 px breit (Querscrollen), Titel «Materia» vom Suchknopf überdeckt, Kennzahlen «Farben» und
  «Zubehör» überlappen, Tab-Bar abgeschnitten (Patterns nicht erreichbar), Tab-Bar plus schwebender «Scannen»-Knopf
  verdecken rund 40 % des Bildschirms, Garnnamen werden zu «B..».
- Beleg: Screenshots bei 200 %; `scrollWidth 472` bei `clientWidth 375`.
- Lösung: Kennzahlen umbrechen lassen (`flex-wrap`), Tab-Bar-Beschriftung bei wenig Platz weglassen oder Icons mit
  `aria-label`, schwebenden Knopf beim Scrollen ausblenden oder in die Kopfzeile, `min-w-0` + Umbruch statt `truncate`.
  Mit echter Textgrösse (iOS «Grössere Schrift» in Safari) nachtesten.
- Bekannt? nein

**P2-06 · Viel kleine Schrift (12–13 px)**
- Bereich: Allgemein · Art: Design / Accessibility · Schweregrad: 2
- Wo: `/material` Kennzahlen-Beschriftungen («Knäuel», «Garn», «Farben»), Sammlungs-Tags, Gruppentitel «Dünn»,
  Fehlermeldungen im Scanner
- Was passiert: Mit Lesebrille schwer lesbar. 12 px ist in WCAG kein Fehler, für die Zielgruppe aber zu klein.
- Lösung: Mindestens 14 px für Text mit Inhalt, 16 px für Fehlermeldungen.
- Bekannt? nein

**P2-07 · Grössen-Chips springen beim Antippen**
- Bereich: Material (Zubehör erfassen) · Art: UX · Schweregrad: 2
- Wo: Sheet «Zubehör erfassen», Grössen
- Was passiert: Ein gewählter Chip bekommt ein Häkchen und wird breiter; die Chips danach rutschen weiter
  («5 mm» springt von Zeile 2 Mitte nach rechts). Wer langsam und genau tippt, trifft die falsche Grösse.
- Lösung: Platz fürs Häkchen immer reservieren oder Häkchen über die Farbe statt über die Breite zeigen.
- Bekannt? nein

**P2-08 · «Weiter» wird an derselben Stelle zu «Speichern»**
- Bereich: Material (Zubehör erfassen) · Art: UX (versehentliche Aktion) · Schweregrad: 1
- Wo: Sheet «Zubehör erfassen» → «Weiter mit 2 Grössen» → «Wie viele hast du?» → «Speichern» am gleichen Ort
- Was passiert: Ein Doppeltipp speichert sofort mit der Vorgabe-Anzahl, ohne den Schritt «Wie viele» zu sehen.
- Lösung: Kurze Sperre nach dem Schrittwechsel oder anderer Ort/Stil für «Speichern». Rückgängig per Toast.
- Bekannt? nein

**P2-09 · Anzahl «2» bei Stricknadeln ohne Erklärung; Zählung «6 Nadeln» gemischt**
- Bereich: Material (Zubehör) · Art: Text / Logik · Schweregrad: 1
- Wo: «Wie viele hast du?» bei Stricknadeln (Vorgabe 2); Rundstricknadeln-Liste «6 Nadeln, 3 Grössen»
- Was passiert: Ursula denkt in Paaren («ein Paar 4er»). Die Liste zählt eine fixe Rundstricknadel als 1 und eine
  modulare als 2 und zeigt 4 Einträge unter «3 Grössen». Die fixe Nadel steht ohne Hinweis «fix» da, nur die modulare
  hat «Modular, Seil abnehmbar».
- Lösung: «2 Stück (1 Paar)»; bei fixen «Fix, Seillänge offen»; Zählung «5 Rundstricknadeln» statt «6 Nadeln».
- Bekannt? nein (Entscheid «2 = ein Paar» steht in test-befunde.md, nur die Anzeige fehlt)

**P2-10 · Menge oben hinkt dem Stepper nach**
- Bereich: Material (Garnprofil) · Art: UX · Schweregrad: 1
- Wo: `/material/garn/[id]`, «Insgesamt»
- Was passiert: Nach «−» zeigt der Stepper 3, die grosse Zahl darüber noch ~2 s «3.5 Knäuel», dann 3.
- Lösung: Gesamtzahl gleich aus dem lokalen Stand rechnen (optimistisch wie der Stepper).
- Bekannt? nein

**P2-11 · «In 1 Sammlung» ohne Namen**
- Bereich: Material (Garnprofil) · Art: UX · Schweregrad: 1
- Wo: `/material/garn/[id]` unter den Fakten
- Lösung: Namen der Sammlungen als Links zeigen.
- Bekannt? nein

**Was gut war**
- Tippfehler im Strichcode: «Eine Ziffer stimmt nicht. Bitte mit den Ziffern unter dem Strichcode vergleichen.» – klar
  und hilfreich.
- Zubehör erfassen in zwei Schritten mit Mehrfachauswahl, Vorgaben 5 (Nadelspiel) und 2 (Stricknadeln), «Modular» mit
  Erklärung, Seile separat; Chips mit `aria-pressed`, Kategorien als `radio`.
- Tipp-Flächen fast überall ≥ 44 px (nur «Garn | Zubehör» 40 px hoch), Checkbox-Zeilen in Sammlungen ganz antippbar
  (335 × 48 px). Zahlen überall mit Punkt («3.5 mm», «7.5 Knäuel»).
- Konsole: keine Fehler der App (ein Fehler aus einem eingeschleusten Prüfskript, nicht von Yarnit).

### P3 · Leonie, 34, Pattern-Sammlerin

> «Ich hab das PDF vom Shop, das lade ich hoch … oh, die Mütze ist fast komplett drin. Aber wo ist mein Nadelspiel?
> Und die zweite Farbe hat gar keine Angaben.» … «Bei YouTube kopier ich sonst einfach die Beschreibung, das geht hier
> nicht.» … «Ich tippe Zurück, und alles ist weg?!»

Testmaterial: selbst geschriebene Anleitung «TEST P3 – Ringel-Mütze Leonie» als PDF mit Textebene (2 Farben
Merino Soft DK, Rundstricknadeln 4 mm/40 cm und 3.5 mm/40 cm, Nadelspiel 4 mm, Abkürzungen, 4 Abschnitte, «12 Runden
insgesamt 3 x stricken»).

**P3-01 · Zurück im Erfassen verwirft alles ohne Rückfrage**
- Bereich: Patterns (Erfassen) · Art: UX / Datenverlust · Schweregrad: 4
- Wo: `/patterns/neu`, Schritt «Ergebnis», Knopf «Zurück» oben links
- Was passiert: Name und Technik eingetragen, Text in einen Abschnitt eingefügt und in 4 Abschnitte geteilt, dann
  «Zurück»: Die App springt zu «Quelle». Nach erneutem «Manuell erfassen» sind alle Felder leer. Keine Rückfrage, kein
  Entwurf. Beim ausgelesenen PDF wäre die ganze Auslese-Arbeit weg.
- Erwartet: «Änderungen verwerfen?» mit Abbrechen, oder Entwurf behalten, solange die Seite offen ist.
- Lösung: Zustand des Ergebnis-Schritts beim Zurückgehen behalten (Quelle ↔ Ergebnis ist im selben Client-Baustein)
  oder Rückfrage, sobald etwas geändert wurde; dazu `beforeunload` bei ungespeicherten Änderungen.
- Bekannt? nein

**P3-02 · Zweites Garn (andere Farbe) ohne Angaben ausgelesen**
- Bereich: Patterns (Auslesen) · Art: Fehler · Schweregrad: 3
- Wo: `/patterns/neu` nach PDF, Garn B
- Was passiert: Text «Merino Soft DK … 2 Knäuel Farbe Senfgelb (12); 1 Knäuel Farbe Petrol (31) … 50 g = 120 m».
  Garn A: «Merino Soft DK, Senfgelb (12), DK geschätzt, 2 Knäuel, 100 g, 240 m» – richtig. Garn B heisst «Garn 2»,
  Farbe Petrol (31), aber ohne Name, Dicke, g und m.
- Erwartet: Garn B = gleiches Garn, andere Farbe, 1 Knäuel, 50 g, 120 m. docs/patterns.md sagt «Lauflänge gilt für
  jede Farbe» – Code und Doku passen hier nicht zusammen.
- Lösung: Bei mehreren Farben ohne eigenen Garnnamen Name, Dicke und g/m vom ersten Garn übernehmen (`lib/` Auslesen).
- Bekannt? nein

**P3-03 · Nadelspiel und Seillänge gehen beim Auslesen verloren**
- Bereich: Patterns (Auslesen) · Art: Fehler · Schweregrad: 2
- Wo: `/patterns/neu` nach PDF, «Nadeln»
- Was passiert: «Rundstricknadel 4 mm, 40 cm», «Rundstricknadel 3,5 mm, 40 cm», «Nadelspiel 4 mm». Übernommen: zwei
  Rundstricknadeln ohne «40 cm», das Nadelspiel fehlt ganz.
- Lösung: Mehrere Nadelarten pro Pattern auslesen, Seillänge als Zusatz behalten.
- Bekannt? nein

**P3-04 · Wiederholungen aus dem Text nicht erkannt, Summe falsch, «Reihen» statt «Runden»**
- Bereich: Patterns (Auslesen, Anleitung) · Art: Logik · Schweregrad: 2
- Wo: Editor, Abschnitt «Ringel»
- Was passiert: «Diese 12 Runden insgesamt 3 x stricken» wird nicht zu 3 Wiederholungen. Die Summe unten zeigt
  «38 Reihen» (12 + 12 + 14) statt 62, und spricht von Reihen, obwohl es eine Mütze in Runden ist.
- Lösung: «x-mal / insgesamt n x» als Wiederholungen erkennen; Wort «Runden»/«Reihen» aus dem Text oder der Technik
  übernehmen.
- Bekannt? nein

**P3-05 · Eingefügten Text (z. B. YouTube-Beschreibung) kann man nicht auslesen lassen**
- Bereich: Patterns (Erfassen) · Art: UX · Schweregrad: 2
- Wo: `/patterns/neu`, Quelle
- Was passiert: Es gibt nur Link, Fotos, PDF, Manuell. Leonies kopierte Video-Beschreibung (Material, Zeitmarken, Werbung)
  lässt sich nur in einen Abschnitt einfügen. «An Leerzeilen in Abschnitte teilen» teilt sauber, macht aber auch
  Begrüssung, Materialliste und «Abonniert meinen Kanal …» zu Abschnitten; Garn und Nadel werden nicht erkannt.
- Erwartet: «Text einfügen» als vierte Quelle mit demselben Auslesen wie beim PDF.
- Lösung: Den PDF-Text-Parser auch für eingefügten Text anbieten.
- Bekannt? nein (Plan «Auslesen mit KI» steht in patterns.md)

**P3-06 · Ungültiger YouTube-Link: irreführende Meldung**
- Bereich: Patterns (Erfassen) · Art: Text/Begriffe · Schweregrad: 1
- Wo: `/patterns/neu`, Link `https://www.youtube.com/watch?v=zzzzzzzzzzz`
- Was passiert: «Hier finden wir keine Anleitung – Das Video hat keine Beschreibung». Das Video gibt es gar nicht.
- Lösung: «Dieses Video finden wir nicht. Stimmt der Link?» unterscheiden von «Video ohne Beschreibung».
- Bekannt? nein

**P3-07 · Fokussiertes Feld unter der Speichern-Leiste**
- Bereich: Patterns (Editor) · Art: Accessibility (WCAG 2.4.11 Fokus nicht verdeckt) · Schweregrad: 2
- Wo: Editor, Garn, Feld «g pro Knäuel» weiter unten
- Was passiert: Das Feld mit Fokus liegt teilweise hinter der festen Leiste «Speichern».
- Lösung: `scroll-padding-bottom` / `scroll-margin-bottom` in der Höhe der Leiste auf der Seite setzen.
- Bekannt? nein

**P3-08 · «Rückgängig» nach Abschnitt-Löschen ist nicht zu sehen**
- Bereich: Patterns (Editor) · Art: UX · Schweregrad: 2
- Wo: Editor, Anleitung, «Abschnitt löschen»
- Was passiert: Der Hinweis «‹Fertigstellen› gelöscht – Rückgängig» erscheint an der Stelle in der Liste, ~650 px über
  dem sichtbaren Bereich (man hat zum Löschen nach unten gescrollt). Rückgängig selbst funktioniert, wenn man ihn findet.
- Lösung: Als Toast unten anzeigen (wie beim Abhaken im Projekt), mit `role="status"`.
- Bekannt? nein

**P3-09 · Löschen-Knöpfe heissen «Abschnitt 4 löschen»**
- Bereich: Patterns (Editor) · Art: Accessibility (WCAG 2.4.6) · Schweregrad: 1
- Lösung: `aria-label={`«${titel}» löschen`}`.
- Bekannt? nein

**P3-10 · Original-PDF zeigt «0 MB»**
- Bereich: Patterns (Detail) · Art: Fehler · Schweregrad: 1
- Wo: Pattern-Detail, «Original»
- Was passiert: Das 21-KB-PDF steht als «0 MB».
- Lösung: Unter 1 MB in KB anzeigen («21 KB»).
- Bekannt? nein

**P3-11 · «Socken Basic»: kein Status oben, «Fehlen ~115 g» passt nicht zu «100 g»**
- Bereich: Patterns (Detail, «Alles da») · Art: Logik · Schweregrad: 2
- Wo: `/patterns/00000000-0000-4000-8000-000000000005`
- Was passiert: Mit Ursulas Material (P2): Baby Merino «Flieder, 150 g – Reicht», Stone Washed «50 g – Fehlen ~115 g»,
  Nadelspiel 2.5 mm «Nicht im Zubehör». Oben im Kopf steht gar kein Status, bei allen anderen Patterns steht «Fehlt»
  oder «Alles da». Das Pattern braucht 100 g; mit 50 g wären es ~50 g, die fehlen. Vermutung: Die App rechnet über die
  Lauflänge (420 m), sagt aber «g».
- Erwartet: Oben «Teilweise da: Nadel fehlt»; Fehlmenge in derselben Einheit wie die Pattern-Menge.
- Lösung: Kopf-Status auch für «Garn ja, Nadel nein»; Fehlmenge in m anzeigen, wenn in m gerechnet wird.
- Bekannt? nein

**P3-12 · Leeres Pattern ohne Hinweis**
- Bereich: Patterns (Detail) · Art: UX · Schweregrad: 1
- Wo: Detail nach manuellem Speichern nur mit Name und Technik
- Was passiert: Die Seite ist unter dem Titel leer, kein «Anleitung ergänzen» oder «Bearbeiten».
- Lösung: Leerer Zustand mit Link «Pattern bearbeiten».
- Bekannt? nein

**Was gut war**
- PDF-Auslesen (ca. 6 s) traf Name, Technik, Objekt, Kurzbeschreibung, Garn A mit Farbe und Menge, alle 4 Abschnitte mit
  Rundenzahl und die Hinweise (Grösse, Maschenprobe, Abkürzungen); «Viel Spass beim Stricken!» wurde weggelassen.
- Knäuel-Eingabe: «1,5» wird zu 1.5, +/- und g/m rechnen die Gesamtmenge mit. «Rundstricknadel 4 mm – Hast du: 4 mm»
  erkennt Ursulas modulare Nadel.
- Ordner anlegen und befüllen ist schnell (Checkliste, «2 Patterns»); Filter mit Mehrfachauswahl (Mütze + Amigurumi)
  zeigt die Trefferzahl schon im Knopf («5 Patterns anzeigen»), Chips mit `aria-pressed`.
- Konsole: keine Fehler der App.

### P4 · Sandra, 42, Mehrfach-Projekt-Strickerin unterwegs (teilweise)

> «Ich mach die Ringelmütze aus Leonies Pattern, mit meiner Cool Wool … Seite neu geladen im Zug, und alles ist weg.»
> … «Im Arbeitsmodus tippe ich einfach Plus, Plus, Plus – schön gross. Aber quer muss ich bei jeder Runde scrollen.»
> … «Bearbeiten … ich tippe und tippe, nichts passiert.»

Ablauf: Projekt «TEST P4 – Ringelmütze Zug» aus dem P3-Pattern, Garn A = Cool Wool, Kommentar; Neuladen in Schritt 3;
neu eingegeben und erstellt. Arbeitsmodus: 12 × Runde → Bündchen erledigt, Ringel 12 Runden → «Wiederholung 2 von 3»,
Notiz. Projekt «TEST P4 – Sofa-Socken» von Null an. Home «Weiter mit», Projekte-Übersicht, Querformat 812 × 375.
Projekt bearbeiten über «Mehr». **Auf Wunsch von Lina abgebrochen** vor «Projekt abschliessen mit Garn-Abzug» und vor
dem Bearbeiten der Pattern-Teile.

**P4-01 · Nach «Mehr → Projekt und Anleitung bearbeiten» ist die Bearbeiten-Seite gesperrt**
- Bereich: Projekte · Art: Fehler · Schweregrad: 4
- Wo: `/projekte/[id]` → «Mehr» → «Projekt und Anleitung bearbeiten» → `/projekte/[id]/bearbeiten`
- Was passiert: Die Seite erscheint, aber Antippen von «Name» öffnet nichts, Tippen landet nirgends. Ursache gesehen:
  Das Bottom Sheet «Mehr» ist auf der versteckten Detailseite noch als **modaler** `<dialog open>` offen
  (`:modal` = true, Grösse 0 × 0, Elternteil unsichtbar). Ein modaler Dialog macht alles andere inert. Nach Neuladen
  ist der Dialog weg und die Seite geht.
- Beleg: JS `document.querySelector('dialog[open]')` → Text «Mehr · Projekt und Anleitung bearbeiten · Projekt
  abschliessen · Löschen», `matches(':modal') === true`, `visible: false`; `input.focus()` wirkt nicht.
- Lösung: Sheet vor dem Navigieren schliessen (`onClick` am Link → `setOffen(false)`), und in `app/ui/interaktiv.tsx`
  (`showModal`, Zeile ~124) den Dialog beim Ausblenden/Unmount sicher mit `d.close()` schliessen. Mit `cacheComponents`
  bleiben versteckte Seiten im DOM; das gilt vermutlich für alle Sheets mit Links (Vermutung, nur hier nachgewiesen).
  In `app/projekte/teile.tsx` beginnen.
- Bekannt? nein

**P4-02 · Neuladen im «Projekt starten» verwirft alles**
- Bereich: Projekte (eröffnen) · Art: UX / Datenverlust · Schweregrad: 2
- Wo: `/projekte/neu?pattern=…`, Schritt 3
- Was passiert: Name, Garnwahl und Kommentar eingegeben, Seite neu geladen → zurück auf Schritt 1, alle Felder leer.
  Gleiches Muster wie P3-01.
- Lösung: Assistent-Zustand in `sessionStorage` halten, solange nicht erstellt.
- Bekannt? nein

**P4-03 · Querformat: Zähler und Abhaken ausserhalb des Bildschirms**
- Bereich: Projekte (Arbeitsmodus) · Art: UX / Accessibility (1.3.4 Ausrichtung) · Schweregrad: 3
- Wo: `/projekte/[id]/arbeiten` bei 812 × 375
- Was passiert: Inhalt bleibt eine schmale Spalte in der Mitte; «Runde weiter» liegt bei y 586–626, «Abhaken» bei
  y 730–778, sichtbar sind 375 px. Sandra muss für jede Runde scrollen. Auch hochkant schiebt ein langer Abschnitt
  (Ringel) die Abhaken-Leiste unter den Rand (Seitenhöhe 902 px bei 812 px).
- Lösung: Zähler und Abhaken als feste Leiste unten (sticky); im Querformat zweispaltig (Text links, Zähler rechts).
- Bekannt? nein

**P4-04 · Rundenzähler-Knöpfe im Arbeitsmodus nur 40 × 40 px**
- Bereich: Projekte (Arbeitsmodus) · Art: Accessibility (2.5.8, Ziel 44 px laut Prompt) / UX · Schweregrad: 2
- Wo: «Runde zurück» / «Runde weiter»
- Was passiert: Die wichtigsten Knöpfe für die Einhand-Bedienung sind kleiner als die übrigen (44–48 px).
- Lösung: Mindestens 56 px, «+» deutlich grösser als «−».
- Bekannt? nein

**P4-05 · Nach der letzten Runde: «erledigt», aber Zähler «0 / 12» und kein Wechsel**
- Bereich: Projekte (Arbeitsmodus) · Art: Logik · Schweregrad: 2
- Wo: Abschnitt «Bündchen», 12. Tipp auf «Runde weiter»
- Was passiert: Der Abschnitt wird automatisch abgehakt («Bündchen, erledigt», 25 %), der Zähler springt auf 0 / 12
  zurück, die Seite bleibt beim Bündchen. Kein Hinweis «Bündchen fertig – weiter mit Ringel?». Bei «Ringel» zeigt der
  Knopf danach «Wiederholung 2 fertig», was wie «schon fertig» klingt.
- Lösung: Nach der letzten Runde Toast mit «Weiter zu Ringel» (und Rückgängig); Zähler auf 12 / 12 lassen;
  Knopf «Wiederholung 2 abhaken».
- Bekannt? nein

**P4-06 · Ganzer Abschnitt als `aria-live`**
- Bereich: Projekte (Arbeitsmodus) · Art: Accessibility (4.1.3) · Schweregrad: 2
- Wo: Abschnitt-Karte im Arbeitsmodus
- Was passiert: Die Karte mit dem ganzen Anleitungstext ist `aria-live="polite"`; bei jedem Wechsel liest ein
  Screenreader den langen Text vor. Der Zähler hat zwei Live-Regionen «0 / 12» (doppelt).
- Lösung: Live nur für kurze Statusmeldungen («Bündchen erledigt», «Runde 5 von 12»), eine Region.
- Bekannt? nein

**P4-07 · Fortschritt zweimal anders: «33 %» und «1 von 4 Abschnitten»**
- Bereich: Projekte · Art: Logik · Schweregrad: 1
- Wo: Projekt-Detail
- Was passiert: 33 % (zählt Wiederholungen) neben «1 von 4 Abschnitten erledigt» (= 25 %).
- Lösung: Satz anpassen: «1 von 4 Abschnitten, Ringel 1 von 3 Wiederholungen».
- Bekannt? nein

**P4-08 · Projekt bearbeiten zeigt die Pattern-Garne statt der gewählten**
- Bereich: Projekte · Art: Logik · Schweregrad: 2
- Wo: `/projekte/[id]/bearbeiten`
- Was passiert: Im Projekt ist Garn A = Cool Wool Light Blue. Im Bearbeiten steht «Garn A – Merino Soft DK, Senfgelb,
  2 Knäuel». Sandra weiss nicht, welches Garn beim Abschliessen abgezogen wird.
- Lösung: Gewähltes eigenes Garn neben der Pattern-Angabe zeigen.
- Bekannt? nein

**P4-09 · Pattern-Nadel 3.5 mm landet unter «Weiteres Material»**
- Bereich: Projekte / Patterns · Art: Logik · Schweregrad: 1
- Wo: Projekt-Detail «Ringelmütze»
- Was passiert: «Nadeln: Rundstricknadel 4 mm», die 3.5-mm-Nadel fürs Bündchen steht unter «Weiteres Material» und wird
  nicht mit dem Zubehör abgeglichen. Hängt mit P3-03 zusammen.
- Bekannt? nein

**P4-10 · Neues leeres Projekt übernimmt «Weiter mit»**
- Bereich: Home · Art: Logik · Schweregrad: 1
- Was passiert: Direkt nach dem Anlegen zeigt Home «Weiter mit: Sofa-Socken – Ohne Anleitung» statt der Mütze, an der
  Sandra strickt. Nach einer Runde an der Mütze stimmt es wieder. Projektnamen in der Übersicht abgeschnitten
  («TEST P4 – Sofa-…»).
- Lösung: «Weiter mit» nach letzter Arbeit (Zähler, Abhaken), nicht nach Erstellen; Namen zweizeilig.
- Bekannt? nein

**Was gut war**
- Arbeitsmodus: grosse Schrift, «Abschnitt 2 von 4», «Danach: Ringel», Wiederholungen «2 von 3» zählen von selbst weiter.
- Notiz im Arbeitsmodus: schnell, Beispieltext hilfreich, Notiz erscheint sofort in der Liste.
- «Von Null an»: nur Name Pflicht, klare Meldung «Bitte gib dem Projekt einen Namen.», guter leerer Zustand
  («Noch keine Anleitung. Schreib sie selbst …»).
- Konsole: keine Fehler der App.

### P5 · Jana (Screenreader und Tastatur)

Auf Wunsch von Lina nicht durchgeführt. Accessibility-Punkte, die nebenbei auffielen, stehen bei P1–P4 und in
Abschnitt 4.

## 8 · Nicht getestet

- **P5 Jana (Screenreader, Tastatur) komplett** und **Rest von P4** (Projekt abschliessen mit Garn-Abzug, Pattern-Teil
  im Projekt bearbeiten, Bearbeiten nach dem Neuladen speichern): auf Wunsch von Lina abgebrochen.
- Profil (Garn-Geschichte, Grössentabelle): war nur bei P5 vorgesehen.
- Kamera (Strichcode, Fotos): im Browser-Pane gesperrt; Strichcodes eingetippt.
- Banderole mit KI: auf dem Test-Link ohne Schlüssel aus.
- Fotos anhängen (Garn, Notiz, Pattern-Seiten): keine Testbilder im Projekt.
- YouTube mit echter Beschreibung: App nimmt nur Links; ein erfundener Link brachte die Fehlermeldung (P3-06).
- Echter Handy-Zoom / iOS-Textgrösse: nur per CSS-Zoom simuliert.
- Kontrast, Fokus sichtbar, Tastatur, Fokusfalle, reduzierte Bewegung.

## 9 · Angelegte Testdaten

**Am 16.12.2026 nach dem Test auf Linas Wunsch alles unten Aufgeführte gelöscht** (inkl. Test-PDF im Bucket).
Danach wieder Ausgangslage: 0 Knäuel, 7 Nadeln (Linas 6 Häkelnadeln + Rundstricknadel 5 mm), kein Projekt,
«Granny-Mütze» weiterhin gemerkt.

- **Garn:** «TEST P1 – Flauschiges rosa Garn» (Hersteller «weiss nicht»).
- **Garne P2** (Namen aus der Wolldatenbank, ohne TEST-Präfix): DROPS Baby Merino «Flieder», 3 Knäuel, Favorit
  (`cfa8352d-…`); Lana Grossa Cool Wool Light Blue, 2 Knäuel (`e0d234e1-…`); Scheepjes Stone Washed Boulder Opal,
  1 Knäuel (`4a9e301e-…`).
- **Sammlung:** «TEST P2 – Sockenwolle» (`2b79362b-…`).
- **Zubehör P2:** Nadelspiel 3 mm ×5; Stricknadeln 3.5 / 4 / 4.5 mm je ×2; modulare Rundstricknadeln 4 und 5 mm je ×2;
  Seile 60 und 80 cm je ×1; fixe Rundstricknadel 3.5 mm ×1. (Linas eigene: 6 Häkelnadeln und Rundstricknadel 5 mm.)
- **Gemerkt:** «Amigurumi-Wal» (P1). «Granny-Mütze» war schon vorher gemerkt.
- **Patterns:** «TEST P3 – Ringel-Mütze Leonie» (`d95383de-…`, mit PDF im Bucket), «TEST P3 – Sternchen-Tuch (Video)»
  (`aff2192f-…`).
- **Ordner:** «TEST P3 – Winter» (`58d170a9-…`) mit den zwei TEST-P3-Patterns.
- **Projekte:** «TEST P1 – Mein Wal» (`b76e6a8a-…`), «TEST P4 – Ringelmütze Zug» (`20e63485-…`, mit Notiz
  «TEST P4 – Petrol lockerer stricken …»), «TEST P4 – Sofa-Socken» (`c7ec2e40-…`).
- **Rundenzähler Home:** benutzt und auf 0 zurückgesetzt.
