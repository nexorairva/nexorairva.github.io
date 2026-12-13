-- Tours: se avisa al piloto cuando el plan de vuelo no lleva el remark del tour con su LEG.
--  · La reserva de una etapa guarda la clave del tour (tkey) y el LEG (los pone la web al reservar).
--  · Mientras vuela (o antes de despegar), aviso una sola vez por tramo si el plan no lleva el remark del tour + LEG.
--  · Al cerrar el vuelo, si seguía sin llevarlo, el aviso final dice que esa etapa NO cuenta todavía; el vuelo se valida igual y el staff puede añadir el remark en «Editar reporte».
--  · No cambia qué vuelos se validan ni que el remark sea obligatorio. Incluye también el cambio de 045 (IVAO). Idempotente.
alter table public.net_sessions add column if not exists tour_warn boolean not null default false;

create or replace function public.nx_tour_rmk_ok(p_rmk text, p_tkey text, p_leg int) returns boolean
language sql immutable as $$
  select coalesce(p_tkey,'') <> '' and p_leg is not null
     and regexp_replace(translate(upper(coalesce(p_rmk,'')), 'ÁÀÄÉÈËÍÌÏÓÒÖÚÙÜÑ', 'AAAEEEIIIOOOUUUN'), '[^A-Z0-9]', '', 'g') like '%' || upper(p_tkey) || '%'
     and regexp_replace(translate(upper(coalesce(p_rmk,'')), 'ÁÀÄÉÈËÍÌÏÓÒÖÚÙÜÑ', 'AAAEEEIIIOOOUUUN'), '[/_.:#-]', ' ', 'g')
         ~ ('(^|[[:space:]])(L ?E ?G|ETAPA|STAGE|TRAMO)( ?(N|NO|NUM|NUMERO))? ?0*' || p_leg || '([^0-9]|$)')
$$;

create or replace function public.nx_net_finish(p_sid text) returns void
language plpgsql security definer set search_path = public as $$
declare s public.net_sessions; res jsonb; v_uid uuid; mins int; an text[] := '{}'; v_type text; v_lid text;
        v_status text; e jsonb; types text[]; v_exact boolean := false; v_dist numeric; v_dest numeric; v_unk boolean := false; v_ic text; v_miss text; v_rmkmiss text := ''; v_tmiss boolean := false;
begin
  select * into s from public.net_sessions where id = p_sid and state = 'live';
  if not found then return; end if;
  if s.max_gs < 100 then   -- se conectó pero nunca llegó a volar
    -- se desconectó sin llegar a volar: la reserva vuelve a «check-in hecho» para que pueda reconectar, y se avisa al piloto
    if s.res_id is null then s.res_id := public.nx_find_res(s.pilot, s.dep, s.arr, s.plat); end if;
    if s.res_id is not null then
      select data into res from public.nx_docs where coll = 'res' and id = s.res_id;
      if res->>'status' = 'flying' then
        perform public.nx_res_touch(s.res_id, jsonb_build_object('status', 'checkedin'),
          'Desconexión de ' || s.plat || ' sin haber despegado: la reserva sigue activa, puedes volver a conectarte');
        perform public.nx_note(s.pilot, 'Te desconectaste de ' || s.plat || ' sin despegar. Tu reserva ' || coalesce(s.cs,'') || ' sigue activa: puedes volver a conectarte y volar.');
      end if;
    end if;
    update public.net_sessions set state = 'skipped', res_id = s.res_id where id = p_sid; return;
  end if;
  mins := greatest(1, round(extract(epoch from (s.last_seen - coalesce(s.dep_ts, s.first_seen))) / 60));
  select id into v_uid from public.profiles where code = s.pilot;
  if s.res_id is null then s.res_id := public.nx_find_res(s.pilot, s.dep, s.arr, s.plat); end if;
  if s.res_id is not null then select data into res from public.nx_docs where coll = 'res' and id = s.res_id; end if;
  select array_agg(distinct data->>'type') into types from public.nx_docs where coll = 'fleet';
  if res is not null then v_type := res->>'type';
  elsif s.ac is not null and s.ac = any(coalesce(types,'{}')) then v_type := s.ac;
  else v_type := coalesce(types[1], 'A20N'); an := array_append(an, 'Aeronave fuera de la flota: ' || coalesce(nullif(s.ac,''),'sin dato'));
  end if;
  v_exact := res is not null and upper(coalesce(res->>'fromI', res->>'from')) = upper(coalesce(s.dep,'')) and upper(coalesce(res->>'toI', res->>'to')) = upper(coalesce(s.arr,''));
  -- ¿acabó donde debía? Posición final frente al aeropuerto de llegada del plan o sus alternativos (si se conocen sus coordenadas)
  if s.lat is not null and s.lon is not null and coalesce(s.arr,'') <> '' then
    select min(public.nx_nm(s.lat, s.lon, p.lat, p.lon)), min(public.nx_nm(s.lat, s.lon, p.lat, p.lon)) filter (where p.icao = upper(s.arr))
      into v_dist, v_dest
      from public.nx_airport_pos p where p.icao in (upper(s.arr), upper(coalesce(s.alt_a,'')), upper(coalesce(s.alt_b,'')));
  end if;
  -- aeropuertos del plan sin coordenadas: se avisa al staff (colección 'apmiss') y no se acusa al piloto sin datos
  foreach v_ic in array array[upper(coalesce(s.arr,'')), upper(coalesce(s.alt_a,'')), upper(coalesce(s.alt_b,''))] loop
    if v_ic <> '' and not exists (select 1 from public.nx_airport_pos where icao = v_ic) then
      v_unk := true;
      insert into public.nx_docs(coll,id,owner,data) values ('apmiss', v_ic, null,
        jsonb_build_object('id', v_ic, 'icao', v_ic, 'cs', s.cs, 'n', 1, 'ts', public.nx_ms(now())))
      on conflict (coll,id) do update set updated_at = now(),
        data = nx_docs.data || jsonb_build_object('n', coalesce((nx_docs.data->>'n')::int, 0) + 1, 'cs', excluded.data->>'cs', 'ts', excluded.data->'ts');
    end if;
  end loop;
  if coalesce(s.gs,0) >= 80 then
    an := array_append(an, ('Desconexión en vuelo: no se detectó el aterrizaje' || case when v_dest is not null then ' (a ' || round(v_dest) || ' nm de ' || upper(s.arr) || ')' else '' end)::text);
  elsif v_dist is not null and v_dist > 10 and not v_unk then
    an := array_append(an, ('No terminó en el aeropuerto de llegada ni en su alternativo (a ' || round(coalesce(v_dest, v_dist)) || ' nm de ' || upper(s.arr) || ')')::text);
  end if;
  if coalesce(s.arr,'') = '' then an := array_append(an, 'Sin plan de vuelo con aeropuerto de llegada'::text); end if;
  if s.plat = 'IVAO' then   -- remark obligatorio de la VA en IVAO
    v_miss := concat_ws(' ', case when coalesce(s.rmk,'') !~* '(^|[[:space:]/])IVAOVA/NXR([[:space:]/]|$)' then 'IVAOVA/NXR' end, case when coalesce(s.rmk,'') !~* '(^|[[:space:]/])RADIO/NEXO([[:space:]/]|$)' then 'RADIO/NEXO' end);
    if v_miss <> '' then
      if res is not null then v_rmkmiss := v_miss;   -- coincide con una reserva: se valida igualmente y solo se avisa
      else an := array_append(an, ('Falta en las Observaciones del plan de IVAO: ' || v_miss)::text); end if;
    end if;
  end if;
  if res is not null and upper(coalesce(res->>'fromI', res->>'from')) <> upper(coalesce(s.dep,'')) then an := array_append(an, ('Aeropuerto de salida distinto al reservado (plan ' || coalesce(nullif(s.dep,''),'—') || ', reserva ' || coalesce(res->>'fromI', res->>'from') || ')')::text); end if;
  if res is not null and upper(coalesce(res->>'toI', res->>'to')) <> upper(coalesce(s.arr,'')) then an := array_append(an, ('Aeropuerto de llegada distinto al reservado (plan ' || coalesce(nullif(s.arr,''),'—') || ', reserva ' || coalesce(res->>'toI', res->>'to') || ')')::text); end if;
  if mins < 10 or (res is not null and mins < greatest(5, 0.4 * coalesce((res->>'mins')::numeric, 0))) then an := array_append(an, 'Duración anormalmente corta'::text); end if;
  -- tour: la reserva de una etapa guarda la clave del tour y su LEG; si el plan no los lleva, la etapa no contará (se avisa; no cambia la validación del vuelo)
  v_tmiss := res is not null and coalesce(res->>'tkey','') <> '' and not public.nx_tour_rmk_ok(s.rmk, res->>'tkey', nullif(res->>'leg','')::int);
  v_status := case when cardinality(an) = 0 then 'Completado' else 'En revisión' end;
  v_lid := 'L' || substr(md5(p_sid), 1, 10);
  e := jsonb_build_object('id', v_lid, 'pilot', s.pilot, 'no', s.pilot, 'kind', coalesce(res->>'kind', 'official'),
        'from', upper(coalesce(nullif(s.dep,''), res->>'from', '----')), 'to', upper(coalesce(nullif(s.arr,''), res->>'to', '----')),
        'type', v_type, 'platform', s.plat, 'depTs', public.nx_ms(coalesce(s.dep_ts, s.first_seen)), 'arrTs', public.nx_ms(s.last_seen),
        'mins', mins, 'nm', case when v_exact then coalesce((res->>'nm')::numeric, round(s.nm)) else round(s.nm) end,
        'status', v_status, 'session', 'S-' || upper(substr(md5(p_sid), 1, 6)),
        'sb', case when res is not null and (res->>'sbGen') is not null then 'ok' else 'none' end,
        'an', to_jsonb(an), 'pn', '', 'src', 'net', 'cs', s.cs, 'rmk', coalesce(s.rmk,''), 'rmkMiss', v_rmkmiss, 'tourMiss', v_tmiss);
  insert into public.nx_docs(coll,id,owner,data) values ('log', v_lid, v_uid, e) on conflict do nothing;
  if res is not null then
    perform public.nx_res_touch(s.res_id, jsonb_build_object('status', case when v_status = 'Completado' then 'closed' else 'review' end, 'entryId', v_lid),
      case when v_status = 'Completado' then 'Vuelo detectado en la red, finalizado y validado automáticamente' || case when v_rmkmiss <> '' then '. Aviso: faltaba en las Observaciones del plan de IVAO: ' || v_rmkmiss else '' end || case when v_tmiss then '. Aviso: el plan no llevaba el remark del tour con LEG ' || (res->>'leg') || ': la etapa no cuenta hasta que el staff lo corrija' else '' end else 'Vuelo finalizado en la red; en revisión: ' || array_to_string(an, ', ') end);
  end if;
  perform public.nx_note(s.pilot, case when v_status = 'Completado'
    then 'Tu vuelo ' || s.cs || ' ' || (e->>'from') || '→' || (e->>'to') || ' se ha detectado en ' || s.plat || ' y está validado. ¡Añadido a tu Logbook!' || case when v_rmkmiss <> '' then ' Ojo: tu plan de IVAO no llevaba en Observaciones ' || v_rmkmiss || '. Añádelo la próxima vez (en tu reserva tienes el remark completo).' else '' end || case when v_tmiss then ' IMPORTANTE: tu plan no llevaba el remark del tour con «LEG ' || (res->>'leg') || '», así que esa etapa NO cuenta todavía. Avisa al staff para que lo añada en tu reporte.' else '' end
    else 'Tu vuelo ' || s.cs || ' ' || (e->>'from') || '→' || (e->>'to') || ' está en revisión: ' || array_to_string(an, ', ') end);
  update public.net_sessions set state = 'done', log_id = v_lid, res_id = s.res_id where id = p_sid;
end $$;

create or replace function public.nx_net_ingest(p_plat text, p_feed jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare pl jsonb; r record; v_now timestamptz := now(); v_sid text; v_base text; v_ins boolean; n int := 0; v_code text; v_rid text; s record; ns0 record; v_legs int; v_miss text; v_rt text; v_rrow jsonb;
        v_tot int := 0; v_nxr int := 0; v_ok int := 0; v_un text := '';
begin
  pl := case when p_plat = 'VATSIM' then p_feed->'pilots' else coalesce(p_feed->'clients'->'pilots', p_feed->'pilots') end;
  if pl is null or jsonb_typeof(pl) <> 'array' or jsonb_array_length(pl) = 0 then
    insert into public.net_diag(plat,ts,pilots,nxr,matched,unmatched,err) values (p_plat,now(),0,0,0,'','El listado no trae la lista de pilotos (formato inesperado)')
      on conflict (plat) do update set ts=now(), pilots=0, nxr=0, matched=0, unmatched='', err=excluded.err;
    return 0;   -- listado vacío o con error: no tocar nada
  end if;
  v_tot := jsonb_array_length(pl);
  for r in
    select case when p_plat = 'VATSIM' then e->>'cid' else coalesce(e->>'userId', e->>'vid', e->>'id') end as cid,
           e->>'callsign' as cs,
           (case when p_plat = 'VATSIM' then e->>'latitude' else e#>>'{lastTrack,latitude}' end)::double precision as lat,
           (case when p_plat = 'VATSIM' then e->>'longitude' else e#>>'{lastTrack,longitude}' end)::double precision as lon,
           (case when p_plat = 'VATSIM' then e->>'altitude' else e#>>'{lastTrack,altitude}' end)::numeric::int as alt,
           (case when p_plat = 'VATSIM' then e->>'groundspeed' else e#>>'{lastTrack,groundSpeed}' end)::numeric::int as gs,
           upper(case when p_plat = 'VATSIM' then e#>>'{flight_plan,departure}' else e#>>'{flightPlan,departureId}' end) as dep,
           upper(case when p_plat = 'VATSIM' then e#>>'{flight_plan,arrival}' else e#>>'{flightPlan,arrivalId}' end) as arr,
           upper(case when p_plat = 'VATSIM' then e#>>'{flight_plan,aircraft_short}' else e#>>'{flightPlan,aircraftId}' end) as ac,
           (case when p_plat = 'VATSIM' then e->>'logon_time' else e->>'createdAt' end)::timestamptz as logon,
           nullif(btrim(case when p_plat = 'VATSIM' then e#>>'{flight_plan,remarks}' else e#>>'{flightPlan,remarks}' end), '') as rmk,
           upper(nullif(btrim(case when p_plat = 'VATSIM' then e#>>'{flight_plan,alternate}' else e#>>'{flightPlan,alternativeId}' end), '')) as alta,
           upper(nullif(btrim(case when p_plat = 'VATSIM' then null else e#>>'{flightPlan,alternative2Id}' end), '')) as altb
    from jsonb_array_elements(pl) e
    where (e->>'callsign') ~* '^NXR'
  loop
    v_nxr := v_nxr + 1; v_code := null;
    select p.code into v_code from public.profiles p join public.profile_private q on q.id = p.id
     where p.status in ('Active','Inactive')
       and nullif(regexp_replace(case when p_plat = 'VATSIM' then q.data->>'vatsim' else q.data->>'ivao' end, '\D', '', 'g'), '')
           = nullif(regexp_replace(coalesce(r.cid,''), '\D', '', 'g'), '') limit 1;
    if v_code is null then               -- indicativo de la aerolínea, pero el ID no es de ningún piloto activo
      if length(v_un) < 300 then v_un := v_un || case when v_un = '' then '' else ', ' end || coalesce(r.cs,'?') || ' (ID ' || coalesce(r.cid,'?') || ')'; end if;
      continue;
    end if;
    v_ok := v_ok + 1;
    v_base := p_plat || ':' || r.cid || ':' || coalesce(extract(epoch from r.logon)::bigint::text, 'x');
    -- una conexión puede cubrir varios tramos: se trabaja con el tramo vivo de esta conexión
    select * into ns0 from public.net_sessions where state = 'live' and (id = v_base or left(id, length(v_base) + 1) = v_base || '#') order by first_seen desc, id desc limit 1;
    if found then
      v_sid := ns0.id;
      -- plan distinto, en tierra y tras haber volado = empieza otro tramo: se cierra el anterior con SU ruta y se abre uno nuevo
      if ns0.max_gs >= 100 and coalesce(r.gs,0) < 40 and coalesce(r.dep,'') <> '' and coalesce(r.arr,'') <> ''
         and coalesce(ns0.dep,'') <> '' and coalesce(ns0.arr,'') <> '' and (r.dep <> ns0.dep or r.arr <> ns0.arr) then
        perform public.nx_net_finish(ns0.id);
        select count(*) into v_legs from public.net_sessions where id = v_base or left(id, length(v_base) + 1) = v_base || '#';
        v_sid := v_base || '#' || (v_legs + 1);
      end if;
    elsif exists (select 1 from public.net_sessions where id = v_base or left(id, length(v_base) + 1) = v_base || '#') then
      continue;   -- esa conexión ya se cerró (cortes largos de la red): no se reabre
    else
      v_sid := v_base;
    end if;
    insert into public.net_sessions as ns(id,plat,cid,pilot,cs,dep,arr,ac,logon,first_seen,last_seen,dep_ts,lat,lon,alt,gs,max_gs,rmk,alt_a,alt_b)
      values (v_sid,p_plat,r.cid,v_code,r.cs,r.dep,r.arr,r.ac,r.logon,v_now,v_now, case when coalesce(r.gs,0) >= 40 then v_now end, r.lat,r.lon,r.alt,r.gs,coalesce(r.gs,0),r.rmk,r.alta,r.altb)
    on conflict (id) do update set
      cs = excluded.cs, dep = coalesce(nullif(excluded.dep,''), ns.dep), arr = coalesce(nullif(excluded.arr,''), ns.arr), ac = coalesce(nullif(excluded.ac,''), ns.ac), rmk = coalesce(excluded.rmk, ns.rmk), alt_a = coalesce(excluded.alt_a, ns.alt_a), alt_b = coalesce(excluded.alt_b, ns.alt_b),
      nm = ns.nm + case when ns.lat is not null and excluded.lat is not null and coalesce(excluded.gs,0) >= 40 then public.nx_nm(ns.lat, ns.lon, excluded.lat, excluded.lon) else 0 end,
      dep_ts = coalesce(ns.dep_ts, case when coalesce(excluded.gs,0) >= 40 then v_now end),
      lat = excluded.lat, lon = excluded.lon, alt = excluded.alt, gs = excluded.gs, max_gs = greatest(ns.max_gs, coalesce(excluded.gs,0)),
      last_seen = v_now, miss = 0
      where ns.state = 'live'
    returning (xmax = 0) into v_ins;
    if v_ins then
      n := n + 1;
      perform public.nx_note(v_code, 'Vuelo ' || r.cs || ' detectado en ' || p_plat || '.');
    end if;
    -- IVAO: el plan debe llevar IVAOVA/NXR y RADIO/NEXO en Observaciones; se avisa al piloto una sola vez por tramo, mientras puede corregirlo
    if p_plat = 'IVAO' and coalesce(r.dep,'') <> '' and coalesce(r.arr,'') <> '' then
      v_miss := concat_ws(' ', case when coalesce(r.rmk,'') !~* '(^|[[:space:]/])IVAOVA/NXR([[:space:]/]|$)' then 'IVAOVA/NXR' end, case when coalesce(r.rmk,'') !~* '(^|[[:space:]/])RADIO/NEXO([[:space:]/]|$)' then 'RADIO/NEXO' end);
      if v_miss <> '' and exists (select 1 from public.net_sessions where id = v_sid and state = 'live' and not rmk_warn) then
        update public.net_sessions set rmk_warn = true where id = v_sid;
        perform public.nx_note(v_code, 'Tu plan de vuelo de IVAO (' || r.cs || ') no lleva en Observaciones: ' || v_miss || '. Añádelo (por ejemplo: IVAOVA/NXR RADIO/NEXO OPR/NEXORA AIR); en tu reserva tienes el remark completo.');
      end if;
    end if;
    -- enlace con la reserva: se reintenta en cada pasada hasta que el piloto presenta su plan de vuelo
    select res_id into v_rid from public.net_sessions where id = v_sid and state = 'live';
    if v_rid is null and coalesce(r.dep,'') <> '' and coalesce(r.arr,'') <> '' then
      v_rid := public.nx_find_res(v_code, r.dep, r.arr, p_plat);
      if v_rid is not null then
        update public.net_sessions set res_id = v_rid where id = v_sid;
        perform public.nx_res_touch(v_rid, jsonb_build_object('status', 'flying', 'flyTs', public.nx_ms(v_now), 'checkin', public.nx_ms(v_now), 'platform', p_plat),
          'Conexión detectada en ' || p_plat || ' (' || r.cs || '): auto check-in y seguimiento iniciado'
          || case when exists (select 1 from public.nx_docs where coll = 'res' and id = v_rid
                                 and upper(coalesce(data->>'fromI', data->>'from')) = r.dep and upper(coalesce(data->>'toI', data->>'to')) = r.arr) then ''
                  else '. Ruta distinta de la reservada (' || r.dep || ' → ' || r.arr || '): pasará a revisión al cerrar' end);
      end if;
    end if;
    -- tour: si la reserva es de una etapa de tour y el plan aún no lleva el remark del tour con su LEG, se avisa una sola vez por tramo mientras puede corregirlo
    select res_id into v_rt from public.net_sessions where id = v_sid and state = 'live';
    if v_rt is not null and exists (select 1 from public.net_sessions where id = v_sid and state = 'live' and not tour_warn) then
      select data into v_rrow from public.nx_docs where coll = 'res' and id = v_rt;
      if v_rrow is not null and coalesce(v_rrow->>'tkey','') <> '' and not public.nx_tour_rmk_ok(r.rmk, v_rrow->>'tkey', nullif(v_rrow->>'leg','')::int) then
        update public.net_sessions set tour_warn = true where id = v_sid;
        perform public.nx_note(v_code, 'Tu plan de vuelo (' || r.cs || ') no lleva el remark del tour con «LEG ' || (v_rrow->>'leg') || '»: sin él la etapa NO contará. Corrígelo en el plan; en tu reserva tienes el remark completo.');
      end if;
    end if;
    -- posición real para el mapa de vuelos en directo (se guarda en la reserva mientras vuela)
    update public.nx_docs set updated_at = now(),
      data = data || jsonb_build_object('trk', jsonb_build_object('lat', r.lat, 'lon', r.lon, 'alt', r.alt, 'gs', r.gs, 'cs', r.cs, 'ts', public.nx_ms(v_now)))
    where coll = 'res' and id = (select res_id from public.net_sessions where id = v_sid and state = 'live');
  end loop;
  insert into public.net_diag(plat,ts,pilots,nxr,matched,unmatched,err) values (p_plat,now(),v_tot,v_nxr,v_ok,v_un,null)
    on conflict (plat) do update set ts=now(), pilots=excluded.pilots, nxr=excluded.nxr, matched=excluded.matched, unmatched=excluded.unmatched, err=null;
  -- sesiones de esta red que ya no aparecen en el listado = el vuelo se ha cerrado en la red; margen de 3 pasadas (~3 min) por si se cae la conexión y vuelve
  update public.net_sessions set miss = miss + 1 where state = 'live' and plat = p_plat and last_seen < v_now;
  for s in select id from public.net_sessions where state = 'live' and plat = p_plat and miss >= 3 loop
    perform public.nx_net_finish(s.id);
  end loop;
  -- reservas que siguen «volando» sin ninguna sesión viva en esta red (desconexión antigua, sesión descartada…): vuelven a «check-in hecho»
  update public.nx_docs d set updated_at = now(),
    data = ((d.data - 'trk') || jsonb_build_object('status', 'checkedin'))
           || jsonb_build_object('log', coalesce(d.data->'log','[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', public.nx_ms(now()), 'text', 'Sin conexión en ' || p_plat || ': la reserva deja de figurar como en vuelo')))
   where d.coll = 'res' and d.data->>'status' = 'flying' and upper(coalesce(d.data->>'platform','')) = p_plat
     and not exists (select 1 from public.net_sessions x where x.res_id = d.id and x.state = 'live');
  return n;
end $$;
