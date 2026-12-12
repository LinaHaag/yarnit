# Funktionen & Machbarkeit

Stand: 11.12.2026. Ausführliche Bewertung aller Funktionen aus dem Lo-Fi (Figma, Seite «Lo-Fi») im Dokument
[Yarn it! – Feature feasibility & implementation](https://claude.ai/artifact/MK5USTwXMcmAXgtREfv4Qi).

## Kernaussagen

- Grundsatz: **KI liest und strukturiert, Code rechnet.** Maschenzahlen, Lauflänge, Nadel-Empfehlung und
  Anpassungen der Anleitung werden mit festen Regeln berechnet, nicht von der KI geschätzt.
- Zentrales Datenmodell zuerst: Pattern → Teile → Abschnitte → Reihen/Runden (Maschenzahl pro Grösse),
  dazu Maschenprobe, Material, Quellen und eigene Änderungen neben dem Original.
- KI: Claude API nur serverseitig (Schlüssel nie in der App). Liest PDFs und Fotos direkt und gibt JSON
  nach festem Schema zurück. Lange Auslesungen laufen als Hintergrund-Job mit Fortschritt.

## Nicht wie gezeichnet machbar (mit Workaround)

| Funktion | Problem | Workaround |
| --- | --- | --- |
| YouTube-Video auslesen, Zeitmarken pro Runde | KI kann kein Video ansehen; keine Transkripte fremder Videos über die API | Titel, Beschreibung, Kapitel über YouTube Data API; verlinkte Textanleitung auslesen; eigene Marker im Player |
| Strick-/Häkelschriften (Diagramme) | Symbolschriften nicht zuverlässig Reihe für Reihe lesbar | Diagramm als Bild beim Abschnitt, mit Reihen-Markierung |
| Wolle nur per Strichcode erkennen | Keine offene Strichcode-Datenbank für Wolle | Banderole fotografieren (KI), Strichcode → Wolle in eigener Liste speichern |
| Patterns hinter Login/Bezahlschranke | Seite nicht abrufbar | PDF hochladen (Zustand «nicht lesbar») |

## Offene Entscheidungen

1. Nur Web-App (PWA) oder zusätzlich nativer Wrapper (Scan auf iPhone, Teilen-Menü, offline)?
2. YouTube im ersten Release: nur Beschreibung/Kapitel/eigene Marker oder zweiter KI-Anbieter mit Video?
3. ~~Führende Fortschritts-Logik.~~ Entschieden am 11.12.2026: **abgehakte Abschnitte** (siehe unten).
4. ~~Backend/Datenbank-Anbieter.~~ Entschieden am 11.12.2026: **Supabase** (Postgres, Region Europa), Hosting geplant auf Vercel. Details: [scanner.md](scanner.md).
5. Strichcode-Strategie (eigene, ggf. gemeinsame Liste). Recherche und Vorschlag: [scanner.md](scanner.md).

## Entscheide für den Lo-Fi im Code (11.12.2026)

Vom Team beantwortet, bevor der Lo-Fi gebaut wurde. Details in den Dateien pro Bereich.

- **Echte Daten** in Supabase, Login überall Pflicht. Beispieldaten nur für die Beispiel-Patterns in «Entdecken».
- **Look:** bewusst Lo-Fi ([design-lofi.md](design-lofi.md)), nur Handy.
- **Ohne KI beim Testen:** PDF → Text des PDFs als Anleitung (von Hand anpassbar). Fotos → nur angehängt, Rest von Hand.
  Link/YouTube → Beschreibung als Anleitung, Link wird gespeichert. Dazu «Pattern manuell erfassen».
- **Fortschritt** kommt nur aus abgehakten Abschnitten (Wiederholungen zählen anteilig). Der **Rundenzähler** ist
  unabhängig davon: pro Abschnitt zählt man Runden; sind alle Wiederholungen gezählt, wird der Abschnitt abgehakt. Man kann
  auch ohne Zählen abhaken. Neue Wiederholung = Runde zurück auf 0.
- **Home:** «Weiter mit» = zuletzt bearbeitetes laufendes Projekt mit aktuellem Abschnitt und Fortschritt; ohne
  Projekt der Knopf «Neues Projekt beginnen». Slider-Idee gestrichen. **Geändert am 12.12.2026:** Der Rundenzähler auf Home
  gehört zu keinem Projekt und ist einzeln zurücksetzbar.
- **KI bleibt das Ziel (12.12.2026):** Pattern erfassen und Banderole lesen sind im Lo-Fi mit KI gezeichnet. Das MVP ohne KI
  ist eine Abweichung und dort orange markiert.
- **Projekte:** nur «laufend» und «fertig» (kein «pausiert»). Übersicht Variante B (Karussell). Projekt eröffnen
  Variante B (3 Schritte). Projekt von Null an: nur Name Pflicht. Anleitung und Projekt immer bearbeitbar. Notizen mit
  Fotos. Keine Grössen-Varianten im Pattern (sprengt den Rahmen).
- **Material:** siehe [material.md](material.md).
- **Patterns:** keine Wishlist mehr, gelikte Patterns sind markiert und filterbar. «Meine Patterns» = hochgeladene +
  gelikte. Ordner wählt man nicht beim Erfassen, sondern danach. Quellen in «Entdecken» sind Platzhalter.
- **Profil:** Statistik aus echten Daten, Grössentabelle mit eigenen Massen (nur für sich).
- **Gestrichen:** Laden-Modus, Maschenproben, Nachkaufen, Volle Knäuel / Angebrochen.
