-- 053: una reserva caducada no se liga a vuelos nuevos.
-- La web marca una reserva como «expired» a las 4 h de su salida (o a su hora de caducidad), pero solo cuando el piloto abre la web;
-- hasta entonces seguía como «reserved» en la base de datos y nx_find_res la ligaba a cualquier vuelo con la misma ruta, días después
-- (un charter abandonado hacía que una etapa de tour contara como vuelo libre).
-- Ahora el servidor aplica la misma caducidad que la web a las reservas «reserved» y «checkedin». Las «flying» no caducan.
-- Es la función de la 045 con una condición más.
create or replace function public.nx_find_res(p_pilot text, p_dep text, p_arr text, p_plat text) returns text
language sql stable security definer set search_path = public as $$
  select d.id from public.nx_docs d
  where d.coll = 'res' and d.data->>'pilot' = p_pilot and d.data->>'status' in ('reserved','checkedin','flying')
    and upper(coalesce(d.data->>'fromI', d.data->>'from')) = upper(coalesce(p_dep,''))
    and upper(coalesce(d.data->>'toI', d.data->>'to')) = upper(coalesce(p_arr,''))
    and coalesce(p_dep,'') <> '' and coalesce(p_arr,'') <> ''
    and (d.data->>'status' = 'flying'
         or public.nx_ms(now()) <= coalesce((d.data->>'expires')::bigint, (d.data->>'depTs')::bigint + 4*3600000, (d.data->>'created')::bigint + 4*3600000, public.nx_ms(now()) + 1))
    and not exists (select 1 from public.net_sessions x where x.res_id = d.id and x.state = 'live')
  order by (d.data->>'status' = 'flying') desc, (upper(coalesce(d.data->>'platform','')) = upper(coalesce(p_plat,''))) desc, coalesce((d.data->>'created')::bigint, 0) desc limit 1
$$;
