-- 041 · Verificación de vuelos de IVAO con el tracker de IVAO (API v2)
-- Para cada vuelo detectado en IVAO, busca la sesión del piloto en IVAO (mismo indicativo y horas solapadas)
-- y compara la duración. NO cambia el estado del vuelo ni sus horas: solo deja un aviso para el staff.
-- Requiere la clave de API de IVAO guardada en Vault con el nombre «ivao_api_key» (ver el final de este archivo).
-- Si no hay clave, la función no hace nada.

create table if not exists public.ivao_check (
  log_id text primary key,
  pilot text not null,
  cid text,
  cs text,
  state text not null default 'pending',   -- pending | ok | diff | none | error
  req_id bigint,
  req_at timestamptz,
  next_at timestamptz not null default now(),
  tries int not null default 0,
  our_mins int,
  ivao_mins int,
  sess_id bigint,
  note text,
  created_at timestamptz not null default now(),
  checked_at timestamptz
);
alter table public.ivao_check enable row level security;
drop policy if exists ivao_check_staff on public.ivao_check;
create policy ivao_check_staff on public.ivao_check for select using (public.is_staff());

create or replace function public.nx_ivao_check() returns void
language plpgsql security definer set search_path = public as $$
declare
  k text; r record; l record; d jsonb; j jsonb; it jsonb;
  v_status int; v_body text; v_rid bigint; v_vid text; v_hit jsonb;
  v_dep timestamptz; v_arr timestamptz; v_cs timestamptz; v_ce timestamptz;
  v_im int; v_om int; v_url text; n int := 0;
begin
  begin execute 'select decrypted_secret from vault.decrypted_secrets where name = $1 limit 1' into k using 'ivao_api_key';
  exception when others then k := null; end;
  if coalesce(k, '') = '' then return; end if;

  -- 1) Respuestas pendientes
  for r in select * from public.ivao_check where state = 'pending' and req_id is not null loop
    select status_code, content into v_status, v_body from net._http_response where id = r.req_id;
    if not found then
      if r.req_at < now() - interval '10 minutes' then   -- la respuesta se perdió: se vuelve a pedir
        update public.ivao_check set req_id = null, next_at = now() where log_id = r.log_id;
      end if;
      continue;
    end if;
    begin delete from net._http_response where id = r.req_id; exception when others then null; end;
    if v_status <> 200 then
      update public.ivao_check set req_id = null, tries = tries + 1, next_at = now() + interval '30 minutes',
             state = case when tries + 1 >= 3 then 'error' else 'pending' end,
             note = 'IVAO respondió HTTP ' || coalesce(v_status::text, '?'), checked_at = now() where log_id = r.log_id;
      continue;
    end if;
    begin j := v_body::jsonb; exception when others then
      update public.ivao_check set state = 'error', req_id = null, note = 'Respuesta de IVAO no válida', checked_at = now() where log_id = r.log_id;
      continue;
    end;
    select data into d from public.nx_docs where coll = 'log' and id = r.log_id;
    if d is null then delete from public.ivao_check where log_id = r.log_id; continue; end if;
    v_dep := to_timestamp((d->>'depTs')::numeric / 1000.0); v_arr := to_timestamp((d->>'arrTs')::numeric / 1000.0);
    v_hit := null;
    for it in select e from jsonb_array_elements(coalesce(j->'items', '[]'::jsonb)) e loop
      begin
        v_cs := (it->>'createdAt')::timestamptz; v_ce := coalesce(nullif(it->>'completedAt', '')::timestamptz, now());
      exception when others then continue; end;
      if upper(coalesce(it->>'callsign', '')) = upper(coalesce(r.cs, '')) and v_cs <= v_arr + interval '20 minutes' and v_ce >= v_dep - interval '20 minutes' then
        v_hit := it; exit;
      end if;
    end loop;
    if v_hit is null then
      if r.tries < 1 then   -- IVAO puede tardar en cerrar la sesión: se reintenta una vez más tarde
        update public.ivao_check set req_id = null, tries = tries + 1, next_at = now() + interval '1 hour', checked_at = now() where log_id = r.log_id;
      else
        update public.ivao_check set state = 'none', req_id = null, checked_at = now(),
               note = 'No se encontró una sesión de IVAO con este indicativo en esas horas' where log_id = r.log_id;
      end if;
      continue;
    end if;
    v_cs := (v_hit->>'createdAt')::timestamptz; v_ce := coalesce(nullif(v_hit->>'completedAt', '')::timestamptz, now());
    v_im := greatest(1, round(extract(epoch from (v_ce - v_cs)) / 60));
    v_om := coalesce((d->>'mins')::int, 0);
    -- IVAO cuenta la conexión entera (incluye tierra), así que puede superar al vuelo; se avisa solo si lo declarado es mayor que lo conectado
    -- o si la conexión es muy superior al vuelo
    update public.ivao_check set req_id = null, our_mins = v_om, ivao_mins = v_im, sess_id = (v_hit->>'id')::bigint, checked_at = now(),
      state = case when v_om > v_im + greatest(10, round(0.1 * v_im)) or v_im > v_om * 1.5 + 30 then 'diff' else 'ok' end,
      note = case when v_om > v_im + greatest(10, round(0.1 * v_im)) then 'El vuelo declarado dura más que la conexión en IVAO'
                  when v_im > v_om * 1.5 + 30 then 'La conexión en IVAO dura mucho más que el vuelo declarado' else null end
    where log_id = r.log_id;
  end loop;

  -- 2) Vuelos nuevos de IVAO sin comprobar (los de los últimos 14 días, terminados hace más de 30 min; se encolan hasta 5, pero se consultan de uno en uno)
  for l in
    select x.id, x.data from public.nx_docs x
     where x.coll = 'log' and x.data->>'platform' = 'IVAO' and x.data->>'src' = 'net'
       and (x.data->>'arrTs') ~ '^\d+$' and (x.data->>'depTs') ~ '^\d+$'
       and (x.data->>'arrTs')::numeric < extract(epoch from now() - interval '30 minutes') * 1000
       and (x.data->>'arrTs')::numeric > extract(epoch from now() - interval '14 days') * 1000
       and not exists (select 1 from public.ivao_check c where c.log_id = x.id)
     order by (x.data->>'arrTs')::numeric desc limit 5
  loop
    select nullif(regexp_replace(coalesce(q.data->>'ivao', ''), '\D', '', 'g'), '') into v_vid
      from public.profiles p join public.profile_private q on q.id = p.id where p.code = l.data->>'pilot' limit 1;
    insert into public.ivao_check(log_id, pilot, cid, cs, state, note, our_mins, checked_at)
      values (l.id, l.data->>'pilot', v_vid, upper(coalesce(l.data->>'cs', l.data->>'no', '')),
              case when v_vid is null then 'error' else 'pending' end, case when v_vid is null then 'El piloto no tiene ID de IVAO' end,
              nullif(l.data->>'mins', '')::int, case when v_vid is null then now() end);
  end loop;

  -- 3) Peticiones nuevas. IVAO bloquea la IP si se le pregunta demasiado: solo UNA petición por pasada (máx. 12 a la hora)
  --    y, si IVAO ha respondido con un error de acceso o de límite (401, 403, 429) en la última media hora, no se pide nada más.
  if exists (select 1 from public.ivao_check where checked_at > now() - interval '30 minutes' and note ~ 'HTTP (401|403|429)') then return; end if;
  for r in select * from public.ivao_check where state = 'pending' and req_id is null and next_at <= now() order by created_at limit 1 loop
    select data into d from public.nx_docs where coll = 'log' and id = r.log_id;
    continue when d is null;
    v_dep := to_timestamp((d->>'depTs')::numeric / 1000.0) - interval '2 hours'; v_arr := to_timestamp((d->>'arrTs')::numeric / 1000.0) + interval '2 hours';
    v_url := 'https://api.ivao.aero/v2/tracker/sessions?userId=' || r.cid || '&connectionType=PILOT&perPage=50'
          || '&from=' || to_char(v_dep at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') || '&to=' || to_char(v_arr at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
    select net.http_get(url := v_url, headers := jsonb_build_object('apiKey', k, 'User-Agent', 'NexoraAirVA/1.0 (+https://nexoraair.com)', 'Accept', 'application/json'),
                        timeout_milliseconds := 25000) into v_rid;
    update public.ivao_check set req_id = v_rid, req_at = now() where log_id = r.log_id;
  end loop;

  -- limpieza: las comprobaciones de más de 90 días
  delete from public.ivao_check where created_at < now() - interval '90 days';
end $$;
revoke all on function public.nx_ivao_check() from public, anon, authenticated;

do $$
begin
  if to_regnamespace('cron') is not null and to_regnamespace('net') is not null then
    perform cron.schedule('nx-ivao-check', '*/5 * * * *', 'select public.nx_ivao_check()');
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------
-- DESPUÉS de ejecutar esta migración, guarda la clave de IVAO una sola vez (en el SQL Editor de Supabase):
--   select vault.create_secret('PEGA_AQUI_LA_CLAVE_DE_IVAO', 'ivao_api_key');
-- Para cambiarla más adelante:
--   select vault.update_secret((select id from vault.secrets where name = 'ivao_api_key'), 'NUEVA_CLAVE');
-- Sin esa clave, la comprobación no se ejecuta. Para apagarla: select cron.unschedule('nx-ivao-check');
