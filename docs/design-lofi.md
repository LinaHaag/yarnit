# Design: Lo-Fi im Code

Stand: 12.12.2026. Entscheid des Teams: **Die App sieht im Moment aus wie der Lo-Fi** (Figma «Yarn it!», Seite «Lo-Fi»),
nicht wie das Designkonzept «Hell & Klar». Das finale Visual Design kommt in einem späteren Schritt. Ziel jetzt: den Lo-Fi
mit echten Daten testen.

## Regeln

- **Grau statt Farbe:** Schwarz (#1e1e1e) für Hauptaktion und aktiven Zustand, Graustufen für Flächen, Linien und Hinweise.
  Farbe gibt es nur, wo sie Inhalt ist: Farbpunkte und Fotos von Garn.
- **Schrift:** Inter (wie im Lo-Fi).
- **Nur Handy:** eine Spalte, max. 430 px breit, Tab-Bar unten. Kein Desktop-Layout.
- **Bilder:** Platzhalter wie im Lo-Fi (graue Fläche mit Kreuz, `.platzhalter-kreuz`), bis ein Foto da ist.
- **Begriffe** (aus dem Lo-Fi): Garn, Häkelnadel, Nadelgrösse, Zubehör. Trennen mit Linien, Tags oder Absätzen, keine «·».

## Bausteine

| Was | Datei |
| --- | --- |
| Farben, Radien, Schrift (Tokens) | `app/globals.css` (alte Namen wie `tuerkis`, `pink` zeigen auf Grautöne, damit älterer Code nicht bricht) |
| Server-Bausteine: Icon (lucide-react), Button, IconKnopf, Feld, Tag, Chip, Farbpunkt(e), Bild, Balken, Kopfzeile, SeitenTitel, ProfilKnopf, Zeile, Leer, Hinweis, BottomSheet | `app/ui/bausteine.tsx` |
| Client-Bausteine: TabBar mit «+ Hinzufügen»-Sheet, Sheet (natives `<dialog>`), Stepper (−/+), ChipWahl, Umschalter, Aufklappen | `app/ui/interaktiv.tsx` |
| Seitenrahmen mit Tab-Bar | `app/ui/seite.tsx` |

**Tab-Bar:** Home, Projekte, «+» (Garn scannen, Pattern erfassen, Neues Projekt starten), Material, Patterns.
Vollbild-Flows ohne Tab-Bar: Login, Scanner, Pattern erfassen, Arbeitsmodus.
**Profil-Einstieg:** Avatar oben rechts auf Home, Projekte und Patterns; bei Material steht dort die Suche.

Entfernt mit dem Lo-Fi-Look: Wollknäuel-Illustrationen (`app/scan/knaeuel.tsx`), Woll-Szene im Login, `app/scan/ui.tsx`
(ersetzt durch `app/ui/`).

## Lo-Fi in Figma (abgeglichen am 12.12.2026)

Seite «Lo-Fi - aktiv» entspricht der gebauten App; «Lo-Fi - frozen» ist der alte Stand und bleibt unverändert. Rechts neben
jedem Screen steht eine Spezifikation (Zweck, Elemente mit Ziel, Zustände und Regeln, Route). Farbige Markierungen:

| Farbe | Bedeutung |
| --- | --- |
| Orange «Soll – MVP weicht ab» | Der Lo-Fi zeigt das Ziel, die App kann es noch nicht (v. a. KI-Auslese, 02 und 03) |
| Violett «Später – noch nicht gebaut» | Apple/Google-Login; Konto: Name und E-Mail ändern, Mitteilungen, Datenschutz, Hilfe |
| Rot «Offene Frage» | Das Team muss entscheiden; gesammelt in «00 Übersicht» |
| Grün «Neu ergänzt» | Am 12.12.2026 dazugekommene Screens |

Ändert sich die App, den Screen und seine Spezifikation im selben Zug anpassen.
