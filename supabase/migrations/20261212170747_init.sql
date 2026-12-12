-- Résidence Tabara — schéma initial
-- Dates de séjour : intervalles semi-ouverts [start, end) en type date.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type unit_kind as enum ('room', 'bundle');
create type rate_period as enum ('night', 'week', 'month');
create type booking_status as enum ('pending_payment', 'confirmed', 'cancelled', 'expired');
create type calendar_source as enum ('airbnb', 'booking', 'abritel', 'other');

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
create table admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Propriétés et unités
-- ---------------------------------------------------------------------------
create table properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  city text not null,
  address text,
  postal_code text,
  country_code text not null default 'SN',
  lat double precision,
  lng double precision,
  whatsapp text,
  email text,
  check_in_from time,
  check_in_until time,
  check_out_from time,
  check_out_until time,
  -- { "fr": { "tagline", "description", "rules" }, "en": { ... } }
  content jsonb not null default '{}'::jsonb,
  amenities text[] not null default '{}',
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger properties_updated_at before update on properties
  for each row execute function set_updated_at();

create table units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  kind unit_kind not null,
  name jsonb not null,               -- { "fr": "...", "en": "..." }
  description jsonb not null default '{}'::jsonb,
  bed_info jsonb not null default '{}'::jsonb,
  max_guests int not null default 2 check (max_guests > 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  ical_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, slug)
);
create index units_property_idx on units (property_id);
create trigger units_updated_at before update on units
  for each row execute function set_updated_at();

-- Un ensemble (bundle) est composé de chambres (room) de la même propriété.
create table unit_combinations (
  bundle_id uuid not null references units (id) on delete cascade,
  room_id uuid not null references units (id) on delete cascade,
  primary key (bundle_id, room_id),
  check (bundle_id <> room_id)
);

create or replace function check_unit_combination() returns trigger
language plpgsql set search_path = public as $$
declare
  b units%rowtype;
  r units%rowtype;
begin
  select * into b from units where id = new.bundle_id;
  select * into r from units where id = new.room_id;
  if b.kind <> 'bundle' then raise exception 'bundle_id doit être une unité de type bundle'; end if;
  if r.kind <> 'room' then raise exception 'room_id doit être une unité de type room'; end if;
  if b.property_id <> r.property_id then raise exception 'bundle et room doivent appartenir à la même propriété'; end if;
  return new;
end $$;
create trigger unit_combinations_check before insert or update on unit_combinations
  for each row execute function check_unit_combination();

-- Chambres physiques couvertes par une unité (une chambre se couvre elle-même).
create or replace function unit_rooms(p_unit_id uuid) returns setof uuid
language sql stable set search_path = public as $$
  select id from units where id = p_unit_id and kind = 'room'
  union
  select room_id from unit_combinations where bundle_id = p_unit_id;
$$;

-- Unités en conflit avec p_unit_id (partagent au moins une chambre), elle-même incluse.
create or replace function conflicting_units(p_unit_id uuid) returns setof uuid
language sql stable set search_path = public as $$
  select distinct u.id
  from units u
  where u.id = p_unit_id
     or exists (
       select 1 from unit_rooms(u.id) ur
       where ur in (select unit_rooms(p_unit_id))
     );
$$;

-- ---------------------------------------------------------------------------
-- Tarifs
-- ---------------------------------------------------------------------------
create table rates (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units (id) on delete cascade,
  label text,
  amount int not null check (amount > 0),         -- FCFA (XOF), entier
  period rate_period not null default 'night',
  min_nights int not null default 1 check (min_nights >= 1),
  max_nights int check (max_nights is null or max_nights >= min_nights),
  valid_from date,
  valid_to date,                                   -- inclusive
  priority int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (valid_to is null or valid_from is null or valid_to >= valid_from)
);
create index rates_unit_idx on rates (unit_id);
create trigger rates_updated_at before update on rates
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Réservations
-- ---------------------------------------------------------------------------
create table bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  access_token text not null default encode(extensions.gen_random_bytes(16), 'hex'),
  property_id uuid not null references properties (id),
  unit_id uuid not null references units (id),
  check_in date not null,
  check_out date not null,
  nights int generated always as (check_out - check_in) stored,
  guests int not null check (guests > 0),
  guest_name text not null,
  guest_email text not null,
  guest_phone text not null,
  message text,
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  status booking_status not null default 'pending_payment',
  total_amount int not null check (total_amount >= 0),
  currency text not null default 'XOF',
  price_breakdown jsonb not null default '{}'::jsonb,
  payment_method text not null default 'bank_transfer',
  expires_at timestamptz,
  paid_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (check_out > check_in)
);
create index bookings_unit_dates_idx on bookings (unit_id, check_in, check_out);
create index bookings_status_idx on bookings (status);
create trigger bookings_updated_at before update on bookings
  for each row execute function set_updated_at();

-- Blocages manuels
create table blocks (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  check (end_date > start_date)
);
create index blocks_unit_dates_idx on blocks (unit_id, start_date, end_date);

-- ---------------------------------------------------------------------------
-- Calendriers externes (iCal) — uniquement des URLs, jamais de mots de passe
-- ---------------------------------------------------------------------------
create table external_calendars (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units (id) on delete cascade,
  source calendar_source not null,
  url text not null check (url ~ '^https?://'),
  is_active boolean not null default true,
  last_synced_at timestamptz,
  last_status text,
  last_error text,
  created_at timestamptz not null default now(),
  unique (unit_id, url)
);

create table external_events (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references external_calendars (id) on delete cascade,
  unit_id uuid not null references units (id) on delete cascade,
  uid text not null,
  start_date date not null,
  end_date date not null,
  summary text,
  updated_at timestamptz not null default now(),
  unique (calendar_id, uid),
  check (end_date > start_date)
);
create index external_events_unit_dates_idx on external_events (unit_id, start_date, end_date);

-- ---------------------------------------------------------------------------
-- Médias et réglages
-- ---------------------------------------------------------------------------
create table media (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  unit_id uuid references units (id) on delete set null,
  storage_path text not null,
  alt jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index media_property_idx on media (property_id, sort_order);

create table site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger site_settings_updated_at before update on site_settings
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Occupation et création de réservation
-- ---------------------------------------------------------------------------

-- Occupation sans données personnelles, pour le calendrier public.
create or replace function public_occupancy(p_property_id uuid, p_from date, p_to date)
returns table (unit_id uuid, start_date date, end_date date)
language sql stable security definer set search_path = public as $$
  select b.unit_id, b.check_in, b.check_out
  from bookings b
  where b.property_id = p_property_id
    and b.check_in < p_to and b.check_out > p_from
    and (b.status = 'confirmed'
         or (b.status = 'pending_payment' and (b.expires_at is null or b.expires_at > now())))
  union all
  select bl.unit_id, bl.start_date, bl.end_date
  from blocks bl join units u on u.id = bl.unit_id
  where u.property_id = p_property_id and bl.start_date < p_to and bl.end_date > p_from
  union all
  select e.unit_id, e.start_date, e.end_date
  from external_events e
  join external_calendars c on c.id = e.calendar_id and c.is_active
  join units u on u.id = e.unit_id
  where u.property_id = p_property_id and e.start_date < p_to and e.end_date > p_from;
$$;

-- Vrai si l'unité est libre sur [p_from, p_to) en tenant compte des combinaisons.
create or replace function is_unit_available(p_unit_id uuid, p_from date, p_to date, p_ignore_booking uuid default null)
returns boolean
language sql stable security definer set search_path = public as $$
  with c as (select conflicting_units(p_unit_id) as id)
  select not exists (
    select 1 from bookings b
    where b.unit_id in (select id from c)
      and (p_ignore_booking is null or b.id <> p_ignore_booking)
      and b.check_in < p_to and b.check_out > p_from
      and (b.status = 'confirmed'
           or (b.status = 'pending_payment' and (b.expires_at is null or b.expires_at > now())))
  ) and not exists (
    select 1 from blocks bl
    where bl.unit_id in (select id from c) and bl.start_date < p_to and bl.end_date > p_from
  ) and not exists (
    select 1 from external_events e
    join external_calendars cal on cal.id = e.calendar_id and cal.is_active
    where e.unit_id in (select id from c) and e.start_date < p_to and e.end_date > p_from
  );
$$;

-- Création atomique : verrou par propriété + revérification des conflits.
-- Le prix est calculé par le moteur TypeScript côté serveur (source unique de vérité).
create or replace function create_booking(
  p_unit_id uuid,
  p_check_in date,
  p_check_out date,
  p_guests int,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text,
  p_message text,
  p_locale text,
  p_total_amount int,
  p_price_breakdown jsonb,
  p_expiry_hours int default 48
) returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_unit units%rowtype;
  v_booking bookings%rowtype;
  v_reference text;
begin
  select * into v_unit from units where id = p_unit_id and is_active;
  if not found then raise exception 'UNIT_NOT_FOUND'; end if;
  if p_check_out <= p_check_in then raise exception 'INVALID_DATES'; end if;
  if p_check_in < (now() at time zone 'Africa/Dakar')::date then raise exception 'PAST_DATES'; end if;
  if p_guests > v_unit.max_guests then raise exception 'TOO_MANY_GUESTS'; end if;

  perform pg_advisory_xact_lock(hashtext(v_unit.property_id::text));

  if not is_unit_available(p_unit_id, p_check_in, p_check_out) then
    raise exception 'NOT_AVAILABLE';
  end if;

  loop
    v_reference := 'TAB-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));
    exit when not exists (select 1 from bookings where reference = v_reference);
  end loop;

  insert into bookings (
    reference, property_id, unit_id, check_in, check_out, guests,
    guest_name, guest_email, guest_phone, message, locale,
    total_amount, price_breakdown, expires_at
  ) values (
    v_reference, v_unit.property_id, p_unit_id, p_check_in, p_check_out, p_guests,
    p_guest_name, p_guest_email, p_guest_phone, nullif(p_message, ''), coalesce(p_locale, 'fr'),
    p_total_amount, coalesce(p_price_breakdown, '{}'::jsonb), now() + make_interval(hours => p_expiry_hours)
  ) returning * into v_booking;

  return v_booking;
end $$;

-- Passe en « expired » les demandes non payées échues. Renvoie les lignes modifiées.
create or replace function expire_pending_bookings() returns setof bookings
language sql security definer set search_path = public as $$
  update bookings set status = 'expired'
  where status = 'pending_payment' and expires_at is not null and expires_at <= now()
  returning *;
$$;

-- ---------------------------------------------------------------------------
-- Droits (explicites : Supabase accorde tout à anon/authenticated par défaut)
-- ---------------------------------------------------------------------------
revoke all on function create_booking, expire_pending_bookings, is_unit_available,
  conflicting_units, unit_rooms, set_updated_at, check_unit_combination
  from public, anon, authenticated;
grant execute on function create_booking, expire_pending_bookings, is_unit_available,
  conflicting_units, unit_rooms to service_role;
grant execute on function public_occupancy, is_admin to anon, authenticated, service_role;

revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

-- Public : catalogue en lecture seule. Aucun accès aux réservations, blocages et calendriers.
grant select on properties, unit_combinations, rates, media, site_settings to anon, authenticated;
-- units : toutes les colonnes sauf ical_token (secret des flux iCal exportés).
grant select (id, property_id, slug, kind, name, description, bed_info, max_guests,
  is_active, sort_order, created_at, updated_at) on units to anon, authenticated;

-- Gérant connecté : écriture, filtrée par la RLS (is_admin()).
grant select on admin_users to authenticated;
grant insert, update, delete on properties, units, unit_combinations, rates, media, site_settings
  to authenticated;
grant select, insert, update, delete on bookings, blocks, external_calendars, external_events
  to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table admin_users enable row level security;
alter table properties enable row level security;
alter table units enable row level security;
alter table unit_combinations enable row level security;
alter table rates enable row level security;
alter table bookings enable row level security;
alter table blocks enable row level security;
alter table external_calendars enable row level security;
alter table external_events enable row level security;
alter table media enable row level security;
alter table site_settings enable row level security;

-- Lecture publique du catalogue
create policy "public read properties" on properties for select using (is_published or is_admin());
create policy "public read units" on units for select using (is_active or is_admin());
create policy "public read combinations" on unit_combinations for select using (true);
create policy "public read rates" on rates for select using (is_active or is_admin());
create policy "public read media" on media for select using (true);
create policy "public read settings" on site_settings for select using (is_public or is_admin());

-- Gérant : tous les droits
create policy "admin all properties" on properties for all using (is_admin()) with check (is_admin());
create policy "admin all units" on units for all using (is_admin()) with check (is_admin());
create policy "admin all combinations" on unit_combinations for all using (is_admin()) with check (is_admin());
create policy "admin all rates" on rates for all using (is_admin()) with check (is_admin());
create policy "admin all bookings" on bookings for all using (is_admin()) with check (is_admin());
create policy "admin all blocks" on blocks for all using (is_admin()) with check (is_admin());
create policy "admin all calendars" on external_calendars for all using (is_admin()) with check (is_admin());
create policy "admin all events" on external_events for all using (is_admin()) with check (is_admin());
create policy "admin all media" on media for all using (is_admin()) with check (is_admin());
create policy "admin all settings" on site_settings for all using (is_admin()) with check (is_admin());
create policy "admin read self" on admin_users for select using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage : bucket public « media » (écriture gérant uniquement)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do nothing;

-- Le bucket est public : les photos sont servies par URL sans policy. Seul le gérant peut lister.
create policy "media admin read" on storage.objects for select using (bucket_id = 'media' and is_admin());
create policy "media admin write" on storage.objects for insert with check (bucket_id = 'media' and is_admin());
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and is_admin());
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and is_admin());
