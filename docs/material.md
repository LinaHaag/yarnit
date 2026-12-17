# Eigenes Material (Garn, Zubehör, Sammlungen)

Stand: 11.12.2026. Lo-Fi: Abschnitt «04 Material» (Version 7) und «Zubehör». Gebaut in Etappe 1 (`feature/lofi-1-grundlage-material`).

## Entscheide (mit dem Team, 11.12.2026)

- **Nur Listenansicht**, gruppiert nach **Nadelstärke** (Dünn < 3,75 mm, Mittel < 4,75, Eher dick < 5,75, Dick; Mitte
  von «von–bis»). Innerhalb der Gruppe nach Sorte (Marke + Name), darunter die Farben.
- **Menge:** immer die Gesamtmenge (Knäuel, Gramm, Meter). Garn, das in einem laufenden Projekt steckt, wird **nicht**
  abgezogen; man sieht es als «In Projekt verwendet» (reserviert). Erst beim Abschliessen eines Projekts fragt die App, ob
  sie die Garnmenge abziehen soll, mit einem Vorschlag (Etappe 3).
- **Sammlungen:** automatisch «Favoriten» (Herz im Garnprofil) und «In Projekt verwendet», dazu eigene Sammlungen
  (anlegen, umbenennen, löschen; Garn über «Zu Sammlung hinzufügen» im Garnprofil).
- **«Nachkaufen» und «Volle Knäuel / Angebrochen»:** für das MVP weggelassen.
- **Garn von Hand erfassen:** «Ohne Strichcode erfassen» im Scanner (`/scan?ohne=1`). Solches Garn landet nur im eigenen
  Material, nicht in der gemeinsamen Wolldatenbank.
- **Zubehör:** Kategorien Häkelnadeln, Stricknadeln, Rundstricknadeln (mit Seillänge), Nadelspiele, Seile, Sonstiges.
  - **Erfassen in zwei Schritten** (16.12.2026): zuerst Kategorie und Grössen (mehrere auf einmal; eine eigene Grösse
    kommt mit «Hinzufügen» oben als Chip dazu, das Fenster bleibt offen), dann «Weiter» zur Anzahl pro Grösse, dann
    «Speichern». Gleiche Nadeln, die man schon hat, zählen hoch.
  - **Rundstricknadeln** (seit 16.12.2026 mehrere auf einmal): Schalter **«Modular»** an = Seil abnehmbar, nur die
    Spitzen werden erfasst (mehrere Grössen wie bei Stricknadeln), die **Seile** separat (Kategorie «Seil»).
    «Modular» aus = fixe Rundstricknadel: **mehrere Grössen + eine Seillänge** oder **mehrere Seillängen + eine Grösse**
    (was man zuerst mehrfach wählt, schränkt das andere auf eins ein). Seillänge offen = trotzdem fixe Rundstricknadel.
    Andere Kombinationen erfasst man ein zweites Mal.
  - **Vorgabe für die Anzahl** (16.12.2026): Stricknadeln und modulare Rundstricknadeln 2 (gezählt werden einzelne
    Nadeln, 2 = ein Paar), Nadelspiel 5, alles andere 1 (`vorgabeAnzahl` in `app/material/zubehoer/teile.tsx`).
  - **Als Stricknadel gezählt:** Verlangt ein Pattern Stricknadeln, zählen auch Nadelspiele und nur **modulare**
    Rundstricknadeln (fixe nicht) («Hast du: 4 mm als Nadelspiel», auch für «Alles da»). Siehe `zaehltAls` in `lib/rechnen.ts`.
  - Datenbank: Spalte `tools.modular` und Kategorie `seil` aus `supabase/migrations/0003_zubehoer_modular_seile.sql`
    (im Supabase-SQL-Editor ausführen, ändert keine bestehenden Zeilen).
  «Sonstiges» ist zugleich «Eigenes»: freier Name, Foto, Anzahl, optional Varianten (Farben oder Grössen) mit eigener Anzahl.
  Gleiche Nadel (Kategorie, Grösse, Seillänge) nochmals erfassen zählt nur hoch.
- **Passt zu** (im Garnprofil): Garne aus eigenen und gemerkten Patterns und aus laufenden Projekten mit gleicher Garndicke.
  «Reicht» / «Fehlt ~x m» nur, wenn das Pattern Meter angibt; immer als Schätzung bezeichnet.
- **«Du hast»** bei der Nadelstärke kommt aus dem Zubehör (eigene Nadeln im Bereich der Banderole).

## Screens und Code

| Screen | Route | Datei |
| --- | --- | --- |
| Material – Garn (Kennzahlen, Sammlungen, Garne nach Nadelstärke, Suche auch nach Farbfamilie «blau» → «Light Blue» seit 17.12.2026, «+ Scannen», leerer Zustand) | `/material` (`?suche=1`, `?q=`) | `app/material/page.tsx`, `karten.tsx` |
| Sammlung | `/material/sammlung/[id]` (`favoriten`, `projekte` oder UUID) | `app/material/sammlung/[id]/page.tsx` |
| Garnprofil (Foto, Farbe wechseln, «+ Farbe», Menge ±, In Projekt verwendet, Fakten, Du hast, Sammlungen, Passt zu, Herz, Menü) | `/material/garn/[id]` | `app/material/garn/[id]/page.tsx` |
| Garn bearbeiten (gleiches Formular wie der Scanner) | `/material/garn/[id]/bearbeiten` | `…/bearbeiten/formular.tsx` |
| Zubehör – Übersicht mit Filter Alle / Häkeln / Stricken / Sonstiges | `/material/zubehoer` (`?f=`) | `app/material/zubehoer/page.tsx` |
| Zubehör – Kategorie mit Bearbeiten-Modus | `/material/zubehoer/[kategorie]` | `app/material/zubehoer/[kategorie]/page.tsx` |
| Zubehör – Sonstiges | `/material/zubehoer/sonstiges/[id]` | `app/material/zubehoer/sonstiges/[id]/page.tsx` |
| Sheets: Zubehör erfassen/bearbeiten, Material erfassen | – | `app/material/zubehoer/teile.tsx` |

Server-Aktionen: `app/aktionen/material.ts` (prüfen Login und Eingaben mit zod). Rechnen (Gruppen, Passt zu, Du hast):
`lib/rechnen.ts` mit Tests in `lib/rechnen.test.ts`. Daten lesen: `lib/daten.ts`.

## Daten (Supabase, Migration `supabase/migrations/0002_lofi_mvp.sql`)

`stash_yarns` (eigenes Garn: Angaben wie in der Wolldatenbank plus Knäuel, Färbepartie, Foto, Favorit, seit 17.12.2026
eigene **Notiz** `note`, Migration `0005_garn_notiz_beispiele.sql`), `collections`,
`collection_yarns`, `tools` (Zubehör). Jede Zeile gehört einer Person (`user_id`), Row Level Security lässt nur eigene
Zeilen zu. Fotos liegen im privaten Storage-Bucket `yarnit` im Ordner der Person (`<user_id>/garn/…`), angezeigt über
signierte Links (1 Stunde). Hochladen: `POST /api/upload` (Fotos im Browser auf 1600 px verkleinert, PDF bis 20 MB).
