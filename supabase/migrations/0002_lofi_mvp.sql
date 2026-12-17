-- Yarnit Lo-Fi-MVP: eigenes Material, Zubehör, Patterns, Ordner, Projekte, Notizen, Masse, Fotos.
-- Im Supabase-Dashboard unter «SQL Editor» einmal ausführen (nach 0001_yarns.sql). Kann mehrmals laufen.
--
-- Zugriff: Die App spricht mit Supabase nur auf dem Server, mit der Sitzung der angemeldeten Person
-- (Publishable Key + Login-Cookie). Row Level Security sorgt dafür, dass jede Person nur ihre eigenen Zeilen sieht.
-- Ausnahme: Patterns ohne user_id sind Beispiel-Patterns für «Entdecken» und für alle Angemeldeten lesbar.

-- ── Eigenes Garn (Material → Garn). Eine Zeile pro Garn und Farbe. ──────────────────────────────────────
create table if not exists public.stash_yarns (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  barcode      text check (barcode is null or barcode ~ '^[0-9]{8,14}$'),
  brand        text not null default '',
  name         text not null,
  color_name   text,
  color_code   text,
  color_hex    text check (color_hex is null or color_hex ~* '^#[0-9a-f]{6}$'),
  weight_class smallint check (weight_class between 0 and 7),
  grams        numeric check (grams > 0),
  meters       numeric check (meters > 0),
  fiber        jsonb not null default '[]'::jsonb,
  needle_min   numeric,
  needle_max   numeric,
  skeins       numeric not null default 1 check (skeins >= 0),
  dye_lot      text,
  photo_path   text,
  favorite     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists stash_yarns_user on public.stash_yarns (user_id, lower(brand), lower(name));

-- Eigene Sammlungen («Sommer-Garne»). Favoriten und «In Projekt verwendet» rechnet die App selbst.
create table if not exists public.collections (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create table if not exists public.collection_yarns (
  collection_id  uuid not null references public.collections (id) on delete cascade,
  stash_yarn_id  uuid not null references public.stash_yarns (id) on delete cascade,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (collection_id, stash_yarn_id)
);

-- ── Zubehör (Material → Zubehör) ─────────────────────────────────────────────────────────────────────
-- Kategorien: haekelnadel, stricknadel, rundstricknadel, nadelspiel, sonstiges (eigenes Material).
create table if not exists public.tools (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category   text not null check (category in ('haekelnadel', 'stricknadel', 'rundstricknadel', 'nadelspiel', 'sonstiges')),
  name       text,                       -- nur «sonstiges»: z. B. Maschenmarkierer
  size_mm    numeric check (size_mm > 0), -- Nadeln
  cable_cm   integer check (cable_cm > 0), -- nur Rundstricknadeln
  count      integer not null default 1 check (count >= 0),
  variants   jsonb not null default '[]'::jsonb, -- nur «sonstiges»: [{ "name": "Rot", "count": 6 }]
  variant_kind text check (variant_kind in ('farben', 'groessen')), -- Art der Varianten (nur «sonstiges»)
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tools_user on public.tools (user_id, category);

-- ── Patterns ────────────────────────────────────────────────────────────────────────────────────────
-- user_id null = Beispiel-Pattern in «Entdecken». Garne, Nadeln, Material und Anleitung als JSON (Schema in lib/typen.ts).
create table if not exists public.patterns (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid default auth.uid() references auth.users (id) on delete cascade,
  title         text not null check (length(title) between 1 and 160),
  technique     text check (technique in ('haekeln', 'stricken')),
  object        text,
  description   text,
  image_path    text,
  source_kind   text not null default 'manuell' check (source_kind in ('manuell', 'pdf', 'fotos', 'link', 'video', 'katalog')),
  source_url    text,
  source_name   text,       -- z. B. Dateiname oder Name der Quelle
  source_file   text,       -- Pfad im Storage (PDF)
  source_photos jsonb not null default '[]'::jsonb, -- Pfade im Storage (fotografierte Seiten)
  source_meta   jsonb not null default '{}'::jsonb,  -- z. B. { "seiten": 6, "bytes": 2400000 }
  info          text,       -- «Gut zu wissen»: Grösse, Abkürzungen …
  yarns         jsonb not null default '[]'::jsonb,
  needles       jsonb,
  materials     jsonb not null default '[]'::jsonb,
  sections      jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists patterns_user on public.patterns (user_id, created_at desc);

create table if not exists public.pattern_likes (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pattern_id uuid not null references public.patterns (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, pattern_id)
);

create table if not exists public.folders (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create table if not exists public.folder_patterns (
  folder_id  uuid not null references public.folders (id) on delete cascade,
  pattern_id uuid not null references public.patterns (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (folder_id, pattern_id)
);

-- ── Projekte ────────────────────────────────────────────────────────────────────────────────────────
-- Anleitung (sections) wird beim Start aus dem Pattern kopiert und kann im Projekt frei bearbeitet werden.
-- state: Fortschritt pro Abschnitt { "<abschnitt-id>": { "done": true, "repeatsDone": 3, "round": 2 } }.
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pattern_id   uuid references public.patterns (id) on delete set null,
  name         text not null check (length(name) between 1 and 160),
  status       text not null default 'laufend' check (status in ('laufend', 'fertig')),
  technique    text check (technique in ('haekeln', 'stricken')),
  object       text,
  comment      text,
  image_path   text,
  source_kind  text,
  source_url   text,
  source_name  text,
  source_file  text,
  source_photos jsonb not null default '[]'::jsonb,
  source_meta  jsonb not null default '{}'::jsonb,
  info         text,
  yarns        jsonb not null default '[]'::jsonb,  -- [{ label, role, weightClass, grams, meters, stashYarnId, plannedGrams }]
  needles      jsonb,                               -- { type, min, max, chosenMm }
  materials    jsonb not null default '[]'::jsonb,
  sections     jsonb not null default '[]'::jsonb,
  state        jsonb not null default '{}'::jsonb,
  used_grams   numeric not null default 0,         -- beim Abschliessen vom Vorrat abgezogen (Statistik)
  finished_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists projects_user on public.projects (user_id, status, updated_at desc);

create table if not exists public.project_notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id  uuid not null references public.projects (id) on delete cascade,
  section_id  text,
  text        text not null default '',
  photo_path  text,
  created_at  timestamptz not null default now()
);
create index if not exists project_notes_project on public.project_notes (project_id, created_at);

-- ── Profil: Grössentabelle ──────────────────────────────────────────────────────────────────────────
create table if not exists public.measurements (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (length(name) between 1 and 40),
  value_cm   numeric check (value_cm > 0),
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

-- ── Row Level Security: jede Person nur ihre eigenen Zeilen ──────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['stash_yarns', 'collections', 'collection_yarns', 'tools', 'pattern_likes', 'folders',
                           'folder_patterns', 'projects', 'project_notes', 'measurements']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists eigene_zeilen on public.%I', t);
    execute format('create policy eigene_zeilen on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

alter table public.patterns enable row level security;
drop policy if exists patterns_lesen on public.patterns;
drop policy if exists patterns_schreiben on public.patterns;
create policy patterns_lesen on public.patterns for select to authenticated
  using (user_id is null or user_id = (select auth.uid()));
create policy patterns_schreiben on public.patterns for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.patterns to authenticated;
revoke all on public.patterns from anon;

-- Server-Schlüssel (service_role) darf die Tabellen verwalten, z. B. für die Beispiel-Patterns unten.
-- Nötig, weil neue Tabellen in diesem Projekt keine Standard-Rechte für service_role bekommen.
grant all on public.stash_yarns, public.collections, public.collection_yarns, public.tools, public.patterns,
  public.pattern_likes, public.folders, public.folder_patterns, public.projects, public.project_notes,
  public.measurements to service_role;

-- ── Fotos und PDFs: privater Storage-Bucket, Ordner pro Person (<user_id>/...) ────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('yarnit', 'yarnit', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;

drop policy if exists yarnit_eigene_dateien on storage.objects;
create policy yarnit_eigene_dateien on storage.objects for all to authenticated
  using (bucket_id = 'yarnit' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'yarnit' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ── Beispiel-Patterns für «Entdecken» (Platzhalter, Quellen folgen) ──────────────────────────────────
-- Feste IDs, damit das Skript mehrmals laufen kann. Inhalt bewusst als Beispiel markiert.
insert into public.patterns (id, user_id, title, technique, object, description, source_kind, source_url, source_name, info, yarns, needles, materials, sections)
values
(
  '00000000-0000-4000-8000-000000000001', null, 'Granny-Mütze', 'haekeln', 'Mütze',
  'Klassische Mütze aus sechs Granny-Squares, in Runden gehäkelt. Ideal für Reste in zwei Farben. Grösse M (54–56 cm).',
  'katalog', 'https://example.com/platzhalter/granny-muetze', 'Beispielquelle (Platzhalter)',
  'Grösse M (54–56 cm). Ein Square misst 9 × 9 cm. Abkürzungen: Lm = Luftmasche, Km = Kettmasche, Stb = Stäbchen, fM = feste Masche, M = Masche, R = Runde.',
  '[{"id":"a","label":"Garn A","role":"Hauptfarbe","weightClass":3,"grams":100,"meters":250},
    {"id":"b","label":"Garn B","role":"Kontrastfarbe","weightClass":3,"grams":50,"meters":125}]',
  '{"type":"haekelnadel","min":3.5,"max":4.5}',
  '[{"name":"Stopfnadel","count":1},{"name":"Schere","count":1},{"name":"Maschenmarkierer","count":4}]',
  '[{"id":"s1","title":"Granny-Square R1","text":"Magic Ring, ch 3, 2 dc, (ch 2, 3 dc) × 3, ch 2, sl st in die 3. ch (12 M).","repeats":6,"repeatLabel":"Square","rounds":1},
    {"id":"s2","title":"Granny-Square R2","text":"sl st in den Bogen, ch 3, (2 dc, ch 2, 3 dc) in den Bogen, ch 1, (3 dc, ch 2, 3 dc) in jeden Bogen, ch 1, sl st (24 M).","repeats":6,"repeatLabel":"Square","rounds":1},
    {"id":"s3","title":"Granny-Square R3","text":"Wechsel zu Garn B. Wie R2, je 3 dc in die Seitenbögen (36 M).","repeats":6,"repeatLabel":"Square","rounds":1},
    {"id":"s4","title":"Zusammensetzen","text":"4 Squares zum Ring, 2 als Krone. Mit sc zusammenhäkeln."},
    {"id":"s5","title":"Krempe","text":"6 Runden sc rundherum, Fäden vernähen.","rounds":6}]'
),
(
  '00000000-0000-4000-8000-000000000002', null, 'Zopf-Stirnband', 'stricken', 'Accessoire',
  'Breites Stirnband mit einem Zopf in der Mitte, quer gestrickt und am Ende zusammengenäht.',
  'katalog', 'https://example.com/platzhalter/zopf-stirnband', 'Beispielquelle (Platzhalter)',
  'Kopfumfang 54–58 cm. Abkürzungen: M = Masche, re = rechts, li = links, Z6 = Zopf über 6 Maschen.',
  '[{"id":"a","label":"Garn A","role":"Hauptfarbe","weightClass":4,"grams":80,"meters":140}]',
  '{"type":"stricknadel","min":5,"max":5}',
  '[{"name":"Zopfnadel","count":1},{"name":"Stopfnadel","count":1}]',
  '[{"id":"s1","title":"Anschlag","text":"22 M anschlagen, 4 R kraus rechts stricken.","rounds":4},
    {"id":"s2","title":"Zopfmuster","text":"Rand, 6 re, 2 li, 6 M Zopf, 2 li, 6 re, Rand. Jede 8. R den Zopf kreuzen. Mustersatz wiederholen.","repeats":14,"repeatLabel":"Mustersatz","rounds":8},
    {"id":"s3","title":"Abschluss","text":"4 R kraus rechts, abketten, Enden zusammennähen."}]'
),
(
  '00000000-0000-4000-8000-000000000003', null, 'Bobble-Decke', 'haekeln', 'Decke',
  'Babydecke mit Noppen-Reihen, aus dickem Baumwollgarn. Etwa 70 × 90 cm.',
  'katalog', 'https://example.com/platzhalter/bobble-decke', 'Beispielquelle (Platzhalter)',
  'Etwa 70 × 90 cm. Abkürzungen: Lm = Luftmasche, fM = feste Masche, Noppe = 5 Stäbchen zusammen abgemascht, R = Reihe, Rd = Runde.',
  '[{"id":"a","label":"Garn A","role":"Hauptfarbe","weightClass":4,"grams":600,"meters":1100}]',
  '{"type":"haekelnadel","min":5,"max":5.5}',
  '[{"name":"Stopfnadel","count":1}]',
  '[{"id":"s1","title":"Luftmaschenkette","text":"121 ch anschlagen, 1 R sc."},
    {"id":"s2","title":"Noppen-Muster","text":"R1: 1 sc, (1 bob, 3 sc) bis Reihenende. R2–R4: sc. Diese 4 Reihen wiederholen.","repeats":30,"repeatLabel":"Mustersatz","rounds":4},
    {"id":"s3","title":"Rand","text":"3 Runden sc rundherum, in den Ecken je 3 sc in eine M.","rounds":3}]'
),
(
  '00000000-0000-4000-8000-000000000004', null, 'Einfacher Loop', 'stricken', 'Schal',
  'Weicher Loop in Rippen, in Runden gestrickt. Gutes erstes Projekt.',
  'video', 'https://www.youtube.com/watch?v=platzhalter', 'Beispielvideo (Platzhalter)',
  'Umfang 120 cm, Höhe 25 cm. Abkürzungen: re = rechts, li = links.',
  '[{"id":"a","label":"Garn A","role":"Hauptfarbe","weightClass":5,"grams":200,"meters":280}]',
  '{"type":"rundstricknadel","min":6,"max":7}',
  '[{"name":"Stopfnadel","count":1}]',
  '[{"id":"s1","title":"Anschlag","text":"132 M auf die Rundstricknadel anschlagen, zur Runde schliessen."},
    {"id":"s2","title":"Rippen","text":"2 re, 2 li im Wechsel stricken, bis der Loop 25 cm hoch ist.","rounds":60},
    {"id":"s3","title":"Abketten","text":"Locker im Muster abketten, Fäden vernähen."}]'
),
(
  '00000000-0000-4000-8000-000000000005', null, 'Socken Basic', 'stricken', 'Socken',
  'Grundsocke mit Bumerangferse, von der Spitze zum Bündchen oder klassisch von oben.',
  'katalog', 'https://example.com/platzhalter/socken-basic', 'Beispielquelle (Platzhalter)',
  'Schuhgrösse 38/39. Abkürzungen: M = Masche, re = rechts, li = links, zus = zusammenstricken.',
  '[{"id":"a","label":"Garn A","role":"Hauptfarbe","weightClass":1,"grams":100,"meters":420}]',
  '{"type":"nadelspiel","min":2.5,"max":2.5}',
  '[{"name":"Maschenmarkierer","count":2},{"name":"Stopfnadel","count":1}]',
  '[{"id":"s1","title":"Bündchen","text":"60 M anschlagen, 2 re, 2 li für 15 Runden.","repeats":2,"repeatLabel":"Socke","rounds":15},
    {"id":"s2","title":"Schaft","text":"Glatt rechts 40 Runden.","repeats":2,"repeatLabel":"Socke","rounds":40},
    {"id":"s3","title":"Bumerangferse","text":"Über 30 M mit verkürzten Reihen arbeiten.","repeats":2,"repeatLabel":"Socke"},
    {"id":"s4","title":"Fuss und Spitze","text":"Glatt rechts bis 5 cm vor Fussende, dann Bandspitze abnehmen.","repeats":2,"repeatLabel":"Socke"}]'
),
(
  '00000000-0000-4000-8000-000000000006', null, 'Amigurumi-Wal', 'haekeln', 'Amigurumi',
  'Kleiner Wal in Spiralrunden, etwa 12 cm lang. Für Reste aus Baumwolle.',
  'katalog', 'https://example.com/platzhalter/amigurumi-wal', 'Beispielquelle (Platzhalter)',
  'Etwa 12 cm. Abkürzungen: fM = feste Masche, Zun = Zunahme (2 fM in eine Masche), Abn = Abnahme (2 Maschen zusammen abmaschen), Rd = Runde.',
  '[{"id":"a","label":"Garn A","role":"Körper","weightClass":3,"grams":40,"meters":90},
    {"id":"b","label":"Garn B","role":"Bauch","weightClass":3,"grams":10,"meters":25}]',
  '{"type":"haekelnadel","min":3,"max":3}',
  '[{"name":"Füllwatte","count":1},{"name":"Sicherheitsaugen","count":2},{"name":"Maschenmarkierer","count":1}]',
  '[{"id":"s1","title":"Körper","text":"Magic Ring mit 6 sc, in jeder Runde 6 Zunahmen bis 42 M.","rounds":7},
    {"id":"s2","title":"Mitte","text":"Ohne Zunahme 12 Runden sc.","rounds":12},
    {"id":"s3","title":"Schwanzflosse","text":"Zwei Flossen häkeln und annähen.","repeats":2,"repeatLabel":"Flosse"}]'
)
on conflict (id) do update set
  title = excluded.title, technique = excluded.technique, object = excluded.object, description = excluded.description,
  source_kind = excluded.source_kind, source_url = excluded.source_url, source_name = excluded.source_name, info = excluded.info,
  yarns = excluded.yarns, needles = excluded.needles, materials = excluded.materials, sections = excluded.sections,
  updated_at = now();
