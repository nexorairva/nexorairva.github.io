-- IVAO: si el vuelo coincide con una reserva (misma ruta y red) y solo falta IVAOVA/NXR o RADIO/NEXO en Observaciones, el vuelo se VALIDA solo (ya no pasa a «En revisión»)
--  y la reserva se cierra. Se avisa al piloto en su notificación y queda anotado en el vuelo (campo rmkMiss) y en el historial de la reserva. Sin reserva, sigue igual que antes (revisión). Idempotente.
create or replace function public.nx_net_finish(p_sid text) returns void
language plpgsql security definer set search_path = public as $$
declare s public.net_sessions; res jsonb; v_uid uuid; mins int; an text[] := '{}'; v_type text; v_lid text;
        v_status text; e jsonb; types text[]; v_exact boolean := false; v_dist numeric; v_dest numeric; v_unk boolean := false; v_ic text; v_miss text; v_rmkmiss text := '';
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
  v_status := case when cardinality(an) = 0 then 'Completado' else 'En revisión' end;
  v_lid := 'L' || substr(md5(p_sid), 1, 10);
  e := jsonb_build_object('id', v_lid, 'pilot', s.pilot, 'no', s.pilot, 'kind', coalesce(res->>'kind', 'official'),
        'from', upper(coalesce(nullif(s.dep,''), res->>'from', '----')), 'to', upper(coalesce(nullif(s.arr,''), res->>'to', '----')),
        'type', v_type, 'platform', s.plat, 'depTs', public.nx_ms(coalesce(s.dep_ts, s.first_seen)), 'arrTs', public.nx_ms(s.last_seen),
        'mins', mins, 'nm', case when v_exact then coalesce((res->>'nm')::numeric, round(s.nm)) else round(s.nm) end,
        'status', v_status, 'session', 'S-' || upper(substr(md5(p_sid), 1, 6)),
        'sb', case when res is not null and (res->>'sbGen') is not null then 'ok' else 'none' end,
        'an', to_jsonb(an), 'pn', '', 'src', 'net', 'cs', s.cs, 'rmk', coalesce(s.rmk,''), 'rmkMiss', v_rmkmiss);
  insert into public.nx_docs(coll,id,owner,data) values ('log', v_lid, v_uid, e) on conflict do nothing;
  if res is not null then
    perform public.nx_res_touch(s.res_id, jsonb_build_object('status', case when v_status = 'Completado' then 'closed' else 'review' end, 'entryId', v_lid),
      case when v_status = 'Completado' then 'Vuelo detectado en la red, finalizado y validado automáticamente' || case when v_rmkmiss <> '' then '. Aviso: faltaba en las Observaciones del plan de IVAO: ' || v_rmkmiss else '' end else 'Vuelo finalizado en la red; en revisión: ' || array_to_string(an, ', ') end);
  end if;
  perform public.nx_note(s.pilot, case when v_status = 'Completado'
    then 'Tu vuelo ' || s.cs || ' ' || (e->>'from') || '→' || (e->>'to') || ' se ha detectado en ' || s.plat || ' y está validado. ¡Añadido a tu Logbook!' || case when v_rmkmiss <> '' then ' Ojo: tu plan de IVAO no llevaba en Observaciones ' || v_rmkmiss || '. Añádelo la próxima vez (en tu reserva tienes el remark completo).' else '' end
    else 'Tu vuelo ' || s.cs || ' ' || (e->>'from') || '→' || (e->>'to') || ' está en revisión: ' || array_to_string(an, ', ') end);
  update public.net_sessions set state = 'done', log_id = v_lid, res_id = s.res_id where id = p_sid;
end $$;
