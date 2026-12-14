-- 007: Paleta de colores oficial y espacio de las bridesmaids (link personal sin cuenta)

create table if not exists public.paleta (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  hex        text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  pantone    text,
  rol        text not null default 'secundario' check (rol in ('principal', 'secundario')),
  nota       text,
  orden      int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.damas (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  telefono   text,
  rol        text not null default 'Bridesmaid',
  color_id   uuid references public.paleta (id) on delete set null,
  token      uuid not null unique default gen_random_uuid(),
  vista_en   timestamptz,
  orden      int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists damas_color on public.damas (color_id);

alter table public.paleta enable row level security;
alter table public.damas  enable row level security;
create policy "solo miembros" on public.paleta for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));
create policy "solo miembros" on public.damas for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));

-- Paleta inicial (la imagen que escogieron); Alicia la puede cambiar desde la app
insert into public.paleta (nombre, hex, pantone, rol, orden) values
  ('Celeste',      '#CAD2DB', '13-4103 TCX Illusion Blue', 'principal', 0),
  ('Durazno',      '#F0B398', '13-1023 TCX Peach Fuzz',    'secundario', 1),
  ('Rosa',         '#F3CDC4', '13-1520 TCX Rose Quartz',   'secundario', 2),
  ('Amarillo',     '#F9D38B', '12-0826 TCX Golden Haze',   'secundario', 3),
  ('Verde salvia', '#C9C8B2', '16-0110 TCX Desert Sage',   'secundario', 4),
  ('Crema',        '#EFDDCE', '11-0907 TCX Pearled Ivory', 'secundario', 5);

insert into public.ajustes (clave, valor) values
  ('damas_bienvenida', E'¡Gracias por acompañarme en este día tan especial! Aquí van a encontrar los colores de la boda y todo lo que necesitan saber. Las quiero mucho 💙\n— Alicia'),
  ('damas_si', ''),
  ('damas_no', '')
on conflict (clave) do nothing;

-- ---------- Función pública (sin iniciar sesión) ----------
-- Solo devuelve lo que una bridesmaid necesita ver; nunca teléfonos ni links de las demás.
create or replace function public.damas_obtener(p_token uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.damas;
begin
  select * into v from public.damas where token = p_token;
  if not found then return null; end if;

  update public.damas set vista_en = now() where id = v.id and vista_en is null;

  return json_build_object(
    'nombre', v.nombre,
    'rol', v.rol,
    'color_id', v.color_id,
    'paleta', (select coalesce(json_agg(json_build_object(
                  'id', p.id, 'nombre', p.nombre, 'hex', p.hex, 'pantone', p.pantone, 'rol', p.rol, 'nota', p.nota)
                order by (p.rol = 'principal') desc, p.orden, p.created_at), '[]'::json)
               from public.paleta p),
    'grupo', (select coalesce(json_agg(json_build_object('nombre', split_part(d.nombre, ' ', 1), 'color_id', d.color_id, 'rol', d.rol)
                order by d.orden, d.created_at), '[]'::json)
              from public.damas d),
    'config', (select coalesce(json_object_agg(clave, valor), '{}'::json) from public.ajustes where clave like 'damas\_%')
  );
end;
$$;

revoke execute on function public.damas_obtener(uuid) from public;
grant execute on function public.damas_obtener(uuid) to anon, authenticated;

alter publication supabase_realtime add table public.paleta;
alter publication supabase_realtime add table public.damas;
