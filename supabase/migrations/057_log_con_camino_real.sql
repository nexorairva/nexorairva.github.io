-- 057: al terminar un vuelo de la red, el camino real recorrido (net_sessions.trk, migración 054) se copia al registro del vuelo
-- (data->'trk' = [[lat,lon],…], aligerado a ≤ 120 puntos) para poder repetirlo en el mapa y generar la tarjeta para compartir.
-- Los vuelos anteriores a la 054 no lo tienen: la web dibuja entonces una ruta aproximada. Nunca falla ni impide cerrar el vuelo. Idempotente.
create or replace function public.nx_log_trk() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; stp int; t jsonb;
begin
  if new.log_id is null or new.trk is null then return null; end if;
  n := jsonb_array_length(new.trk);
  if n < 2 then return null; end if;
  stp := greatest(1, ceil(n / 120.0)::int);
  select coalesce(jsonb_agg(e order by i), '[]'::jsonb) into t
    from jsonb_array_elements(new.trk) with ordinality x(e, i) where (i - 1) % stp = 0 or i = n;
  update public.nx_docs set data = data || jsonb_build_object('trk', t), updated_at = now() where coll = 'log' and id = new.log_id;
  return null;
exception when others then
  raise warning 'nx_log_trk: %', sqlerrm;
  return null;
end $$;
revoke all on function public.nx_log_trk() from public, anon, authenticated;
drop trigger if exists net_sessions_logtrk on public.net_sessions;
create trigger net_sessions_logtrk after update of state, log_id on public.net_sessions
  for each row when (new.state = 'done' and new.log_id is not null) execute function public.nx_log_trk();
