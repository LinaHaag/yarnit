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
3. Führende Fortschritts-Logik: Reihenzähler oder abgehakte Reihen (Lo-Fi, offene Frage 7)?
4. ~~Backend/Datenbank-Anbieter.~~ Entschieden am 11.12.2026: **Supabase** (Postgres, Region Europa), Hosting geplant auf Vercel. Details: [scanner.md](scanner.md).
5. Strichcode-Strategie (eigene, ggf. gemeinsame Liste). Recherche und Vorschlag: [scanner.md](scanner.md).
