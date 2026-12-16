-- Yarnit: modulare Rundstricknadeln und Seile im Zubehör (16.12.2026).
-- Im Supabase-Dashboard unter «SQL Editor» einmal ausführen (nach 0002_lofi_mvp.sql). Kann mehrmals laufen.
-- Ändert keine bestehenden Zeilen: neue Spalte mit Standardwert, Kategorie-Liste um «seil» erweitert.

-- Rundstricknadel mit abnehmbarem Seil (nur die Spitzen). Zählt auch als normale Stricknadel.
alter table public.tools add column if not exists modular boolean not null default false;

-- Seile für modulare Rundstricknadeln: Kategorie «seil», Länge in cable_cm, ohne Nadelgrösse.
alter table public.tools drop constraint if exists tools_category_check;
alter table public.tools add constraint tools_category_check
  check (category in ('haekelnadel', 'stricknadel', 'rundstricknadel', 'nadelspiel', 'seil', 'sonstiges'));
