# Profil (Statistik, Grössentabelle, Konto)

Stand: 11.12.2026. Lo-Fi: «07 Profil». Gebaut in Etappe 4 (`feature/lofi-4-profil`).

## Entscheide (11.12.2026)

- **Einstieg:** Avatar oben rechts auf Home, Projekte und Patterns (`ProfilKnopf`). «Bearbeiten» und «Konto & Einstellungen» führen zu `/konto`.
- **Statistik aus echten Daten** (`lib/statistik.ts`, getestet):
  - *Verarbeitet* = Gramm, die beim Abschliessen von Projekten abgezogen wurden. Meter (und Fussballfelder à 105 m) nur, wo das Pattern Meter nennt, darum «rund».
  - *Vorrat* = Knäuel und Gramm im Material, Farben = Garne mit Bestand.
  - *Projekte* gestartet (seit erstem Projekt), abgeschlossen (Quote), gerade offen. Kein «pausiert».
  - *Am liebsten* = häufigste Garndicke (nach Knäueln), Technik (Anteil), Farbe (erstes Wort des Farbnamens), Hauptfaser.
  - Ohne Daten: freundlicher Leerzustand mit Link zum Scanner.
- **Grössentabelle** (`/profil/masse`): Standard-Masse Brust, Taille, Hüfte, Kopf, Arm, Fuss plus eigene Masse. Wert in cm direkt
  eintippen, speichert beim Verlassen des Felds. Nur für die Person selbst (kein Laden-Modus). Ein Standard-Mass wird erst mit dem
  ersten Wert als Zeile angelegt. Die Körper-Silhouette aus dem Lo-Fi ist bewusst weggelassen (Liste reicht für den Test).
- **Maschenproben** und **Laden-Modus** sind gestrichen.

## Code

| Teil | Datei |
| --- | --- |
| Profilseite | `app/profil/page.tsx` |
| Grössentabelle | `app/profil/masse/page.tsx`, `liste.tsx` |
| Server-Aktionen | `app/aktionen/profil.ts` (`massSpeichern`, `massLoeschen`) |
| Statistik | `lib/statistik.ts`, `lib/statistik.test.ts` |
| Konto (bestehend) | `app/(auth)/konto/` (zurück → `/profil`) |

Tabelle: `measurements` (Migration `0002_lofi_mvp.sql`).
