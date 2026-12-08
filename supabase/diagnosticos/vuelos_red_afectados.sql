-- SOLO LECTURA. Lista los vuelos de red ya registrados que pudieron verse afectados por los fallos corregidos en la migración 034.
-- Ejecútalo en el SQL Editor de Supabase y revisa cada caso a mano; no modifica nada.

-- 1) Sesiones cuya ruta final no coincide con la de su reserva (posible tramo encadenado o reserva mal enlazada).
select s.id as sesion, s.pilot, s.cs, s.plat, s.dep || '→' || s.arr as ruta_volada,
       coalesce(r.data->>'fromI', r.data->>'from') || '→' || coalesce(r.data->>'toI', r.data->>'to') as ruta_reserva,
       round(s.nm) as nm_reales, (r.data->>'nm') as nm_reserva, s.state, s.log_id
from public.net_sessions s
join public.nx_docs r on r.coll = 'res' and r.id = s.res_id
where s.state = 'done'
  and (upper(coalesce(r.data->>'fromI', r.data->>'from')) <> upper(coalesce(s.dep,''))
    or upper(coalesce(r.data->>'toI', r.data->>'to')) <> upper(coalesce(s.arr,'')))
order by s.first_seen desc;

-- 2) Registros de red con millas copiadas de la reserva y distintas de las voladas en más de un 20 %.
select l.id as registro, l.data->>'pilot' as piloto, l.data->>'cs' as callsign, l.data->>'from' || '→' || (l.data->>'to') as ruta,
       l.data->>'nm' as nm_registradas, round(s.nm) as nm_reales, l.data->>'status' as estado
from public.nx_docs l
join public.net_sessions s on s.log_id = l.id
where l.coll = 'log' and l.data->>'src' = 'net' and s.nm > 0
  and abs((l.data->>'nm')::numeric - s.nm) / s.nm > 0.2
order by l.updated_at desc;

-- 3) Reservas que quedaron sin usar mientras su piloto volaba otro tramo en la misma conexión.
select r.id as reserva, r.data->>'pilot' as piloto, r.data->>'from' || '→' || (r.data->>'to') as ruta, r.data->>'status' as estado
from public.nx_docs r
where r.coll = 'res' and r.data->>'status' in ('reserved','checkedin')
  and exists (select 1 from public.net_sessions s where s.pilot = r.data->>'pilot' and s.plat = upper(coalesce(r.data->>'platform',''))
              and s.state = 'done' and s.dep = upper(coalesce(r.data->>'fromI', r.data->>'from')) and s.arr = upper(coalesce(r.data->>'toI', r.data->>'to'))
              and s.res_id is distinct from r.id);
