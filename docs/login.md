# Login

Stand: 11.12.2026. Anmelden in Yarnit. Im Code gebaut (siehe «Umsetzung»), Ende-zu-Ende-Test mit Supabase steht noch aus.

**Entscheidung (11.12.2026): Variante A – E-Mail & Passwort**, dazu Apple / Google. Umsetzung über Supabase Auth.
**Entscheidung (11.12.2026): keine Zwei-Faktor-Anmeldung (2FA).** Wird nicht verlangt.
Variante B (Anmeldelink per E-Mail) ist verworfen.

## Lo-Fi in Figma

Figma-Datei «Yarn it!», Seite «Lo-Fi», Abschnitt **10 · Login** (in der Übersicht unter «Bereiche» eingetragen).
Gleicher Stil wie die anderen Lo-Fi-Screens: Phone 390 px, graue Bibliothekskomponenten (Button, Top-Bar,
Annotation), Notiz mit Idee / Stärke / Risiko rechts. Vollbild-Flow, also **ohne Tab-Bar**.

### Reihe «Anmelden»

| Screen | Inhalt |
|---|---|
| Variante A – E-Mail & Passwort | **Gewählt.** Logo, E-Mail, Passwort (mit «Zeigen»), «Passwort vergessen?», «Anmelden», oder Apple / Google, unten «Noch kein Konto? Registrieren» |
| Zustand – Fehler (zu A) | Eingaben bleiben stehen, Passwortfeld markiert, Meldung «E-Mail oder Passwort stimmt nicht». Sagt absichtlich nicht, ob die E-Mail existiert. |
| Variante B – Anmeldelink per E-Mail | Verworfen, steht nur zum Vergleich da. |
| Zustand – Link gesendet (zu B) | Verworfen, steht nur zum Vergleich da. |

### Reihe «Registrieren & Passwort zurücksetzen» (zu Variante A)

| Screen | Inhalt |
|---|---|
| Flow – Registrieren | Aus «Registrieren». Name, E-Mail, Passwort (Hinweis «Mindestens 8 Zeichen»), «Konto erstellen», oder Apple / Google, Nutzungsbedingungen, «Schon ein Konto? Anmelden». Maschenproben und Masse kommen später im Profil. |
| Flow – Passwort vergessen | Aus «Passwort vergessen?». E-Mail (vorausgefüllt aus dem Login), «Link senden», «Zurück zur Anmeldung». |
| Zustand – Link gesendet | «Schau in dein Postfach», «Mail-App öffnen», «Erneut senden» mit Countdown, Spam-Hinweis. Text immer gleich, auch wenn es kein Konto gibt. |
| Flow – Neues Passwort festlegen | Öffnet sich über den Link aus der Mail. Neues Passwort, wiederholen, Regel wird abgehakt, «Passwort speichern» → angemeldet auf Home. |

### Konto im Profil (Abschnitt «08 · Profil», Reihe «Konto»)

Erreichbar über «···» oben rechts im Profil.

| Screen | Inhalt |
|---|---|
| Konto & Einstellungen | Avatar, Name, E-Mail. Liste «Konto» (Name, E-Mail, Passwort ändern, Verbunden mit) und «App» (Mitteilungen, Datenschutz, Hilfe & Feedback). Unten «Abmelden» und «Konto löschen». Tab-Bar ohne aktiven Tab. |
| Zustand – Abmelden bestätigen | Bottom-Sheet: «Garn, Projekte und Patterns bleiben gespeichert», «Abmelden» / «Abbrechen». Danach Login. |
| Flow – Passwort ändern | Aktuelles Passwort, neues Passwort zweimal, Regel, «Passwort speichern». Bei Konten nur mit Apple / Google ausblenden. |
| Flow – Konto löschen | Warnung, Liste was gelöscht wird, Passwort zur Bestätigung, «Konto endgültig löschen». |

## Umsetzung

| Teil | Datei | Was |
|---|---|---|
| Supabase-Client | `lib/supabase-auth.ts` | Sitzung in Cookies über `@supabase/ssr`. Braucht `SUPABASE_URL` und `SUPABASE_PUBLISHABLE_KEY` (nur Server). Der Secret Key wird nur für «Konto löschen» gebraucht. |
| Proxy | `proxy.ts` | Next 16 nennt Middleware jetzt `proxy.ts`. Frischt die Sitzung auf, `/konto` nur angemeldet. |
| Aktionen | `app/(auth)/actions.ts` | Server Actions: anmelden, registrieren, Passwort vergessen / neu / ändern, Apple / Google, abmelden, Konto löschen. |
| Seiten | `app/(auth)/…` | `/login`, `/registrieren`, `/passwort-vergessen`, `/passwort-neu`, `/konto`, `/konto/passwort`, `/konto/loeschen` |
| Rückkehr | `app/auth/callback/route.ts` | Mail-Links und Apple / Google: Code gegen Sitzung tauschen, dann weiter. |
| Login-Pflicht | `proxy.ts`, `lib/daten.ts` (`sitzung`), `lib/supabase-auth.ts` (`apiPerson`) | Seit Etappe 1: Ohne Anmeldung leitet jede Seite ausser Login, Registrieren, Passwort vergessen und `/auth/callback` auf `/login` um. Die API-Routen antworten mit 401. |

**Seit Etappe 1 im Lo-Fi-Look** ([design-lofi.md](design-lofi.md)): grauer Kreis mit Garn-Icon statt Woll-Szene, schwarze Knöpfe. Der folgende Absatz beschreibt den früheren Look und bleibt als Verlauf stehen. Konto löschen entfernt jetzt auch alle eigenen Daten und Dateien (Material, Projekte, Patterns, Fotos).

Früher: Look «Hell & Klar» mit den Bausteinen aus `app/scan/ui.tsx` (Türkis-Button, Felder, Bottom-Sheet).
**Woll-Szene auf Anmelden und Registrieren (11.12.2026):** `app/(auth)/login-kopf.tsx` statt einzelnem Knäuel: Pastell-Fläche mit vier
Wollknäueln in den Markenfarben (Türkis, Pink, Gelb, Lila) und gehäkeltem Rand (Picots) als Übergang zum weissen
Formular. Die Knäuel sind im Sticker-Stil gezeichnet (`app/scan/knaeuel.tsx`, nach einer Vorlage von Lara
vom 11.12.2026): dunkle Umrandung, Stränge in zwei Tönen der Farbe, Band quer darüber, loser Faden, beim grossen
Knäuel zwei Stricknadeln. Eigene Zeichnung, keine Kopie der Vorlage. Seit 11.12.2026 ist das
das einzige `Knaeuel` der App (Startseite, Scanner, Login, Registrieren); das alte schlichte Knäuel ist entfernt. Die Knäuel schweben leicht (`.knaeuel-schweben` in `app/globals.css`, aus bei «Bewegung reduzieren»).
Rein dekorativ (`aria-hidden`); Felder, Knöpfe, Texte und Reihenfolge sind unverändert, auf dem Handy (375 × 812) passt
weiterhin alles bis «Registrieren» auf einen Bildschirm. Pastell nur im Kopf, weil er Wolle zeigt (Regel aus «Hell & Klar»).
Registrieren nutzt die kompakte Fassung (`<AuthSeite szene>`, 120 px): Die Kopfzeile (Zurück, «Konto erstellen») liegt
über der Szene, damit Platz gespart wird. Auf dem Handy bleiben «Konto erstellen», Apple und Google sichtbar; der
Hinweis zu den Nutzungsbedingungen und «Schon ein Konto? Anmelden» brauchen etwa 60 px Scrollen (vorher fast null).
Zurück zum Login geht auch über den Pfeil oben.
Seit Etappe 1 ist auch der Scanner hinter dem Login.

**Sicherheit (Stand 11.12.2026):**
- Passwörter nur als bcrypt-Hash bei Supabase; Secret Key nur auf dem Server (`server-only`), `.env*` nicht in Git.
- Anmelde-Cookies `HttpOnly`, `SameSite=Lax`, in Produktion `Secure` (`lib/auth-cookies.ts`).
- Server Actions mit eingebautem CSRF-Schutz von Next.js; Sitzung wird mit `getUser()` bei Supabase geprüft.
- Keine Meldung verrät, ob eine E-Mail registriert ist (Anmelden, Registrieren, Passwort vergessen).
- Passwort ändern und Konto löschen verlangen das Passwort; Konten nur mit Apple / Google bestätigen mit «LÖSCHEN».
- Sicherheits-Header in `next.config.ts`: HSTS, `frame-ancestors 'none'` / `X-Frame-Options`, `nosniff`, Referrer-Policy, Kamera nur für Yarnit. Eine strenge Script-CSP (mit Nonces) fehlt noch, sie muss mit dem Scanner getestet werden.

**Einrichten in Supabase:**
- Publishable Key in `.env.local` eintragen (`SUPABASE_PUBLISHABLE_KEY`).
- Authentication → URL Configuration: Site URL und Redirect URL `http://localhost:3000/auth/callback` (später die echte Adresse) eintragen.
- Apple und Google unter Authentication → Providers aktivieren, sonst zeigen diese Knöpfe einen Fehler.

## Zugang nur fürs Team (16.12.2026, Branch `feature/katalog-bilder`)

`ERLAUBTE_EMAILS` (in `.env.local` und in Vercel, nie in Git) begrenzt Yarnit auf bestimmte Adressen (`lib/zugang.ts`).
Anmelden und Registrieren lehnen andere Adressen ab («Yarnit ist im Moment nur für unser Team offen.»), `aktuellePerson()`
behandelt sie wie nicht angemeldet (gilt damit auch für API und Server-Aktionen), `proxy.ts` schickt sie mit
`?fehler=zugang` zum Login (auch nach Apple/Google). Leer = keine Beschränkung. Zusätzlich in Supabase
«Allow new users to sign up» ausschalten.

## Offen

- Datenschutzerklärung und Nutzungsbedingungen fehlen, «Registrieren» verweist aber darauf. Vor einem grösseren Test klären.
- Zustand «Link abgelaufen» beim Zurücksetzen (mit «Neuen Link senden») ist noch nicht gezeichnet.
- Konto löschen: sofort endgültig oder mit Frist zum Wiederherstellen? Export vorher anbieten?
- Einstieg ins Konto über «···» oder ein Zahnrad?
- Passwortregel: reichen 8 Zeichen?
- Für eine iOS-App prüfen: Der App Store verlangt bei Social Logins (z. B. Google) eine datenschutzfreundliche Alternative wie «Mit Apple anmelden».
- Schutz vor Missbrauch: Supabase begrenzt pro IP, sieht aber nur die IP unseres Servers – alle teilen sich das Limit. Eigenes Rate Limit oder CAPTCHA (Turnstile / hCaptcha) vor dem Live-Gang.
- In Supabase einschalten: E-Mail-Bestätigung, Schutz vor geleakten Passwörtern, eigener SMTP-Versand (SPF / DKIM).
- Neue Tabellen mit eigenen Daten (Projekte, Garn pro Person) nur mit Row Level Security auf `auth.uid()`.
- Später: strenge Script-CSP, externer Sicherheitstest.
- Der Link aus der Mail muss zurück in die App führen (Deep Link).
- Login ist Voraussetzung, damit beim Scanner nicht mehr jede:r Garnangaben ändern kann (siehe [scanner.md](scanner.md), «Offen»).
