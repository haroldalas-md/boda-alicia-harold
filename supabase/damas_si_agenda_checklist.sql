-- 1) Momento del "sí"
alter table public.damas add column if not exists si_en timestamptz;

-- 7) Agenda de las bridesmaids
create table if not exists public.damas_agenda (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  fecha date not null,
  hora text, lugar text, nota text,
  created_at timestamptz not null default now()
);
alter table public.damas_agenda enable row level security;
drop policy if exists "solo miembros" on public.damas_agenda;
create policy "solo miembros" on public.damas_agenda for all to authenticated using ((select public.es_miembro())) with check ((select public.es_miembro()));

-- 8) Checklist: lista común + lo que marcó cada una
create table if not exists public.damas_tareas (
  id uuid primary key default gen_random_uuid(),
  texto text not null, nota text,
  orden int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.damas_tareas enable row level security;
drop policy if exists "solo miembros" on public.damas_tareas;
create policy "solo miembros" on public.damas_tareas for all to authenticated using ((select public.es_miembro())) with check ((select public.es_miembro()));

create table if not exists public.damas_hechas (
  dama_id uuid not null references public.damas (id) on delete cascade,
  tarea_id uuid not null references public.damas_tareas (id) on delete cascade,
  hecha_en timestamptz not null default now(),
  primary key (dama_id, tarea_id)
);
create index if not exists damas_hechas_tarea on public.damas_hechas (tarea_id);
alter table public.damas_hechas enable row level security;
drop policy if exists "solo miembros" on public.damas_hechas;
create policy "solo miembros" on public.damas_hechas for all to authenticated using ((select public.es_miembro())) with check ((select public.es_miembro()));

insert into public.damas_tareas (texto, nota, orden)
select * from (values
  ('Enviar mis medidas a Alicia', null, 0),
  ('Comprar o mandar a hacer mi vestido', 'En mi color, revisa las ideas de vestidos', 1),
  ('Prueba y ajustes del vestido', null, 2),
  ('Zapatos', null, 3),
  ('Accesorios (aretes, bolso)', null, 4),
  ('Confirmar cita de peinado y maquillaje', null, 5)
) v(texto, nota, orden)
where not exists (select 1 from public.damas_tareas);

-- La bridesmaid marca o desmarca con su enlace
create or replace function public.damas_marcar(p_token uuid, p_tarea uuid, p_hecha boolean)
returns boolean language plpgsql security definer set search_path to '' as $$
declare v_id uuid;
begin
  select id into v_id from public.damas where token = p_token and etapa = 'dama';
  if v_id is null then return false; end if;
  if p_hecha then
    insert into public.damas_hechas (dama_id, tarea_id) values (v_id, p_tarea) on conflict do nothing;
  else
    delete from public.damas_hechas where dama_id = v_id and tarea_id = p_tarea;
  end if;
  return true;
end; $$;
revoke all on function public.damas_marcar(uuid, uuid, boolean) from public;
grant execute on function public.damas_marcar(uuid, uuid, boolean) to anon, authenticated;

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
    'tareas', (select coalesce(json_agg(json_build_object('id', t.id, 'texto', t.texto, 'nota', t.nota,
                'hecha', exists (select 1 from public.damas_hechas h where h.dama_id = v.id and h.tarea_id = t.id))
                order by t.orden, t.created_at), '[]'::json) from public.damas_tareas t),
    'config', (select coalesce(json_object_agg(clave, valor), '{}'::json) from public.ajustes
               where clave like 'damas\_%' or clave like 'carta\_%' or clave like 'tarjeta\_%'
                  or clave in ('inv_hora', 'inv_lugar', 'inv_itinerario', 'inv_vestimenta', 'inv_formato', 'inv_maps_url'))
  );
end; $function$;
