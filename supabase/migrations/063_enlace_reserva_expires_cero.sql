-- 063: una reserva con «expires» = 0 también se liga a su vuelo en directo.
-- Fallo visto el 30/12: la reserva LERS→EGJJ (R103-5rredjt, estado «reserved», expires = 0) no se ligó al vuelo NXR191 conectado en la red,
-- así que salía «Reservado» y, a la vez, la tarjeta «Mi vuelo en curso» con el mismo vuelo.
-- Causa: en la 053 la condición de caducidad usa coalesce((data->>'expires')::bigint, depTs+4 h, ...). Con expires = 0 el coalesce devuelve 0
-- (no es null), y «ahora <= 0» es falso: el servidor la daba por caducada. La web, en cambio, trata el 0 como «sin hora de caducidad» y usa salida + 4 h.
-- Ahora el 0 cuenta como «sin caducidad propia» (nullif), igual que la web. Es la función de la 053 con ese único cambio. Idempotente.
-- Al aplicarla, el vuelo que ya está conectado se liga solo en el siguiente minuto (nx_net_ingest vuelve a buscar la reserva mientras no tenga una).
create or replace function public.nx_find_res(p_pilot text, p_dep text, p_arr text, p_plat text) returns text
language sql stable security definer set search_path = public as $$
  select d.id from public.nx_docs d
  where d.coll = 'res' and d.data->>'pilot' = p_pilot and d.data->>'status' in ('reserved','checkedin','flying')
    and upper(coalesce(d.data->>'fromI', d.data->>'from')) = upper(coalesce(p_dep,''))
    and upper(coalesce(d.data->>'toI', d.data->>'to')) = upper(coalesce(p_arr,''))
    and coalesce(p_dep,'') <> '' and coalesce(p_arr,'') <> ''
    and (d.data->>'status' = 'flying'
         or public.nx_ms(now()) <= coalesce(nullif((d.data->>'expires')::bigint, 0), (d.data->>'depTs')::bigint + 4*3600000, (d.data->>'created')::bigint + 4*3600000, public.nx_ms(now()) + 1))
    and not exists (select 1 from public.net_sessions x where x.res_id = d.id and x.state = 'live')
  order by (d.data->>'status' = 'flying') desc, (upper(coalesce(d.data->>'platform','')) = upper(coalesce(p_plat,''))) desc, coalesce((d.data->>'created')::bigint, 0) desc limit 1
$$;
