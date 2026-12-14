-- 011: Compras — para qué bridesmaid es cada artículo y listas compartibles (solo lectura)
alter table public.compras_items add column if not exists para uuid[] not null default '{}';
alter table public.listas_compra
  add column if not exists token     uuid not null unique default gen_random_uuid(),
  add column if not exists compartida boolean not null default false;

-- Vista pública de una lista (solo si Alicia la marcó como compartida)
create or replace function public.lista_publica(p_token uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.listas_compra;
begin
  select * into l from public.listas_compra where token = p_token and compartida;
  if not found then return null; end if;
  return json_build_object(
    'nombre', l.nombre,
    'emoji', l.emoji,
    'items', (select coalesce(json_agg(json_build_object(
                'titulo', i.titulo, 'enlace', i.enlace, 'path', i.path, 'tienda', i.tienda,
                'precio', i.precio, 'cantidad', i.cantidad, 'comprado', i.comprado, 'nota', i.nota,
                'para', (select coalesce(json_agg(split_part(d.nombre, ' ', 1) order by d.orden), '[]'::json)
                         from public.damas d where d.id = any(i.para)))
              order by i.comprado, i.created_at), '[]'::json)
              from public.compras_items i where i.lista_id = l.id)
  );
end;
$$;
revoke execute on function public.lista_publica(uuid) from public;
grant execute on function public.lista_publica(uuid) to anon, authenticated;
