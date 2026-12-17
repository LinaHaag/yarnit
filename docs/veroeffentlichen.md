# Veröffentlichen (Test-Link auf Vercel)

Stand: 11.12.2026.

- **Link zum Testen:** https://yarnit-eight.vercel.app (Vercel-Projekt `yarnit` im Konto von Lina, Hobby-Plan).
  Öffentlich erreichbar; ohne Login sieht man nur Anmelden / Registrieren. Auf dem Handy über «Zum Home-Bildschirm» wie
  eine App nutzbar. Kamera-Scanner geht, weil https.
- **Daten:** dieselbe Supabase-Datenbank wie lokal (`mhiqkxhlslolsdhhloum`). Jede Person sieht dank RLS nur ihre eigenen
  Daten; die Beispiel-Patterns sehen alle.
- **Schlüssel** liegen nur in Vercel (Production): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`
  (sensitiv). Kein `ANTHROPIC_API_KEY`: Banderole mit KI auslesen ist im Test aus, Strichcode und «Ohne Strichcode
  erfassen» gehen.
- **Neu veröffentlichen: automatisch** (seit 17.12.2026). Das Vercel-Projekt ist mit `LinaHaag/yarnit` verbunden
  (Vercel-App auf GitHub nur für dieses Repo installiert, Production Branch `main`). Jeder Push oder Merge nach `main`
  wird nach ca. einer Minute auf https://yarnit-eight.vercel.app veröffentlicht. `npx vercel deploy --prod` braucht es
  nicht mehr (geht aber weiterhin und lädt dann den lokalen Stand hoch).
- **Vorschau pro Pull Request:** Vercel baut jeden Branch und schreibt die Vorschau-Adresse in den PR. Die Schlüssel
  liegen aber nur in Production, darum funktionieren Login und Daten in der Vorschau nicht. Wer das will, muss die
  Supabase-Schlüssel auch für «Preview» eintragen und die Vorschau-Adressen in Supabase als Redirect URL erlauben
  (Entscheid offen).

## Supabase-Einstellungen für den Link

Unter Authentication → URL Configuration muss bei **Redirect URLs** `https://yarnit-eight.vercel.app/**` stehen
(und `http://localhost:3000/**` für die Entwicklung). Die App schickt bei Registrieren, Passwort vergessen und
Apple/Google ihre eigene Adresse als Rücksprung mit (`appUrl()` in `lib/supabase-auth.ts`); fehlt sie in der Liste,
landen die Links aus den Mails auf der Site URL (`http://localhost:3000`). E-Mail-Bestätigung ist eingeschaltet.

**Erledigt (16.12.2026):** Site URL ist `https://yarnit-eight.vercel.app`, Redirect URLs sind
`https://yarnit-eight.vercel.app/**` und `http://localhost:3000/**`. Lina ist jetzt Administrator im Supabase-Team.