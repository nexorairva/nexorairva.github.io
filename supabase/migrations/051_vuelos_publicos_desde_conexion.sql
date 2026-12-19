-- 051: los vuelos de la red salen en el panel y el mapa públicos desde que se conectan (con plan de vuelo), no solo desde que superan 30 kt.
-- Mientras no han superado 30 kt llevan gnd=true y la web los muestra «En tierra». Dejan de verse igual que antes: 10 minutos sin verlos en la red (desconexión).
-- Si se conectan y se desconectan sin volar, no queda ningún vuelo (nx_net_finish descarta las sesiones que no llegan a 100 kt). Solo reemplaza la función.
create or replace function public.nx_public_flights(p_limit int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'st' desc, (x->>'ts')::bigint desc), '[]'::jsonb) from (
    select * from (
      select jsonb_build_object('id', s.id, 'cs', coalesce(nullif(s.cs,''), s.pilot), 'pilot', s.pilot, 'from', upper(coalesce(s.dep,'')), 'to', upper(coalesce(s.arr,'')),
             'type', coalesce(s.ac,''), 'plat', s.plat, 'ts', public.nx_ms(coalesce(s.dep_ts, s.first_seen)), 'st', 'live', 'lat', s.lat, 'lon', s.lon, 'gs', s.gs, 'gnd', s.max_gs < 30) as x,
             s.last_seen as seen
        from public.net_sessions s
       where s.state = 'live' and s.last_seen > now() - interval '10 minutes'
         and coalesce(s.dep,'') <> '' and coalesce(s.arr,'') <> ''
      union all
      select jsonb_build_object('id', s.id, 'cs', coalesce(nullif(s.cs,''), s.pilot), 'pilot', s.pilot, 'from', l.data->>'from', 'to', l.data->>'to',
             'type', coalesce(l.data->>'type',''), 'plat', s.plat, 'ts', (l.data->>'depTs')::bigint, 'st', 'done'),
             s.last_seen
        from public.net_sessions s join public.nx_docs l on l.coll = 'log' and l.id = s.log_id
       where s.state = 'done' and l.data->>'status' = 'Completado' and s.last_seen > now() - interval '48 hours'
    ) q order by seen desc limit greatest(1, least(coalesce(p_limit,30), 60))
  ) z
$$;
