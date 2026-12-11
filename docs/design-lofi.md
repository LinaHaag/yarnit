# Design: Lo-Fi im Code

Stand: 11.12.2026. Entscheid des Teams: **Die App sieht im Moment aus wie der Lo-Fi** (Figma «Yarn it!», Seite «Lo-Fi»),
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
