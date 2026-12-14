-- 010: Listas de compras con presupuesto (TEMU, Amazon, Shein…)
create table if not exists public.listas_compra (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  emoji       text not null default '🛍️',
  presupuesto numeric(10,2),
  orden       int not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.compras_items (
  id         uuid primary key default gen_random_uuid(),
  lista_id   uuid not null references public.listas_compra (id) on delete cascade,
  titulo     text,
  enlace     text,
  path       text,
  tienda     text,
  precio     numeric(10,2) not null default 0 check (precio >= 0),
  cantidad   int not null default 1 check (cantidad > 0),
  comprado   boolean not null default false,
  nota       text,
  created_at timestamptz not null default now()
);
create index if not exists compras_items_lista on public.compras_items (lista_id);

alter table public.listas_compra enable row level security;
alter table public.compras_items enable row level security;
create policy "solo miembros" on public.listas_compra for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));
create policy "solo miembros" on public.compras_items for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));
alter publication supabase_realtime add table public.listas_compra, public.compras_items;
