-- Wolldatenbank von Yarnit. Im Supabase-Dashboard unter «SQL Editor» einmal ausführen.
-- Zugriff nur über unseren Server (Secret Key). RLS ist an und es gibt keine Policies:
-- mit dem öffentlichen Schlüssel (anon/publishable) kann niemand lesen oder schreiben.

create table if not exists public.yarns (
  barcode      text primary key check (barcode ~ '^[0-9]{8,14}$'),
  brand        text not null,
  name         text not null,
  color_name   text,
  color_code   text,
  weight_class smallint check (weight_class between 0 and 7),
  grams        numeric check (grams > 0),
  meters       numeric check (meters > 0),
  fiber        jsonb not null default '[]'::jsonb,
  needle_min   numeric,
  needle_max   numeric,
  color_hex    text check (color_hex ~* '^#[0-9a-f]{6}$'),
  source       text not null check (source in ('label-photo', 'startbestand')),
  source_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists yarns_brand_name on public.yarns (lower(brand), lower(name));

-- Verlauf: jede Korrektur über «Angaben bearbeiten», mit dem Stand davor und danach.
create table if not exists public.yarn_changes (
  id         bigint generated always as identity primary key,
  barcode    text not null references public.yarns (barcode) on delete cascade,
  changed_at timestamptz not null default now(),
  before     jsonb not null,
  after      jsonb not null
);

create index if not exists yarn_changes_barcode on public.yarn_changes (barcode, changed_at desc);

alter table public.yarns enable row level security;
alter table public.yarn_changes enable row level security;

-- Nur unser Server (service_role = Secret Key) darf über die Data API zugreifen, der Browser nicht.
revoke all on public.yarns, public.yarn_changes from anon, authenticated;
grant select, insert, update on public.yarns to service_role;
grant select, insert on public.yarn_changes to service_role;
