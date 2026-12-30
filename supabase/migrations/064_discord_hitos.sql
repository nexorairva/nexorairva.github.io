-- 064: avisos a Discord de «¡Primer vuelo!» y «Vuelo de la comunidad» más fiables
--   · Primer vuelo: si el vuelo pasó por «En revisión», el aviso no salía al aprobarlo (el disparador solo miraba altas nuevas
--     y exigía que el vuelo fuera de hace menos de 10 min). Ahora también se dispara cuando un vuelo pasa a «Completado»
--     y acepta vuelos de hasta 7 días de antigüedad en ese caso. Sigue avisando una sola vez por piloto (tabla nx_mkt_sent).
--   · Vuelo de la comunidad: antes salía 1 de cada 10 vuelos de toda la compañía (con muchos pilotos, muy seguido).
--     Ahora como máximo uno cada 24 horas (v_gap): el primer vuelo completado después de ese plazo. Para cambiar el plazo, edita v_gap.
-- Idempotente. No cambia tablas.
create or replace function public.nx_on_marketing() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  i jsonb; v_url text; v_name text; v_code text; v_key text; v_title text; v_desc text; v_now bigint;
  v_ts bigint; v_long constant numeric := 3000; v_gap constant interval := interval '24 hours'; v_first boolean := false; v_win bigint;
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
    if TG_OP = 'UPDATE' and coalesce(old.data->>'status','') = 'Completado' then return null; end if;   -- solo cuando pasa a Completado
    v_ts := coalesce(nullif(new.data->>'arrTs','')::numeric, 0)::bigint;
    v_code := new.data->>'pilot';
    if not exists (select 1 from public.nx_docs d where d.coll = 'log' and d.data->>'pilot' = v_code and d.data->>'status' = 'Completado' and d.id <> new.id) then
      v_first := true; v_key := 'first:' || v_code; v_title := '✈️ ¡Primer vuelo!';
    elsif coalesce((new.data->>'nm')::numeric, 0) >= v_long then
      v_key := 'long:' || new.id; v_title := '🌍 Vuelo de largo radio';
    elsif not exists (select 1 from public.nx_mkt_sent m where m.k like 'every:%' and m.ts > now() - v_gap) then
      v_key := 'every:' || new.id; v_title := '⭐ Vuelo de la comunidad';   -- como mucho uno cada v_gap
    else return null; end if;
  else return null; end if;
  -- ventana: al insertar, 10 min (evita avisar de cosas antiguas); al aprobar un vuelo en revisión, 7 días (el vuelo pudo estar días esperando)
  v_win := case when TG_OP = 'UPDATE' then 604800000 else 600000 end;   -- (no va dentro del IF: PL/pgSQL cortaría la condición en el primer THEN)
  if v_ts < v_now - v_win then return null; end if;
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
drop trigger if exists nx_marketing_discord on public.nx_docs;
create trigger nx_marketing_discord after insert on public.nx_docs
  for each row when (new.coll in ('tx','log')) execute function public.nx_on_marketing();
drop trigger if exists nx_marketing_discord_upd on public.nx_docs;
create trigger nx_marketing_discord_upd after update on public.nx_docs
  for each row when (new.coll = 'log' and new.data->>'status' = 'Completado' and old.data->>'status' is distinct from new.data->>'status')
  execute function public.nx_on_marketing();
