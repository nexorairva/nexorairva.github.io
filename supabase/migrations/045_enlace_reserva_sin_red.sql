-- Reservas sin elegir la red de vuelo: la web ya no pide IVAO/VATSIM al reservar (el piloto elige la red al enviar el plan desde SimBrief).
--  · El enlace vuelo↔reserva usa piloto + ruta exacta (salida y llegada), sin exigir que la red coincida.
--  · Al detectar la conexión, la reserva guarda la red real (esto ya lo hacía nx_net_ingest).
-- Solo cambia nx_find_res; misma firma. Idempotente.
create or replace function public.nx_find_res(p_pilot text, p_dep text, p_arr text, p_plat text) returns text
language sql stable security definer set search_path = public as $$
  select d.id from public.nx_docs d
  where d.coll = 'res' and d.data->>'pilot' = p_pilot and d.data->>'status' in ('reserved','checkedin','flying')
    and upper(coalesce(d.data->>'fromI', d.data->>'from')) = upper(coalesce(p_dep,''))
    and upper(coalesce(d.data->>'toI', d.data->>'to')) = upper(coalesce(p_arr,''))
    and coalesce(p_dep,'') <> '' and coalesce(p_arr,'') <> ''
    and not exists (select 1 from public.net_sessions x where x.res_id = d.id and x.state = 'live')
  order by (d.data->>'status' = 'flying') desc, (upper(coalesce(d.data->>'platform','')) = upper(coalesce(p_plat,''))) desc, coalesce((d.data->>'created')::bigint, 0) desc limit 1
$$;
