-- Etappe 4 der UX-Verbesserungen (Usability-Test vom 16.12.2026). Im Supabase-Dashboard im SQL-Editor ausführen.
-- Bis dahin speichert die App Garne weiter, nur ohne Notiz.

-- 1. Eigene Notiz pro Garn im Material («Rest von der Mütze», «für Opas Socken»; P2-03).
alter table public.stash_yarns add column if not exists note text check (note is null or length(note) <= 500);

-- 2. Beispiel-Patterns («Entdecken»): deutsche Abkürzungen statt sc/inc/dec, passend zur Anleitung aus 0004 (P1-05).
--    Ändert nur die Beispiele (user_id null), keine Projekte (die haben eigene Kopien).
update public.patterns set info = 'Grösse M (54–56 cm). Ein Square misst 9 × 9 cm. Abkürzungen: Lm = Luftmasche, Km = Kettmasche, Stb = Stäbchen, fM = feste Masche, M = Masche, R = Runde.', updated_at = now()
where id = '00000000-0000-4000-8000-000000000001' and user_id is null;

update public.patterns set info = 'Etwa 70 × 90 cm. Abkürzungen: Lm = Luftmasche, fM = feste Masche, Noppe = 5 Stäbchen zusammen abgemascht, R = Reihe, Rd = Runde.', updated_at = now()
where id = '00000000-0000-4000-8000-000000000003' and user_id is null;

update public.patterns set info = 'Etwa 12 cm. Abkürzungen: fM = feste Masche, Zun = Zunahme (2 fM in eine Masche), Abn = Abnahme (2 Maschen zusammen abmaschen), Rd = Runde.', updated_at = now()
where id = '00000000-0000-4000-8000-000000000006' and user_id is null;
