-- =====================================================================
-- Orlando Auto Directory: schema do Supabase (PostgreSQL)
-- Cole no SQL Editor do Supabase e execute de uma vez.
-- Pode ser executado de novo: usa "if not exists" / "create or replace".
-- Antes de usar em producao, leia docs/supabase-plan.md.
-- =====================================================================

-- ---------- Extensoes ------------------------------------------------
create extension if not exists postgis with schema extensions;   -- "mais perto de mim"
create extension if not exists pg_trgm with schema extensions;   -- busca por nome

-- ---------- Funcoes utilitarias --------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- Administradores ------------------------------------------
-- Quem pode editar o diretorio. Os usuarios vem do Supabase Auth.
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- ---------- Areas ----------------------------------------------------
create table if not exists public.areas (
  slug       text primary key check (slug ~ '^[a-z0-9-]+$'),
  name_en    text not null,
  name_es    text not null,
  name_pt    text not null,
  county     text not null,
  note       text,                                   -- nota interna
  center_lat double precision not null check (center_lat between -90 and 90),
  center_lng double precision not null check (center_lng between -180 and 180),
  radius_km  numeric(6, 2) not null check (radius_km > 0),
  sort_order integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Categorias -----------------------------------------------
create table if not exists public.categories (
  slug       text primary key check (slug ~ '^[a-z0-9-]+$'),
  name_en    text not null,
  name_es    text not null,
  name_pt    text not null,
  intro_en   text not null default '',
  intro_es   text not null default '',
  intro_pt   text not null default '',
  vertical   text not null check (vertical in ('services', 'sales', 'parts')),
  phase      smallint not null default 1 check (phase in (1, 2)),
  sort_order integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Negocios -------------------------------------------------
create table if not exists public.businesses (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name           text not null,
  status         text not null default 'draft' check (status in ('draft', 'verified', 'claimed')),
  sample         boolean not null default false,     -- dado de exemplo: nunca publicado
  published      boolean not null default true,      -- permite esconder sem apagar
  lgbtq_friendly boolean not null default false,     -- so se a ficha do proprio negocio indicar
  source         text not null,                      -- origem do dado (OSM, Google Maps do dono, etc.)
  osm_id         text unique,                        -- ex.: 'node/5918673841'; chave das reimportacoes
  verified_at    timestamptz,
  verified_note  text,                               -- como foi verificado
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint verified_has_date check (status = 'draft' or verified_at is not null)
);
create index if not exists businesses_status_idx on public.businesses (status) where published;
create index if not exists businesses_name_trgm_idx on public.businesses using gin (name extensions.gin_trgm_ops);

-- Um negocio tem varias categorias.
create table if not exists public.business_categories (
  business_id   uuid not null references public.businesses (id) on delete cascade,
  category_slug text not null references public.categories (slug) on update cascade,
  primary key (business_id, category_slug)
);
create index if not exists business_categories_cat_idx on public.business_categories (category_slug);

-- ---------- Unidades (enderecos) -------------------------------------
create table if not exists public.locations (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references public.businesses (id) on delete cascade,
  address           text not null default '',        -- vazio quando a fonte nao tem endereco
  area_slug         text not null references public.areas (slug) on update cascade,
  phone             text,
  website           text,
  hours             text,                            -- formato opening_hours do OSM, ex.: 'Mo-Fr 08:00-18:00; Sa 08:00-17:00'
  lat               double precision check (lat between -90 and 90),
  lng               double precision check (lng between -180 and 180),
  coordinate_source text check (coordinate_source in ('osm', 'plus_code', 'google_maps', 'geocoder', 'manual')),
  geog              geography(Point, 4326) generated always as (
                      case when lat is not null and lng is not null
                           then st_setsrid(st_makepoint(lng, lat), 4326)::geography end
                    ) stored,
  sort_order        smallint not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint coords_together check ((lat is null) = (lng is null))
);
create index if not exists locations_business_idx on public.locations (business_id);
create index if not exists locations_area_idx on public.locations (area_slug);
create index if not exists locations_geog_idx on public.locations using gist (geog);

-- ---------- Fotos ----------------------------------------------------
-- Os arquivos ficam no Supabase Storage (bucket 'business-photos').
create table if not exists public.business_photos (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses (id) on delete cascade,
  storage_path     text not null,                    -- caminho no bucket
  alt_en           text not null,
  alt_es           text,
  alt_pt           text,
  width            integer not null check (width > 0),
  height           integer not null check (height > 0),
  is_cover         boolean not null default false,
  rights_confirmed boolean not null default false,   -- direito de uso confirmado
  credit           text,
  sort_order       smallint not null default 0,
  created_at       timestamptz not null default now()
);
create unique index if not exists business_photos_one_cover_idx
  on public.business_photos (business_id) where is_cover;

-- ---------- Certificacoes --------------------------------------------
create table if not exists public.certifications (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  type        text not null check (type in ('ASE', 'state-license')),
  reference   text not null,
  verified_at date not null,
  created_at  timestamptz not null default now()
);

-- ---------- Reivindicacoes ("Claim your business") -------------------
create table if not exists public.claims (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid references public.businesses (id) on delete set null,  -- nulo = negocio ainda nao listado
  business_name    text not null check (char_length(business_name) between 2 and 200),
  address          text check (char_length(address) <= 300),
  requester_name   text not null check (char_length(requester_name) between 2 and 200),
  requester_role   text check (char_length(requester_role) <= 100),
  requester_email  text not null check (requester_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(requester_email) <= 254),
  requester_phone  text check (char_length(requester_phone) <= 40),
  evidence_url     text check (char_length(evidence_url) <= 500),              -- ficha do Google Maps ou site
  message          text check (char_length(message) <= 2000),
  lang             text check (lang in ('en', 'es', 'pt')),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by      uuid references auth.users (id),
  reviewed_at      timestamptz,
  internal_note    text,
  created_at       timestamptz not null default now()
);
create index if not exists claims_status_idx on public.claims (status, created_at desc);

-- ---------- Contatos de anunciantes (media kit) ----------------------
create table if not exists public.ad_inquiries (
  id            uuid primary key default gen_random_uuid(),
  company       text not null check (char_length(company) between 2 and 200),
  contact_name  text not null check (char_length(contact_name) between 2 and 200),
  email         text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  phone         text check (char_length(phone) <= 40),
  interest      text check (interest in ('display', 'sponsorship', 'other')),
  placement     text check (char_length(placement) <= 200),                    -- formato ou pagina de interesse
  desired_start date,
  message       text check (char_length(message) <= 2000),
  lang          text check (lang in ('en', 'es', 'pt')),
  status        text not null default 'new' check (status in ('new', 'contacted', 'won', 'lost')),
  internal_note text,
  created_at    timestamptz not null default now()
);
create index if not exists ad_inquiries_status_idx on public.ad_inquiries (status, created_at desc);

-- ---------- Blog (perguntas e respostas) -----------------------------
create table if not exists public.articles (
  slug          text primary key check (slug ~ '^[a-z0-9-]+$'),
  category_slug text references public.categories (slug) on update cascade on delete set null,
  published     boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.article_translations (
  article_slug  text not null references public.articles (slug) on delete cascade on update cascade,
  lang          text not null check (lang in ('en', 'es', 'pt')),
  question      text not null,
  short_answer  text not null,
  body          text[] not null,                     -- um item por paragrafo
  native_review boolean not null default false,      -- revisado por falante nativo
  updated_at    timestamptz not null default now(),
  primary key (article_slug, lang)
);

-- ---------- Historico de alteracoes ----------------------------------
create table if not exists public.audit_log (
  id         bigint generated always as identity primary key,
  table_name text not null,
  row_id     text not null,
  action     text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  changed_by uuid,
  changed_at timestamptz not null default now(),
  old_row    jsonb,
  new_row    jsonb
);
create index if not exists audit_log_row_idx on public.audit_log (table_name, row_id, changed_at desc);

create or replace function public.log_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (table_name, row_id, action, changed_by, old_row, new_row)
  values (
    tg_table_name,
    coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id',
             (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'slug'),
    tg_op,
    auth.uid(),
    case when tg_op = 'INSERT' then null else to_jsonb(old) end,
    case when tg_op = 'DELETE' then null else to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

-- ---------- Gatilhos -------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['areas', 'categories', 'businesses', 'locations', 'articles', 'article_translations'] loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', t, t);
    execute format('create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
  foreach t in array array['businesses', 'locations', 'business_photos', 'certifications', 'claims'] loop
    execute format('drop trigger if exists %I_audit on public.%I', t, t);
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.log_change()', t, t);
  end loop;
end $$;

-- ---------- Seguranca por linha (RLS) --------------------------------
alter table public.admin_users          enable row level security;
alter table public.areas                enable row level security;
alter table public.categories           enable row level security;
alter table public.businesses           enable row level security;
alter table public.business_categories  enable row level security;
alter table public.locations            enable row level security;
alter table public.business_photos      enable row level security;
alter table public.certifications       enable row level security;
alter table public.claims               enable row level security;
alter table public.ad_inquiries         enable row level security;
alter table public.articles             enable row level security;
alter table public.article_translations enable row level security;
alter table public.audit_log            enable row level security;

-- Leitura publica: so o que esta publicado e nao e exemplo.
drop policy if exists areas_read on public.areas;
create policy areas_read on public.areas for select using (active or public.is_admin());

drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories for select using (active or public.is_admin());

drop policy if exists businesses_read on public.businesses;
create policy businesses_read on public.businesses for select
  using ((published and not sample) or public.is_admin());

drop policy if exists business_categories_read on public.business_categories;
create policy business_categories_read on public.business_categories for select
  using (exists (select 1 from public.businesses b where b.id = business_id and ((b.published and not b.sample) or public.is_admin())));

drop policy if exists locations_read on public.locations;
create policy locations_read on public.locations for select
  using (exists (select 1 from public.businesses b where b.id = business_id and ((b.published and not b.sample) or public.is_admin())));

drop policy if exists business_photos_read on public.business_photos;
create policy business_photos_read on public.business_photos for select
  using (public.is_admin() or (rights_confirmed and exists (
    select 1 from public.businesses b where b.id = business_id and b.published and not b.sample)));

drop policy if exists certifications_read on public.certifications;
create policy certifications_read on public.certifications for select
  using (exists (select 1 from public.businesses b where b.id = business_id and ((b.published and not b.sample) or public.is_admin())));

drop policy if exists articles_read on public.articles;
create policy articles_read on public.articles for select using (published or public.is_admin());

drop policy if exists article_translations_read on public.article_translations;
create policy article_translations_read on public.article_translations for select
  using (public.is_admin() or exists (select 1 from public.articles a where a.slug = article_slug and a.published));

-- Visitantes anonimos so podem ENVIAR reivindicacoes e contatos (nunca ler).
drop policy if exists claims_insert on public.claims;
create policy claims_insert on public.claims for insert to anon, authenticated
  with check (status = 'pending' and reviewed_by is null and reviewed_at is null and internal_note is null);

drop policy if exists ad_inquiries_insert on public.ad_inquiries;
create policy ad_inquiries_insert on public.ad_inquiries for insert to anon, authenticated
  with check (status = 'new' and internal_note is null);

-- Administradores: leitura e escrita em tudo.
do $$
declare t text;
begin
  foreach t in array array['areas', 'categories', 'businesses', 'business_categories', 'locations',
                           'business_photos', 'certifications', 'claims', 'ad_inquiries',
                           'articles', 'article_translations'] loop
    execute format('drop policy if exists %I_admin_all on public.%I', t, t);
    execute format('create policy %I_admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

drop policy if exists admin_users_read on public.admin_users;
create policy admin_users_read on public.admin_users for select using (public.is_admin());

drop policy if exists audit_log_read on public.audit_log;
create policy audit_log_read on public.audit_log for select using (public.is_admin());

-- ---------- "Mais perto de mim" --------------------------------------
-- Uso (no site): supabase.rpc('nearest_locations', { p_lat: 28.29, p_lng: -81.41, p_limit: 10 })
create or replace function public.nearest_locations(
  p_lat double precision,
  p_lng double precision,
  p_limit integer default 10,
  p_category text default null
)
returns table (
  location_id uuid,
  business_id uuid,
  slug text,
  name text,
  status text,
  address text,
  area_slug text,
  phone text,
  distance_m double precision
)
language sql stable security invoker set search_path = public, extensions as $$
  select l.id, b.id, b.slug, b.name, b.status, l.address, l.area_slug, l.phone,
         st_distance(l.geog, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) as distance_m
  from public.locations l
  join public.businesses b on b.id = l.business_id
  where l.geog is not null
    and (p_category is null or exists (
          select 1 from public.business_categories bc
          where bc.business_id = b.id and bc.category_slug = p_category))
  order by l.geog <-> st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography
  limit least(greatest(p_limit, 1), 50);
$$;

-- ---------- Storage (fotos) ------------------------------------------
-- Cria o bucket publico para leitura. Escrita so por administradores.
insert into storage.buckets (id, name, public)
values ('business-photos', 'business-photos', true)
on conflict (id) do nothing;

drop policy if exists business_photos_storage_write on storage.objects;
create policy business_photos_storage_write on storage.objects for all
  using (bucket_id = 'business-photos' and public.is_admin())
  with check (bucket_id = 'business-photos' and public.is_admin());
