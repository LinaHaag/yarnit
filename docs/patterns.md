# Patterns (Bibliothek, Detail, Erfassen)

Stand: 11.12.2026. Lo-Fi: «05 Patterns» und «02 Hinzufügen – Pattern erfassen». Gebaut in Etappe 2 (`feature/lofi-2-patterns`).

## Entscheide (11.12.2026)

- **Entdecken** zeigt Beispiel-Patterns (Tabelle `patterns` mit `user_id = null`, 6 Stück aus der Migration
  `0002_lofi_mvp.sql`). Die Quellen sind **Platzhalter** («Beispielquelle (Platzhalter)», example.com) und werden später
  durch echte Gratis-Patterns mit Erlaubnis ersetzt.
- **Keine Wishlist:** Herz = merken. Gemerkte sind markiert und lassen sich filtern. **Meine Patterns** = eigene
  (hochgeladene/erfasste) plus gemerkte.
- **Ordner** wählt man nicht beim Erfassen, sondern danach (Ordner-Icon im Detail, «Patterns hinzufügen» im Ordner).
- **Filter** wie im Lo-Fi: Herkunft, Technik, Objekt, Garndicke, Nadelgrösse, «Nur Alles da», Sortieren. Seit 16.12.2026
  hat jede Kategorie einen Chip «Alle» (Standard, aktiv); wer einen oder mehrere Werte wählt, schaltet «Alle» automatisch
  ab. Ist nichts mehr gewählt, gilt wieder «Alle». In der Adresse mit Komma, z. B. `?technik=stricken&dicke=3,4`. Alles steht in
  der Adresse (`/patterns?tab=meine&technik=haekeln…`), Logik in `lib/pattern-filter.ts` (getestet).
- **«Alles da»:** für jedes Garn des Patterns ein eigenes Garn gleicher Dicke, das reicht (oder Menge unbekannt), und
  eine eigene Nadel im Bereich. «Reicht / fehlen ~x g» nur, wenn das Pattern Meter nennt, immer als Schätzung.
- **Erfassen ohne KI** (beim Testen gibt es keinen Schlüssel):
  - **PDF:** wird hochgeladen (privater Bucket), der Text (`unpdf`) wird zur Anleitung. Eingescannte PDFs ohne Text →
    «nicht lesbar», das PDF bleibt als Original.
  - **Link:** YouTube → Beschreibung des Videos (aus der Watch-Seite) wird zur Anleitung, Link und Länge werden
    gespeichert. Andere Webseiten → sichtbarer Text der Seite. Verlinkte PDFs werden wie PDFs gelesen.
  - **Fotos** («Anleitung scannen»): Seiten werden nur angehängt, alles andere von Hand.
  - **Manuell erfassen:** leerer Editor.
  - Erkannt werden nur Technik (häkeln/stricken) und Nadelgrösse; alles andere prüft und ergänzt man im Schritt «Ergebnis».
  - Lange Texte lassen sich mit «An Leerzeilen in Abschnitte teilen» zerlegen.
- **Anleitung = Abschnitte** mit Titel, Text und optional Wiederholungen und Runden je Wiederholung (für den
  Rundenzähler im Projekt). Keine Grössen-Varianten (zu gross fürs MVP).

## Screens und Code

| Screen | Route | Datei |
| --- | --- | --- |
| Bibliothek (Entdecken / Meine Patterns, Ordner, Chips, Suche, Filter-Sheet, leerer Zustand) | `/patterns` | `app/patterns/page.tsx`, `teile.tsx`, `karte.tsx` |
| Pattern-Detail (Garn mit passenden eigenen Garnen, Nadeln mit «Hast du», Material, Original, Gut zu wissen, Anleitung, Herz, «Als Projekt starten», In Ordner speichern) | `/patterns/[id]` (`?neu=1` zeigt «Pattern gespeichert») | `app/patterns/[id]/page.tsx` |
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
- Mit KI-Schlüssel: Garn, Nadeln, Material und Abschnitte aus PDF/Fotos auslesen (siehe funktionen-machbarkeit.md).
- YouTube liest die Beschreibung aus der Watch-Seite; das kann brechen, wenn YouTube die Seite ändert (Alternative: YouTube Data API mit Schlüssel).
