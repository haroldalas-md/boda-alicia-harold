-- 008: Propuesta a las bridesmaids (historia con fotos y mensajes → invitación a reunirse)
--      y carta imprimible con los detalles de la boda

alter table public.damas
  add column if not exists etapa          text not null default 'propuesta' check (etapa in ('propuesta', 'dama')),
  add column if not exists mensajes       text[] not null default '{}',
  add column if not exists reunion_fecha  date,
  add column if not exists reunion_hora   text,
  add column if not exists reunion_lugar  text,
  add column if not exists confirmo_en    timestamptz,
  add column if not exists carta          text;

-- Fotos de cada una con Alicia (desde chiquitas…)
create table if not exists public.damas_fotos (
  id         uuid primary key default gen_random_uuid(),
  dama_id    uuid not null references public.damas (id) on delete cascade,
  path       text not null,
  pie        text,
  orden      int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists damas_fotos_dama on public.damas_fotos (dama_id, orden);
alter table public.damas_fotos enable row level security;
create policy "solo miembros" on public.damas_fotos for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));
alter publication supabase_realtime add table public.damas_fotos;

-- Bucket público solo para estas fotos: cada archivo tiene un nombre aleatorio imposible de adivinar
-- y nadie puede listar el contenido. Solo los miembros suben o borran.
insert into storage.buckets (id, name, public) values ('damas', 'damas', true) on conflict (id) do nothing;
create policy "miembros suben fotos damas" on storage.objects
  for insert to authenticated with check (bucket_id = 'damas' and (select public.es_miembro()));
create policy "miembros cambian fotos damas" on storage.objects
  for update to authenticated using (bucket_id = 'damas' and (select public.es_miembro()));
create policy "miembros borran fotos damas" on storage.objects
  for delete to authenticated using (bucket_id = 'damas' and (select public.es_miembro()));
create policy "miembros ven fotos damas" on storage.objects
  for select to authenticated using (bucket_id = 'damas' and (select public.es_miembro()));

insert into public.ajustes (clave, valor) values
  ('damas_reunion_fecha', ''),
  ('damas_reunion_hora', ''),
  ('damas_reunion_lugar', ''),
  ('damas_reunion_texto', 'Tengo algo muy especial que preguntarte, y quiero hacerlo en persona. ¿Nos vemos?'),
  ('carta_fondo', '#FBF8F4'),
  ('carta_acento', ''),
  ('carta_letra', 'clasica'),
  ('carta_titulo', 'Para mi bridesmaid'),
  ('carta_texto', 'Gracias por decir que sí. Aquí está todo lo que necesitas saber de nuestro gran día.')
on conflict (clave) do nothing;

-- Lo que ve cada una. En etapa "propuesta" no se revela nada de bridesmaids.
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

  if v.etapa = 'propuesta' then
    return json_build_object(
      'etapa', 'propuesta',
      'nombre', v.nombre,
      'mensajes', v.mensajes,
      'confirmo_en', v.confirmo_en,
      'fotos', (select coalesce(json_agg(json_build_object('path', f.path, 'pie', f.pie) order by f.orden, f.created_at), '[]'::json)
                from public.damas_fotos f where f.dama_id = v.id),
      'paleta', (select coalesce(json_agg(p.hex order by (p.rol = 'principal') desc, p.orden), '[]'::json) from public.paleta p),
      'reunion', json_build_object(
        'fecha', coalesce(v.reunion_fecha::text, (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_fecha')),
        'hora',  coalesce(nullif(v.reunion_hora, ''),  (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_hora')),
        'lugar', coalesce(nullif(v.reunion_lugar, ''), (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_lugar')),
        'texto', (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_texto'))
    );
  end if;

  return json_build_object(
    'etapa', 'dama',
    'nombre', v.nombre,
    'rol', v.rol,
    'color_id', v.color_id,
    'carta', v.carta,
    'fotos', (select coalesce(json_agg(json_build_object('path', f.path, 'pie', f.pie) order by f.orden, f.created_at), '[]'::json)
              from public.damas_fotos f where f.dama_id = v.id),
    'paleta', (select coalesce(json_agg(json_build_object(
                  'id', p.id, 'nombre', p.nombre, 'hex', p.hex, 'pantone', p.pantone, 'rol', p.rol, 'nota', p.nota)
                order by (p.rol = 'principal') desc, p.orden, p.created_at), '[]'::json)
               from public.paleta p),
    'grupo', (select coalesce(json_agg(json_build_object('nombre', split_part(d.nombre, ' ', 1), 'color_id', d.color_id, 'rol', d.rol)
                order by d.orden, d.created_at), '[]'::json)
              from public.damas d where d.etapa = 'dama'),
    'config', (select coalesce(json_object_agg(clave, valor), '{}'::json) from public.ajustes
               where clave like 'damas\_%' or clave like 'carta\_%'
                  or clave in ('inv_hora', 'inv_lugar', 'inv_itinerario', 'inv_vestimenta', 'inv_formato', 'inv_maps_url'))
  );
end;
$$;

-- "¡Ahí estaré!" en la invitación a reunirse
create or replace function public.damas_confirmar(p_token uuid)
returns timestamptz
language sql
security definer
set search_path = ''
as $$
  update public.damas set confirmo_en = coalesce(confirmo_en, now()) where token = p_token returning confirmo_en;
$$;

revoke execute on function public.damas_confirmar(uuid) from public;
grant execute on function public.damas_confirmar(uuid) to anon, authenticated;
