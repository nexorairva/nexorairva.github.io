-- 059: DIAGNÓSTICO (Staff › Administración › Diagnóstico) + reenvío del aviso de noticias al ponerles banner después.
-- Todo lo que falla en la web (errores de la página, guardados rechazados, imágenes que no cargan, consultas del servidor) y en el servidor
-- (avisos de Discord rechazados, errores de disparadores, estado de las redes) queda en una lista que solo ve Admin. Se agrupa por error (cuenta veces,
-- primera y última vez) y se marca como resuelto o ignorado; si un error resuelto vuelve a aparecer, se reabre solo. Idempotente.

create table if not exists public.nx_diag_log (
  id bigint generated always as identity primary key,
  fp text not null unique,
  kind text not null, msg text not null, src text, route text, ua text, pilot text,
  n int not null default 1, first_at timestamptz not null default now(), last_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open','done','ignored')),
  note text, reopened int not null default 0
);
alter table public.nx_diag_log enable row level security;   -- sin políticas: solo se accede con las funciones de abajo
create index if not exists nx_diag_log_status on public.nx_diag_log(status, last_at desc);
create table if not exists public.nx_diag_state (k text primary key, v bigint not null default 0);
alter table public.nx_diag_state enable row level security;

-- registro desde el servidor (disparadores); no se puede llamar desde fuera
create or replace function public.nx_diag_srv(p_kind text, p_msg text, p_src text) returns void
language plpgsql security definer set search_path = public as $$
declare v_fp text := md5(coalesce(p_kind,'') || '|' || left(coalesce(p_msg,''), 200) || '|' || coalesce(p_src,''));
begin
  insert into public.nx_diag_log(fp, kind, msg, src) values (v_fp, left(coalesce(p_kind,'servidor'), 30), left(coalesce(p_msg,''), 500), left(coalesce(p_src,''), 300))
  on conflict (fp) do update set n = nx_diag_log.n + 1, last_at = now(),
    status = case when nx_diag_log.status = 'done' then 'open' else nx_diag_log.status end,
    reopened = nx_diag_log.reopened + (case when nx_diag_log.status = 'done' then 1 else 0 end);
exception when others then null;
end $$;
revoke all on function public.nx_diag_srv(text, text, text) from public, anon, authenticated;

-- aviso desde la web (cualquiera, también sin sesión): límites de tamaño y de filas para que no se pueda llenar la base
create or replace function public.nx_diag_report(p_kind text, p_msg text, p_src text default '', p_route text default '', p_pilot text default '', p_ua text default '') returns void
language plpgsql security definer set search_path = public as $$
declare v_kind text := left(coalesce(nullif(p_kind,''),'web'), 30); v_msg text := left(coalesce(p_msg,''), 500); v_fp text;
begin
  if v_msg = '' then return; end if;
  v_fp := md5(v_kind || '|' || left(v_msg, 200) || '|' || left(coalesce(p_src,''), 300));
  if not exists (select 1 from public.nx_diag_log where fp = v_fp) and (select count(*) from public.nx_diag_log) >= 1500 then return; end if;
  insert into public.nx_diag_log(fp, kind, msg, src, route, ua, pilot) values (v_fp, v_kind, v_msg, left(coalesce(p_src,''), 300), left(coalesce(p_route,''), 120), left(coalesce(p_ua,''), 160), left(coalesce(p_pilot,''), 20))
  on conflict (fp) do update set n = nx_diag_log.n + 1, last_at = now(),
    route = coalesce(nullif(excluded.route,''), nx_diag_log.route), pilot = coalesce(nullif(excluded.pilot,''), nx_diag_log.pilot),
    status = case when nx_diag_log.status = 'done' then 'open' else nx_diag_log.status end,
    reopened = nx_diag_log.reopened + (case when nx_diag_log.status = 'done' then 1 else 0 end);
exception when others then null;
end $$;
revoke all on function public.nx_diag_report(text, text, text, text, text, text) from public;
grant execute on function public.nx_diag_report(text, text, text, text, text, text) to anon, authenticated;

-- copia a la lista los avisos salientes (Discord, etc.) que el servidor rechazó, antes de que pg_net los borre (a los 10 min)
create or replace function public.nx_diag_harvest() returns void
language plpgsql security definer set search_path = public as $$
declare r record; v_last bigint; v_max bigint;
begin
  if to_regclass('net._http_response') is null then return; end if;
  select v into v_last from public.nx_diag_state where k = 'http_last'; v_last := coalesce(v_last, 0); v_max := v_last;
  for r in select id, status_code, timed_out, error_msg, left(coalesce(content,''), 300) as c from net._http_response
            where id > v_last and not exists (select 1 from public.net_reqs q where q.id = net._http_response.id)
              and (coalesce(status_code, 0) not between 200 and 299 or coalesce(timed_out, false) or error_msg is not null)
            order by id loop
    perform public.nx_diag_srv('servidor-http', 'Aviso saliente rechazado: HTTP ' || coalesce(r.status_code::text, '—') || coalesce(' · ' || r.error_msg, '') || case when r.timed_out then ' · tiempo agotado' else '' end || ' · ' || r.c, 'Discord u otra dirección externa');
    v_max := greatest(v_max, r.id);
  end loop;
  select coalesce(max(id), v_max) into v_max from net._http_response where id > v_max;
  insert into public.nx_diag_state(k, v) values ('http_last', greatest(v_max, v_last)) on conflict (k) do update set v = greatest(excluded.v, public.nx_diag_state.v);
exception when others then null;
end $$;
revoke all on function public.nx_diag_harvest() from public, anon, authenticated;

-- lista para el panel (solo Admin) + estado en vivo de las redes
create or replace function public.nx_diag_list(p_status text default 'open') returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  perform public.nx_diag_harvest();
  return jsonb_build_object(
    'rows', coalesce((select jsonb_agg(to_jsonb(x) order by x.last_at desc) from (
        select id, kind, msg, src, route, ua, pilot, n, first_at, last_at, status, note, reopened from public.nx_diag_log
         where p_status = 'all' or status = p_status order by last_at desc limit 400) x), '[]'::jsonb),
    'counts', (select coalesce(jsonb_object_agg(status, c), '{}'::jsonb) from (select status, count(*) c from public.nx_diag_log group by status) y),
    'live', coalesce((select jsonb_agg(jsonb_build_object('plat', d.plat, 'ts', d.ts, 'http', d.http, 'err', d.err, 'enabled', coalesce(c.enabled, false))) from public.net_diag d left join public.net_cfg c on c.plat = d.plat), '[]'::jsonb));
end $$;
revoke all on function public.nx_diag_list(text) from public, anon;
grant execute on function public.nx_diag_list(text) to authenticated;

create or replace function public.nx_diag_set(p_id bigint, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  if p_status = 'purge' then delete from public.nx_diag_log where status <> 'open' and last_at < now() - interval '1 day'; return; end if;
  if p_status not in ('open','done','ignored') then raise exception 'estado no válido'; end if;
  update public.nx_diag_log set status = p_status, note = coalesce(p_note, note) where id = p_id;
end $$;
revoke all on function public.nx_diag_set(bigint, text, text) from public, anon;
grant execute on function public.nx_diag_set(bigint, text, text) to authenticated;

do $$
begin
  if to_regnamespace('cron') is not null and to_regnamespace('net') is not null then
    perform cron.schedule('nx-diag-harvest', '* * * * *', 'select public.nx_diag_harvest()');
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Noticias → Discord: con banner y con reenvío si el banner se pone después de publicar (en los 60 min siguientes)
create table if not exists public.nx_news_sent (id text primary key, img boolean not null default false, ts timestamptz not null default now());
alter table public.nx_news_sent enable row level security;
create or replace function public.nx_on_news() returns trigger
language plpgsql security definer set search_path = public as $$
declare i jsonb; v_url text; v_ts bigint; v_img text; v_emb jsonb; v_has boolean; v_sent public.nx_news_sent%rowtype;
begin
  if new.coll <> 'news' or coalesce(new.data->>'aud','') <> 'public' then return null; end if;
  v_ts := coalesce(nullif(new.data->>'ts','')::numeric, 0)::bigint;
  v_img := coalesce(new.data->>'banner','');
  v_has := v_img ~* '^https://[^[:space:]"<>]+$';
  if TG_OP = 'INSERT' then
    if v_ts < (extract(epoch from now()) * 1000 - 600000)::bigint then return null; end if;
  else
    -- edición: solo si se acaba de añadir un banner a una noticia ya avisada sin imagen y publicada hace menos de 1 h
    if not v_has or v_ts < (extract(epoch from now()) * 1000 - 3600000)::bigint then return null; end if;
    select * into v_sent from public.nx_news_sent where id = new.id;
    if not found or v_sent.img then return null; end if;
  end if;
  select d.data into i from public.nx_docs d
   where d.coll = 'intg' and coalesce(d.data->>'st','') <> 'Desactivada'
     and d.data->>'k' = 'webhook' and lower(coalesce(d.data->>'n','')) like '%discord%'
     and coalesce(d.data->>'url','') ~* '^https://(discord|discordapp)\.com/api/webhooks/'
   order by d.updated_at desc limit 1;
  if i is null then return null; end if;
  v_url := i->>'url';
  v_emb := jsonb_build_object(
        'title', left(coalesce(new.data->>'n',''), 250), 'description', left(coalesce(new.data->>'b',''), 1800), 'color', 8312609,
        'url', 'https://nexoraair.com/#noticias',
        'footer', jsonb_build_object('text', 'NEXORA AIR · Noticias'),
        'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  if v_has then v_emb := v_emb || jsonb_build_object('image', jsonb_build_object('url', v_img)); end if;
  perform net.http_post(url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'User-Agent', 'NexoraAirVA/1.0'),
    body := jsonb_build_object('username', 'NEXORA AIR', 'allowed_mentions', jsonb_build_object('parse', jsonb_build_array()), 'embeds', jsonb_build_array(v_emb)),
    timeout_milliseconds := 15000);
  insert into public.nx_news_sent(id, img) values (new.id, v_has) on conflict (id) do update set img = excluded.img, ts = now();
  return null;
exception when others then
  raise warning 'nx_on_news: %', sqlerrm;
  perform public.nx_diag_srv('servidor', 'nx_on_news: ' || sqlerrm, 'disparador noticias → Discord');
  return null;
end $$;
revoke all on function public.nx_on_news() from public, anon, authenticated;
drop trigger if exists nx_news_discord on public.nx_docs;
create trigger nx_news_discord after insert on public.nx_docs
  for each row when (new.coll = 'news') execute function public.nx_on_news();
drop trigger if exists nx_news_discord_upd on public.nx_docs;
create trigger nx_news_discord_upd after update on public.nx_docs
  for each row when (new.coll = 'news' and old.data->>'banner' is distinct from new.data->>'banner') execute function public.nx_on_news();

-- ---------------------------------------------------------------------------------------------------------------
-- Disparador de marketing (la misma función de la 056) ahora anota en el diagnóstico si falla
create or replace function public.nx_on_marketing() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  i jsonb; v_url text; v_name text; v_code text; v_key text; v_title text; v_desc text; v_now bigint;
  v_ts bigint; v_long constant numeric := 3000; v_every constant int := 10; v_first boolean := false;
begin
  v_now := (extract(epoch from now()) * 1000)::bigint;
  if new.coll = 'tx' then
    if coalesce(new.data->>'ref','') !~ '^(tour|ev):' then return null; end if;
    v_ts := coalesce(nullif(new.data->>'ts','')::numeric, 0)::bigint;
    v_code := new.data->>'pilot';
    v_key := 'tx:' || v_code || ':' || (new.data->>'ref');
    v_title := case when new.data->>'ref' like 'tour:%' then '🏆 Tour completado' else '🎉 Evento completado' end;
  elsif new.coll = 'log' then
    if coalesce(new.data->>'status','') <> 'Completado' then return null; end if;
    v_ts := coalesce(nullif(new.data->>'arrTs','')::numeric, 0)::bigint;
    v_code := new.data->>'pilot';
    if not exists (select 1 from public.nx_docs d where d.coll = 'log' and d.data->>'pilot' = v_code and d.data->>'status' = 'Completado' and d.id <> new.id) then
      v_first := true; v_key := 'first:' || v_code; v_title := '✈️ ¡Primer vuelo!';
    elsif coalesce((new.data->>'nm')::numeric, 0) >= v_long then
      v_key := 'long:' || new.id; v_title := '🌍 Vuelo de largo radio';
    elsif (select count(*) from public.nx_docs d where d.coll = 'log' and d.data->>'status' = 'Completado') % v_every = 0 then
      v_key := 'every:' || new.id; v_title := '⭐ Vuelo de la comunidad';
    else return null; end if;
  else return null; end if;
  if v_ts < v_now - 600000 then return null; end if;
  select d.data into i from public.nx_docs d
   where d.coll = 'intg' and coalesce(d.data->>'st','') <> 'Desactivada'
     and d.data->>'k' = 'webhook' and lower(coalesce(d.data->>'n','')) like '%spotters%'
     and coalesce(d.data->>'url','') ~* '^https://(discord|discordapp)\.com/api/webhooks/'
   order by d.updated_at desc limit 1;
  if i is null then return null; end if;
  insert into public.nx_mkt_sent(k) values (v_key) on conflict do nothing;
  if not found then return null; end if;   -- ya avisado
  select coalesce(nullif(trim(p.data->>'name'), ''), v_code) into v_name from public.profiles p where p.code = v_code;
  v_name := coalesce(v_name, v_code);
  if new.coll = 'tx' then
    v_desc := '**' || v_name || '** (' || v_code || ') ha completado «' || regexp_replace(coalesce(new.data->>'why',''), '^[^:]*:\s*', '') || '»'
      || case when coalesce((new.data->>'pts')::numeric, 0) > 0 then ' y suma **+' || (new.data->>'pts') || ' puntos**' else '' end || '. ¡Enhorabuena!';
  elsif v_first then
    v_desc := '**' || v_name || '** (' || v_code || ') ha completado su primer vuelo con NEXORA AIR: **' || coalesce(new.data->>'from','') || ' → ' || coalesce(new.data->>'to','') || '**. ¡Bienvenido a bordo!';
  elsif v_key like 'every:%' then
    v_desc := '**' || v_name || '** (' || v_code || ') ha completado **' || coalesce(new.data->>'from','') || ' → ' || coalesce(new.data->>'to','') || '**' || case when coalesce((new.data->>'nm')::numeric, 0) > 0 then ' · ' || round((new.data->>'nm')::numeric) || ' nm' else '' end || '. ¡Gracias por volar con NEXORA AIR!';
  else
    v_desc := '**' || v_name || '** (' || v_code || ') ha volado **' || coalesce(new.data->>'from','') || ' → ' || coalesce(new.data->>'to','') || '** · ' || round((new.data->>'nm')::numeric) || ' nm'
      || case when coalesce((new.data->>'mins')::numeric, 0) > 0 then ' · ' || (floor((new.data->>'mins')::numeric / 60))::int || ' h ' || lpad(((new.data->>'mins')::numeric % 60)::int::text, 2, '0') || ' min' else '' end || '.';
  end if;
  v_url := i->>'url';
  perform net.http_post(url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'User-Agent', 'NexoraAirVA/1.0'),
    body := jsonb_build_object(
      'username', 'NEXORA AIR',
      'allowed_mentions', jsonb_build_object('parse', jsonb_build_array()),
      'embeds', jsonb_build_array(jsonb_build_object(
        'title', left(v_title, 250), 'description', left(v_desc, 1800), 'color', 8312609,
        'url', 'https://nexoraair.com/',
        'footer', jsonb_build_object('text', 'NEXORA AIR · nexoraair.com'),
        'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))),
    timeout_milliseconds := 15000);
  return null;
exception when others then
  raise warning 'nx_on_marketing: %', sqlerrm;
  perform public.nx_diag_srv('servidor','nx_on_marketing: '||sqlerrm,'disparador marketing');
  return null;
end $$;
revoke all on function public.nx_on_marketing() from public, anon, authenticated;
