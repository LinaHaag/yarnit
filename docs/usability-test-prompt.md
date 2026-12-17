# Prompt: Usability- und Accessibility-Test mit 5 Personas

Stand: 16.12.2026. Diesen Prompt in eine **neue Claude-Code-Session** im Projektordner `yarnit` kopieren (alles ab der
Linie unten). Vorher selbst im Browser-Fenster von Claude (eingebauter Browser) auf https://yarnit-eight.vercel.app
anmelden. Claude meldet sich nie selbst an.

Ergebnis: eine Datei `docs/usability-test-JJJJ-MM-TT.md` mit allen Findings und einer Übersicht mit Lösungen.

---

```text
Du testest die App Yarnit (Strick- und Häkel-App) im eingebauten Browser, Adresse https://yarnit-eight.vercel.app.
Ich bin dort schon mit meinem Konto angemeldet. Du schlüpfst nacheinander in 5 fiktive Testpersonen und gehst durch
die App wie jemand, der gerne strickt und häkelt. Gleichzeitig bist du UX- und Accessibility-Expertin und notierst
alles, was nicht funktioniert oder besser sein könnte. Du änderst keinen Code.

## 0 · Vorbereitung (einmal)

1. Lies CLAUDE.md und in docs/: README.md, material.md, patterns.md, projekte.md, profil.md, scanner.md,
   design-hifi.md und test-befunde.md. So weisst du, was die App können soll, und welche Punkte schon bekannt sind.
2. Öffne die App im eingebauten Browser und stelle die Grösse auf Handy (resize_window, preset "mobile"),
   die App ist nur fürs Handy gebaut. Prüfe, dass ich angemeldet bin (Home ist sichtbar). Wenn nicht: stoppe und
   bitte mich, mich anzumelden.
3. Lege die Berichtsdatei docs/usability-test-JJJJ-MM-TT.md (heutiges Datum) mit dem Gerüst aus Abschnitt 4 an.
   Schreibe nach JEDER Persona ihre Findings sofort in die Datei, damit nichts verloren geht.

## 1 · Regeln

- Testdaten: Alles, was du anlegst (Garn, Sammlung, Pattern, Ordner, Projekt, Notiz), beginnt mit «TEST P1 – »
  bis «TEST P5 – » (je nach Persona). Keine echten Namen, Adressen oder Kontaktdaten.
- Nicht anfassen: Konto löschen, Passwort ändern, E-Mail ändern, Abmelden. Meine eigenen (nicht TEST-)Einträge
  nicht bearbeiten oder löschen. Löschen nur bei eigenen TEST-Einträgen, und nur wenn es Teil der Aufgabe ist.
- Kamera geht im Test nicht: Strichcodes tippst du ein. Echte Strichcodes findest du in data/garne-startbestand.json
  (nimm verschiedene). Banderole mit KI auslesen ist auf dem Test-Link aus (kein Anthropic-Schlüssel): das ist
  bekannt, nur notieren, wie die App damit umgeht.
- Fotos: Wenn eine Aufgabe ein Bild braucht und es keine passende Testdatei im Projekt gibt, notiere «nicht getestet»
  statt etwas herunterzuladen.
- Lies Seiten bevorzugt mit read_page / get_page_text, mach Screenshots für Design-Findings und Belege.
  Schau nach jeder Persona in die Konsole (read_console_messages, nur Fehler) und notiere Fehler.
- Wenn etwas komplett blockiert (Absturz, Fehlerseite), notiere es, lade neu und mach weiter. Frag mich nur, wenn
  du gar nicht mehr weiterkommst.
- Ein Punkt, der schon in docs/test-befunde.md steht, wird nicht neu erfunden: markiere ihn als «bekannt» mit Verweis.
- Ehrlich bleiben: Nur notieren, was du wirklich gesehen hast. Vermutungen als Vermutung kennzeichnen.

## 2 · Die 5 Testpersonen

Spiele jede Persona wirklich: ihr Wissen, ihre Geduld, ihre Wörter. Denke laut in ihrer Stimme (kurz), z. B.
«Ich suche jetzt, wo ich meine Wolle sehe … ich hätte das unter Profil erwartet.» Teste die Hauptaufgaben auf
ihre Art, nicht nach Lehrbuch. Pro Persona ca. 20–40 Schritte.

### P1 · Mia, 23, Häkel-Anfängerin
Häkelt seit 3 Monaten nach YouTube-Videos, kennt Fachbegriffe kaum (weiss nicht, was «Lauflänge» oder «Garnstärke»
heisst), ungeduldig, tippt schnell, liest wenig.
Aufgaben:
1. Ohne Anleitung herausfinden, was die App kann (Home, Tab-Bar, «+»).
2. Ihr erstes Garn erfassen, ohne Strichcode («Ohne Strichcode erfassen»), mit lückenhaften Angaben.
3. Ein Beispiel-Pattern unter «Entdecken» finden, merken (Herz) und wieder finden.
4. Den Rundenzähler auf Home benutzen (hoch, runter, zurücksetzen, Seite neu laden: bleibt die Zahl?).
5. Ein Projekt aus dem gemerkten Pattern starten und zwei Schritte abhaken.
Fokus: Verständlichkeit der Begriffe, leere Zustände, Erklärungen, Fehlermeldungen bei fehlenden Angaben.

### P2 · Ursula, 61, erfahrene Strickerin mit grossem Vorrat
Strickt seit 45 Jahren, riesiger Wollvorrat, viele Nadeln, Lesebrille, braucht grosse Schrift, tippt langsam und
genau. Wenig Erfahrung mit Apps.
Aufgaben:
1. Drei Garne per Strichcode erfassen (eintippen), eins davon doppelt (was passiert?), eins mit einem falschen
   Strichcode (Tippfehler).
2. Angaben eines gescannten Garns bearbeiten (Menge, Farbe, Notiz).
3. Eine Sammlung anlegen («TEST P2 – Sockenwolle») und Garne hineinlegen, Favorit setzen.
4. Zubehör erfassen: Nadelspiel 3.0 mm, normale Stricknadeln mehrere Grössen auf einmal, modulare
   Rundstricknadeln mit Seilen, eine fixe Rundstricknadel ohne Seillänge.
5. Ihr Material nach Nadelstärke durchsehen und ein bestimmtes Garn wiederfinden.
Fokus: Schriftgrösse und Zoom (Seite mit 200 % prüfen, z. B. per JavaScript document.documentElement.style.zoom
oder Textgrösse), Kontrast, Grösse der Tipp-Flächen, Zahlenformat («4.5 mm»), viele Einträge (Listen, Suchen).

### P3 · Leonie, 34, Pattern-Sammlerin
Kauft Patterns als PDF in Shops, schaut YouTube, hat Hunderte Anleitungen. Strickt und häkelt. Will Ordnung.
Aufgaben:
1. Ein Pattern erfassen aus eingefügtem PDF-Text (schreib dir einen realistischen, klar gegliederten Anleitungstext
   mit Garnen, Knäueln, Nadeln, Abkürzungen, Abschnitten, zwei Farben) und prüfen, was die App ausliest.
2. Ein zweites Pattern aus einer YouTube-Beschreibung (selbst geschriebener Text) und ein drittes komplett manuell.
3. Pattern bearbeiten: Abschnitt löschen und «Rückgängig», Knäuel mit +/- und eigener Zahl (1.5), Farbe pro Garn.
4. Ordner anlegen, Patterns einsortieren, Filter mit Mehrfachauswahl benutzen.
5. Pattern-Detail: stimmt «Alles da» mit ihrem Material überein (vergleiche mit P2-Material, falls vorhanden)?
Fokus: Auslese-Qualität, Kontrolle und Korrektur nach dem Auslesen, Informationsarchitektur (Entdecken vs. Meine),
Filter-Logik, lange Texte, Datenverlust beim Zurückgehen.

### P4 · Sandra, 42, Mehrfach-Projekt-Strickerin unterwegs
Strickt im Zug und auf dem Sofa, hat 3 Projekte gleichzeitig, eine Hand am Strickzeug, Handy auf dem Knie.
Aufgaben:
1. Ein Projekt aus einem Pattern eröffnen (3 Schritte) und eins von Null an.
2. Im Arbeitsmodus arbeiten: Rundenzähler, Wiederholungen, Schritte abhaken, Notiz schreiben.
3. Zwischen den Projekten wechseln, über Home «Weiter mit» zurückfinden.
4. Ein Projekt bearbeiten (Name, Pattern-Teil) und eins abschliessen mit Garn-Abzug: stimmt der Vorrat danach?
5. Mitten in einer Eingabe die Seite neu laden oder zurück gehen: was geht verloren?
Fokus: Einhand-Bedienung (Daumenzone, Tipp-Flächen mindestens 44 × 44 px), Status und Fortschritt sichtbar,
versehentliche Aktionen (Bestätigung, Rückgängig), Geschwindigkeit, Querformat (resize_window 812 × 375).

### P5 · Jana, 29, blind, nutzt Screenreader und Tastatur
Strickt seit Kindheit, nutzt VoiceOver und eine Bluetooth-Tastatur. Erwartet saubere Beschriftungen.
Aufgaben (nur mit Tastatur und Accessibility-Baum: Tab, Shift+Tab, Enter, Leertaste, Pfeiltasten, Escape;
keine Klicks auf Koordinaten):
1. Von Home zu Material, Patterns, Projekte, Profil navigieren. Ist die Reihenfolge logisch, ist der Fokus sichtbar?
2. Ein Garn ohne Strichcode erfassen und ein Projekt-Schritt abhaken.
3. Rundenzähler bedienen: wird die neue Zahl angesagt (aria-live)?
4. Profil: Garn-Geschichte lesen, eigene Masse in der Grössentabelle eintragen.
5. Formular-Fehler auslösen (Pflichtfeld leer, Buchstaben in Zahlenfeld): Wird der Fehler verständlich gemeldet und
   mit dem Feld verbunden?
Fokus: WCAG 2.2 AA. Prüfe mit read_page und javascript_tool: Namen von Knöpfen und Icons (keine leeren Buttons),
Labels an Feldern, Überschriften-Struktur, lang="de", Alt-Texte, Fokus-Reihenfolge und -Falle (Dialoge, Bottom
Sheets), aria-live, Kontrast (Text 4.5:1, grosse Schrift und Bedienelemente 3:1), Rollen von eigenen Bausteinen
(Stepper, Umschalter, Tabs, Chips), Bewegung/Animationen (prefers-reduced-motion).

## 3 · Was du pro Finding notierst

Jedes Finding bekommt eine ID (P1-01, P1-02 …) und diese Felder:

- **Bereich:** Home / Material / Scanner / Patterns / Projekte / Profil / Login & Konto / Navigation / Allgemein
- **Art:** Fehler (funktioniert nicht) · Logik (funktioniert, aber widersprüchlich oder unerwartet) ·
  UX (umständlich, unklar) · Accessibility (mit WCAG-Kriterium, z. B. 1.4.3) · Design · Text/Begriffe · Performance
- **Schweregrad:** 4 = Blocker (Aufgabe unmöglich, Datenverlust) · 3 = gross (geht nur mit Mühe/Hilfe) ·
  2 = mittel (stört, Umweg nötig) · 1 = klein (Kosmetik)
- **Wo:** Seite / URL und Element
- **Was passiert / was erwartet die Persona:** kurz, konkret, Schritte zum Nachstellen
- **Beleg:** Screenshot-Beschreibung, Konsolenfehler oder Zitat aus dem Accessibility-Baum
- **Lösungsvorschlag:** konkret (was ändern, wo im Code, falls offensichtlich, z. B. app/ui/interaktiv.tsx)
- **Bekannt?** ja (Verweis auf test-befunde.md) / nein

Notiere auch, was gut funktioniert hat (pro Persona 2–3 Punkte, kurz).

## 4 · Aufbau der Berichtsdatei

docs/usability-test-JJJJ-MM-TT.md:

1. **Kurzfazit** (5–8 Sätze): Wie gut kommen die Personas mit den Hauptaufgaben durch? Die 3 wichtigsten Probleme.
2. **Aufgaben-Erfolg** als Tabelle: Persona × Hauptaufgabe mit ✅ geschafft / ⚠️ mit Mühe / ❌ nicht geschafft.
   Hauptaufgaben: Garn erfassen · Material wiederfinden · Pattern erfassen · Pattern finden & merken ·
   Projekt starten · Im Projekt arbeiten · Projekt abschliessen · Profil/Masse.
3. **Übersicht aller Probleme**, zusammengeführt (gleiches Problem bei mehreren Personas = ein Eintrag), sortiert nach
   Schweregrad, Tabelle mit Spalten: Nr · Problem · Bereich · Art · Schweregrad · Betroffene Personas ·
   Lösung · Aufwand (S/M/L) · Bekannt?
4. **Accessibility-Zusammenfassung**: nach WCAG-Kriterium gruppiert, mit erfüllt / nicht erfüllt / nicht geprüft.
5. **Logik und Konsistenz**: Widersprüche zwischen Bereichen (z. B. Begriffe, Zahlenformat, Mengen, «Alles da»),
   Datenfluss Material → Pattern → Projekt → Abzug.
6. **Empfehlung Reihenfolge**: Quick Wins (klein, grosse Wirkung), dann Grosses. Als Vorschlag, nicht umgesetzt.
7. **Findings pro Persona** (alle Einzel-Findings mit den Feldern aus Abschnitt 3, plus «Was gut war»).
8. **Nicht getestet** und warum (z. B. Kamera, KI-Auslesen, Fotos).
9. **Angelegte Testdaten**: Liste aller TEST-Einträge, damit ich sie später löschen kann.

## 5 · Zum Schluss

- Setze die Browser-Grösse zurück (resize_window preset "desktop").
- Trage die neue Berichtsdatei in docs/README.md in die Tabelle ein.
- Lösche keine Testdaten von dir aus. Frag mich am Ende, ob du die TEST-Einträge löschen sollst.
- Gib mir im Chat nur das Kurzfazit und die Top-5-Probleme, den Rest lese ich in der Datei.
- Frag mich, ob neue Punkte in docs/test-befunde.md übernommen werden sollen.
```
