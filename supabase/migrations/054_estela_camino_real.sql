-- 054: camino real recorrido de cada vuelo en directo (estela del mapa).
-- net_sessions.trk guarda [[lat,lon],…] con un punto cada ≥1,5 nm mientras el avión rueda/vuela (gs ≥ 40 kt); máx. ~500 puntos (al llegar se descarta uno de cada dos).
-- Lo rellena un trigger sobre net_sessions, así no se toca nx_net_ingest. nx_public_flights lo devuelve solo para vuelos en directo.
alter table public.net_sessions add column if not exists trk jsonb;
create or replace function public.nx_net_trk() returns trigger language plpgsql as $f$
declare n int; l jsonb;
begin
  if new.lat is null or new.lon is null or coalesce(new.gs,0) < 40 or coalesce(new.state,'live') <> 'live' then return new; end if;
  new.trk := coalesce(new.trk, '[]'::jsonb);
  n := jsonb_array_length(new.trk);
  if n > 0 then
    l := new.trk -> (n - 1);
    if public.nx_nm((l->>0)::double precision, (l->>1)::double precision, new.lat, new.lon) < 1.5 then return new; end if;
  end if;
  if n >= 500 then
    select coalesce(jsonb_agg(e order by i), '[]'::jsonb) into new.trk from jsonb_array_elements(new.trk) with ordinality t(e, i) where i % 2 = 1;
  end if;
  new.trk := new.trk || jsonb_build_array(jsonb_build_array(round(new.lat::numeric, 3), round(new.lon::numeric, 3)));
  return new;
end $f$;
drop trigger if exists net_sessions_trk on public.net_sessions;
create trigger net_sessions_trk before insert or update of lat, lon on public.net_sessions for each row execute function public.nx_net_trk();

create or replace function public.nx_public_flights(p_limit int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'st' desc, (x->>'ts')::bigint desc), '[]'::jsonb) from (
    select * from (
      select jsonb_build_object('id', s.id, 'cs', coalesce(nullif(s.cs,''), s.pilot), 'pilot', s.pilot, 'from', upper(coalesce(s.dep,'')), 'to', upper(coalesce(s.arr,'')),
             'type', coalesce(s.ac,''), 'plat', s.plat, 'ts', public.nx_ms(coalesce(s.dep_ts, s.first_seen)), 'st', 'live', 'lat', s.lat, 'lon', s.lon, 'gs', s.gs, 'gnd', s.max_gs < 30,
             'trk', s.trk,
             'rmk', case when s.pilot is not null and s.pilot = (select p.code from public.profiles p where p.id = auth.uid()) then s.rmk end) as x,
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
