alter table public.damas_tareas add column if not exists fecha date;
alter table public.damas_propias add column if not exists fecha date;

drop function if exists public.damas_propia_agregar(uuid, text);
create or replace function public.damas_propia_agregar(p_token uuid, p_texto text, p_fecha date default null)
returns json language plpgsql security definer set search_path to '' as $$
declare v_id uuid; v public.damas_propias;
begin
  select id into v_id from public.damas where token = p_token and etapa = 'dama';
  if v_id is null or coalesce(trim(p_texto), '') = '' then return null; end if;
  if (select count(*) from public.damas_propias where dama_id = v_id) >= 60 then return null; end if;
  insert into public.damas_propias (dama_id, texto, fecha) values (v_id, left(trim(p_texto), 200), p_fecha) returning * into v;
  return json_build_object('id', v.id, 'texto', v.texto, 'hecha', v.hecha, 'fecha', v.fecha);
end; $$;
revoke all on function public.damas_propia_agregar(uuid, text, date) from public;
grant execute on function public.damas_propia_agregar(uuid, text, date) to anon, authenticated;

create or replace function public.damas_propia_fecha(p_token uuid, p_id uuid, p_fecha date)
returns boolean language sql security definer set search_path to '' as $$
  update public.damas_propias p set fecha = p_fecha
  from public.damas d where d.id = p.dama_id and d.token = p_token and p.id = p_id
  returning true;
$$;
revoke all on function public.damas_propia_fecha(uuid, uuid, date) from public;
grant execute on function public.damas_propia_fecha(uuid, uuid, date) to anon, authenticated;

create or replace function public.damas_obtener(p_token uuid)
 returns json language plpgsql security definer set search_path to '' as $function$
declare v public.damas;
begin
  select * into v from public.damas where token = p_token;
  if not found then return null; end if;
  update public.damas set vista_en = now() where id = v.id and vista_en is null;
  if v.etapa = 'propuesta' then
    return json_build_object(
      'etapa', 'propuesta', 'nombre', v.nombre, 'mensajes', v.mensajes, 'confirmo_en', v.confirmo_en,
      'fotos', (select coalesce(json_agg(json_build_object('path', f.path, 'pie', f.pie) order by f.orden, f.created_at), '[]'::json)
                from public.damas_fotos f where f.dama_id = v.id),
      'paleta', (select coalesce(json_agg(p.hex order by (p.rol = 'principal') desc, p.orden), '[]'::json) from public.paleta p),
      'reunion', json_build_object(
        'fecha', coalesce(v.reunion_fecha::text, (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_fecha')),
        'hora', coalesce(nullif(v.reunion_hora, ''), (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_hora')),
        'lugar', coalesce(nullif(v.reunion_lugar, ''), (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_lugar')),
        'texto', (select nullif(valor, '') from public.ajustes where clave = 'damas_reunion_texto'))
    );
  end if;
  return json_build_object(
    'etapa', 'dama', 'nombre', v.nombre, 'rol', v.rol, 'color_id', v.color_id, 'carta', v.carta, 'si_en', v.si_en,
    'vestidos', (select coalesce(json_agg(json_build_object('path', x.path, 'enlace', x.enlace, 'titulo', x.titulo, 'nota', x.nota,
                   'color_id', x.color_id, 'favorito', x.favorito) order by x.favorito desc, x.orden, x.created_at desc), '[]'::json)
                 from public.vestidos x),
    'fotos', (select coalesce(json_agg(json_build_object('path', f.path, 'pie', f.pie) order by f.orden, f.created_at), '[]'::json)
              from public.damas_fotos f where f.dama_id = v.id),
    'paleta', (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'hex', p.hex, 'pantone', p.pantone, 'rol', p.rol, 'nota', p.nota)
                order by (p.rol = 'principal') desc, p.orden, p.created_at), '[]'::json) from public.paleta p),
    'grupo', (select coalesce(json_agg(json_build_object('nombre', split_part(d.nombre, ' ', 1), 'color_id', d.color_id, 'rol', d.rol)
                order by d.orden, d.created_at), '[]'::json) from public.damas d where d.etapa = 'dama'),
    'agenda', (select coalesce(json_agg(json_build_object('id', a.id, 'titulo', a.titulo, 'fecha', a.fecha, 'hora', a.hora, 'lugar', a.lugar, 'nota', a.nota)
                order by a.fecha, a.hora), '[]'::json) from public.damas_agenda a),
    'tareas', (select coalesce(json_agg(json_build_object('id', t.id, 'texto', t.texto, 'nota', t.nota, 'fecha', t.fecha,
                'hecha', exists (select 1 from public.damas_hechas h where h.dama_id = v.id and h.tarea_id = t.id))
                order by t.fecha nulls last, t.orden, t.created_at), '[]'::json) from public.damas_tareas t),
    'propias', (select coalesce(json_agg(json_build_object('id', q.id, 'texto', q.texto, 'hecha', q.hecha, 'fecha', q.fecha) order by q.fecha nulls last, q.created_at), '[]'::json)
                from public.damas_propias q where q.dama_id = v.id),
    'config', (select coalesce(json_object_agg(clave, valor), '{}'::json) from public.ajustes
               where clave like 'damas\_%' or clave like 'carta\_%' or clave like 'tarjeta\_%'
                  or clave in ('inv_hora', 'inv_lugar', 'inv_itinerario', 'inv_vestimenta', 'inv_formato', 'inv_maps_url'))
  );
end; $function$;
