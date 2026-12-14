-- 009: Ideas de vestidos para las bridesmaids (links de Pinterest con su imagen)
create table if not exists public.vestidos (
  id         uuid primary key default gen_random_uuid(),
  enlace     text,
  path       text not null,
  titulo     text,
  nota       text,
  color_id   uuid references public.paleta (id) on delete set null,
  favorito   boolean not null default false,
  orden      int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists vestidos_color on public.vestidos (color_id);
alter table public.vestidos enable row level security;
create policy "solo miembros" on public.vestidos for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));
alter publication supabase_realtime add table public.vestidos;

-- La página de cada bridesmaid ahora incluye las ideas de vestidos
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
    'vestidos', (select coalesce(json_agg(json_build_object('path', x.path, 'enlace', x.enlace, 'titulo', x.titulo, 'nota', x.nota,
                   'color_id', x.color_id, 'favorito', x.favorito) order by x.favorito desc, x.orden, x.created_at desc), '[]'::json)
                 from public.vestidos x),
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
