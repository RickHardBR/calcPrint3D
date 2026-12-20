-- ============================================================================
-- Fênix Calc - 3D — Estrutura de Banco de Dados (Supabase / PostgreSQL)
-- Prefixo exclusivo: fenixcalc_ (isolado das tabelas do Fênix Money)
-- ============================================================================

-- 1. Função auxiliar para atualizar updated_at automaticamente
create or replace function public.fenixcalc_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Função para impedir auto-promoção para admin por usuários comuns
create or replace function public.fenixcalc_protect_admin_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.is_admin := false;
    elsif tg_op = 'UPDATE' and new.is_admin is distinct from old.is_admin then
      new.is_admin := old.is_admin;
    end if;
  end if;
  return new;
end;
$$;

-- ============================================================================
-- TABELA 1: fenixcalc_profiles (Usuário, empresa, logo e preferências)
-- ============================================================================
create table if not exists public.fenixcalc_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  business_name text not null default '',
  phone text not null default '',
  instagram_or_site text not null default '',
  city text not null default '',
  default_notes text not null default '',
  logo_url text not null default '',
  theme_mode text not null default 'dark' check (theme_mode in ('dark', 'light')),
  default_profit_margin numeric(6,2) not null default 100.00,
  client_filament_multiplier numeric(6,2) not null default 1.00,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_fenixcalc_profiles_updated_at on public.fenixcalc_profiles;
create trigger trg_fenixcalc_profiles_updated_at
  before update on public.fenixcalc_profiles
  for each row execute function public.fenixcalc_set_updated_at();

drop trigger if exists trg_fenixcalc_profiles_protect_admin on public.fenixcalc_profiles;
create trigger trg_fenixcalc_profiles_protect_admin
  before insert or update on public.fenixcalc_profiles
  for each row execute function public.fenixcalc_protect_admin_fields();

-- ============================================================================
-- TABELA 2: fenixcalc_printers (Impressoras 3D do usuário)
-- ============================================================================
create table if not exists public.fenixcalc_printers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  brand text not null default '',
  power_watts numeric(8,2) not null default 150.00,
  purchase_price numeric(12,2) not null default 0.00,
  lifespan_hours numeric(10,2) not null default 2000.00,
  depreciation_per_hour numeric(10,4) not null default 0.00,
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fenixcalc_printers_user_id
  on public.fenixcalc_printers(user_id);

drop trigger if exists trg_fenixcalc_printers_updated_at on public.fenixcalc_printers;
create trigger trg_fenixcalc_printers_updated_at
  before update on public.fenixcalc_printers
  for each row execute function public.fenixcalc_set_updated_at();

-- ============================================================================
-- TABELA 3: fenixcalc_filaments (Filamentos: marca, tipo, nome/cor, preço)
-- ============================================================================
create table if not exists public.fenixcalc_filaments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand text not null default '',
  material_type text not null default 'PLA',
  name text not null,
  price_per_kg numeric(10,2) not null default 0.00,
  spool_weight_grams numeric(10,2) not null default 1000.00,
  stock_grams numeric(10,2),
  supplier text not null default '',
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fenixcalc_filaments_user_id
  on public.fenixcalc_filaments(user_id);

drop trigger if exists trg_fenixcalc_filaments_updated_at on public.fenixcalc_filaments;
create trigger trg_fenixcalc_filaments_updated_at
  before update on public.fenixcalc_filaments
  for each row execute function public.fenixcalc_set_updated_at();

-- ============================================================================
-- TABELA 4: fenixcalc_energy_tariffs (Tarifas de energia personalizadas)
-- ============================================================================
create table if not exists public.fenixcalc_energy_tariffs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  uf text not null default '',
  distributor text not null default '',
  kwh_price numeric(10,4) not null default 0.9000,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fenixcalc_energy_tariffs_user_id
  on public.fenixcalc_energy_tariffs(user_id);

drop trigger if exists trg_fenixcalc_energy_tariffs_updated_at on public.fenixcalc_energy_tariffs;
create trigger trg_fenixcalc_energy_tariffs_updated_at
  before update on public.fenixcalc_energy_tariffs
  for each row execute function public.fenixcalc_set_updated_at();

-- ============================================================================
-- TABELA 5: fenixcalc_clients (Cadastro de clientes)
-- ============================================================================
create table if not exists public.fenixcalc_clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null default '',
  email text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fenixcalc_clients_user_id
  on public.fenixcalc_clients(user_id);

drop trigger if exists trg_fenixcalc_clients_updated_at on public.fenixcalc_clients;
create trigger trg_fenixcalc_clients_updated_at
  before update on public.fenixcalc_clients
  for each row execute function public.fenixcalc_set_updated_at();

-- ============================================================================
-- TABELA 6: fenixcalc_quotes (Orçamentos / Listas de venda)
-- ============================================================================
create table if not exists public.fenixcalc_quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.fenixcalc_clients(id) on delete set null,
  order_number text not null default '',
  client_name text not null default '',
  status text not null default 'rascunho'
    check (status in ('rascunho', 'enviado', 'aprovado', 'producao', 'concluido', 'cancelado')),
  quote_date date not null default current_date,
  notes text not null default '',
  attachment_image_url text not null default '',
  attachment_fit_mode text not null default 'fit'
    check (attachment_fit_mode in ('fit', 'new-page')),
  total_weight_grams numeric(12,2) not null default 0.00,
  total_print_minutes integer not null default 0,
  total_production_cost numeric(12,2) not null default 0.00,
  total_additional_items numeric(12,2) not null default 0.00,
  total_profit numeric(12,2) not null default 0.00,
  total_sale_price numeric(12,2) not null default 0.00,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fenixcalc_quotes_user_id
  on public.fenixcalc_quotes(user_id);
create index if not exists idx_fenixcalc_quotes_client_id
  on public.fenixcalc_quotes(client_id);

drop trigger if exists trg_fenixcalc_quotes_updated_at on public.fenixcalc_quotes;
create trigger trg_fenixcalc_quotes_updated_at
  before update on public.fenixcalc_quotes
  for each row execute function public.fenixcalc_set_updated_at();

-- ============================================================================
-- TABELA 7: fenixcalc_quote_items (Peças de cada orçamento/venda)
-- ============================================================================
create table if not exists public.fenixcalc_quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.fenixcalc_quotes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity integer not null default 1 check (quantity >= 1),
  print_weight_grams numeric(10,2) not null default 0.00,
  print_time_hours integer not null default 0,
  print_time_minutes integer not null default 0,
  printer_id uuid references public.fenixcalc_printers(id) on delete set null,
  printer_name text not null default '',
  power_watts numeric(8,2) not null default 0.00,
  filament_id uuid references public.fenixcalc_filaments(id) on delete set null,
  filament_brand text not null default '',
  filament_type text not null default '',
  filament_name text not null default '',
  filament_price_per_kg numeric(10,2) not null default 0.00,
  uf text not null default '',
  distributor text not null default '',
  kwh_price numeric(10,4) not null default 0.0000,
  profit_margin_percent numeric(6,2) not null default 100.00,
  unit_filament_cost numeric(12,2) not null default 0.00,
  unit_energy_cost numeric(12,2) not null default 0.00,
  unit_machine_cost numeric(12,2) not null default 0.00,
  unit_production_cost numeric(12,2) not null default 0.00,
  unit_profit numeric(12,2) not null default 0.00,
  unit_sale_price numeric(12,2) not null default 0.00,
  total_sale_price numeric(12,2) not null default 0.00,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fenixcalc_quote_items_quote_id
  on public.fenixcalc_quote_items(quote_id);
create index if not exists idx_fenixcalc_quote_items_user_id
  on public.fenixcalc_quote_items(user_id);

drop trigger if exists trg_fenixcalc_quote_items_updated_at on public.fenixcalc_quote_items;
create trigger trg_fenixcalc_quote_items_updated_at
  before update on public.fenixcalc_quote_items
  for each row execute function public.fenixcalc_set_updated_at();

-- ============================================================================
-- TABELA 8: fenixcalc_quote_additional_items (Itens adicionais de cada peça)
-- ============================================================================
create table if not exists public.fenixcalc_quote_additional_items (
  id uuid primary key default gen_random_uuid(),
  quote_item_id uuid not null references public.fenixcalc_quote_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null default '',
  quantity numeric(10,2) not null default 1.00,
  unit_price numeric(12,2) not null default 0.00,
  total_price numeric(12,2) not null default 0.00,
  created_at timestamptz not null default now()
);

create index if not exists idx_fenixcalc_quote_additional_items_item_id
  on public.fenixcalc_quote_additional_items(quote_item_id);
create index if not exists idx_fenixcalc_quote_additional_items_user_id
  on public.fenixcalc_quote_additional_items(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Cada usuário acessa apenas seus próprios dados
-- ============================================================================
alter table public.fenixcalc_profiles enable row level security;
alter table public.fenixcalc_printers enable row level security;
alter table public.fenixcalc_filaments enable row level security;
alter table public.fenixcalc_energy_tariffs enable row level security;
alter table public.fenixcalc_clients enable row level security;
alter table public.fenixcalc_quotes enable row level security;
alter table public.fenixcalc_quote_items enable row level security;
alter table public.fenixcalc_quote_additional_items enable row level security;

-- fenixcalc_profiles
drop policy if exists "fenixcalc_profiles_select_own" on public.fenixcalc_profiles;
create policy "fenixcalc_profiles_select_own" on public.fenixcalc_profiles
  for select using (auth.uid() = id);

drop policy if exists "fenixcalc_profiles_insert_own" on public.fenixcalc_profiles;
create policy "fenixcalc_profiles_insert_own" on public.fenixcalc_profiles
  for insert with check (auth.uid() = id);

drop policy if exists "fenixcalc_profiles_update_own" on public.fenixcalc_profiles;
create policy "fenixcalc_profiles_update_own" on public.fenixcalc_profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- fenixcalc_printers
drop policy if exists "fenixcalc_printers_all_own" on public.fenixcalc_printers;
create policy "fenixcalc_printers_all_own" on public.fenixcalc_printers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- fenixcalc_filaments
drop policy if exists "fenixcalc_filaments_all_own" on public.fenixcalc_filaments;
create policy "fenixcalc_filaments_all_own" on public.fenixcalc_filaments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- fenixcalc_energy_tariffs
drop policy if exists "fenixcalc_energy_tariffs_all_own" on public.fenixcalc_energy_tariffs;
create policy "fenixcalc_energy_tariffs_all_own" on public.fenixcalc_energy_tariffs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- fenixcalc_clients
drop policy if exists "fenixcalc_clients_all_own" on public.fenixcalc_clients;
create policy "fenixcalc_clients_all_own" on public.fenixcalc_clients
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- fenixcalc_quotes
drop policy if exists "fenixcalc_quotes_all_own" on public.fenixcalc_quotes;
create policy "fenixcalc_quotes_all_own" on public.fenixcalc_quotes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- fenixcalc_quote_items
drop policy if exists "fenixcalc_quote_items_all_own" on public.fenixcalc_quote_items;
create policy "fenixcalc_quote_items_all_own" on public.fenixcalc_quote_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- fenixcalc_quote_additional_items
drop policy if exists "fenixcalc_quote_additional_items_all_own" on public.fenixcalc_quote_additional_items;
create policy "fenixcalc_quote_additional_items_all_own" on public.fenixcalc_quote_additional_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- STORAGE: Bucket 'fenixcalc' para logos e imagens anexadas nos relatórios
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('fenixcalc', 'fenixcalc', true)
on conflict (id) do nothing;

drop policy if exists "fenixcalc_storage_public_read" on storage.objects;
create policy "fenixcalc_storage_public_read" on storage.objects
  for select using (bucket_id = 'fenixcalc');

drop policy if exists "fenixcalc_storage_insert_own" on storage.objects;
create policy "fenixcalc_storage_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'fenixcalc'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "fenixcalc_storage_update_own" on storage.objects;
create policy "fenixcalc_storage_update_own" on storage.objects
  for update using (
    bucket_id = 'fenixcalc'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "fenixcalc_storage_delete_own" on storage.objects;
create policy "fenixcalc_storage_delete_own" on storage.objects
  for delete using (
    bucket_id = 'fenixcalc'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
