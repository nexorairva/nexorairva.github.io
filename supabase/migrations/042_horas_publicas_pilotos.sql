-- 042 · Horas y vuelos por piloto para la plantilla pública (visitantes sin sesión)
-- El Logbook es privado, así que la tabla «Plantilla de pilotos» mostraba 0 horas y rango Cadete a todos.
-- Devuelve, por ID de piloto activo, solo cifras: minutos de vuelos completados (m), ajuste de horas (a) y nº de vuelos (f).
-- Sin nombres, correos ni ningún otro dato personal (el ID, nombre de pila y redes ya se muestran en la plantilla pública).
create or replace function public.nx_public_pilot_hours() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(p.code, jsonb_build_object(
      'm', coalesce(l.m, 0), 'f', coalesce(l.f, 0), 'a', coalesce(p.h_adj, 0))), '{}'::jsonb)
  from public.profiles p
  left join (
    select data->>'pilot' as code, sum(coalesce(nullif(data->>'mins', '')::numeric, 0)) as m, count(*) as f
      from public.nx_docs where coll = 'log' and data->>'status' = 'Completado' group by 1
  ) l on l.code = p.code
  where p.status = 'Active'
$$;
revoke all on function public.nx_public_pilot_hours() from public;
grant execute on function public.nx_public_pilot_hours() to anon, authenticated;
