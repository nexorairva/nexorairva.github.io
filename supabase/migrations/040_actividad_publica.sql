-- Actividad de los últimos 90 días para la página pública de Pilotos (el Logbook es privado para visitantes).
-- Solo datos agregados y de vuelos ya públicos en las redes: sin nombres ni contacto. Ejecutar una vez en el SQL Editor de Supabase.
create or replace function public.nx_public_activity() returns jsonb
language sql stable security definer set search_path = public as $$
  with l as (
    select data from public.nx_docs
     where coll = 'log' and data->>'status' = 'Completado'
       and coalesce(nullif(data->>'depTs','')::bigint,0) >= (extract(epoch from now() - interval '90 days') * 1000)::bigint
       and coalesce(nullif(data->>'depTs','')::bigint,0) <= (extract(epoch from now()) * 1000)::bigint
  )
  select jsonb_build_object(
    'nets', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'fl', (select count(*) from l where l.data->>'platform' = n),
              'pil', (select count(distinct l.data->>'pilot') from l where l.data->>'platform' = n)))
              from (values ('VATSIM'),('IVAO')) v(n)), '[]'::jsonb),
    'last', coalesce((select jsonb_agg(x) from (
              select jsonb_build_object('cs', upper(coalesce(nullif(data->>'cs',''), data->>'no', '')), 'from', data->>'from', 'to', data->>'to',
                     'ts', (data->>'depTs')::bigint, 'plat', data->>'platform') as x
                from l where data->>'platform' in ('VATSIM','IVAO')
               order by (data->>'depTs')::bigint desc limit 15) q), '[]'::jsonb))
$$;
revoke all on function public.nx_public_activity() from public;
grant execute on function public.nx_public_activity() to anon, authenticated;
