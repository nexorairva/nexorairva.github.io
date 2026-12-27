-- 061: RESTAURAR TODO (Staff › Administración › Diagnóstico y herramientas › Copias). Solo Admin. Idempotente.
-- · nx_restore_all(copia, exacta): devuelve a como estaban TODOS los documentos, perfiles, datos privados y posiciones de aeropuertos de una copia guardada.
-- · nx_restore_begin() + nx_restore_chunk(parte, filas): lo mismo desde un archivo JSON descargado antes (por trozos). En los documentos de integraciones
--   el archivo no lleva credenciales: se FUSIONA con lo que ya hay, así que no las borra.
-- Mientras restaura se apagan los disparadores de usuario de esas tablas (para que no se reenvíen noticias a Discord ni correos de alta) y se vuelven a encender.
-- Los perfiles solo se restauran si su cuenta de acceso (auth.users) existe; las que no, se cuentan como «omitidas».
-- Antes de empezar siempre se hace otra copia («pre-restore»).

create or replace function public.nx_restore_rows(p_part text, p_rows jsonb, p_merge boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e jsonb; ok int := 0; sk int := 0; v_own uuid;
begin
  if p_part not in ('docs','profiles','profile_private','airports') then raise exception 'parte no válida'; end if;
  alter table public.nx_docs disable trigger user;
  alter table public.profiles disable trigger user;
  for e in select value from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    begin
      if p_part = 'docs' then
        v_own := nullif(e->>'owner','')::uuid;
        if v_own is not null and not exists (select 1 from auth.users where id = v_own) then v_own := null; end if;
        insert into public.nx_docs(coll, id, owner, data, updated_at) values (e->>'coll', e->>'id', v_own, e->'data', now())
          on conflict (coll, id) do update set
            data = case when p_merge and public.nx_docs.coll = 'intg' then public.nx_docs.data || excluded.data else excluded.data end,
            owner = excluded.owner, updated_at = now();
      elsif p_part = 'profiles' then
        if not exists (select 1 from auth.users where id = (e->>'id')::uuid) then sk := sk + 1; continue; end if;
        insert into public.profiles(id, code, status, rol, net_ok, h_adj, joined, data)
          values ((e->>'id')::uuid, e->>'code', coalesce(e->>'status','Pending'), nullif(e->>'rol',''), coalesce((e->>'net_ok')::boolean,false),
                  coalesce((e->>'h_adj')::numeric,0), coalesce((e->>'joined')::timestamptz, now()), coalesce(e->'data','{}'::jsonb))
          on conflict (id) do update set code = excluded.code, status = excluded.status, rol = excluded.rol, net_ok = excluded.net_ok,
            h_adj = excluded.h_adj, joined = excluded.joined, data = excluded.data;
      elsif p_part = 'profile_private' then
        insert into public.profile_private(id, data) values ((e->>'id')::uuid, coalesce(e->'data','{}'::jsonb))
          on conflict (id) do update set data = excluded.data;
      else
        insert into public.nx_airport_pos(icao, lat, lon) values (e->>'icao', (e->>'lat')::double precision, (e->>'lon')::double precision)
          on conflict (icao) do update set lat = excluded.lat, lon = excluded.lon;
      end if;
      ok := ok + 1;
    exception when others then sk := sk + 1;
    end;
  end loop;
  alter table public.nx_docs enable trigger user;
  alter table public.profiles enable trigger user;
  return jsonb_build_object('ok', ok, 'skipped', sk);
end $$;
revoke all on function public.nx_restore_rows(text, jsonb, boolean) from public, anon, authenticated;

create or replace function public.nx_restore_begin() returns bigint
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  return public.nx_backup_make('pre-restore');
end $$;
revoke all on function public.nx_restore_begin() from public, anon;
grant execute on function public.nx_restore_begin() to authenticated;

create or replace function public.nx_restore_chunk(p_part text, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  return public.nx_restore_rows(p_part, p_rows, true);
end $$;
revoke all on function public.nx_restore_chunk(text, jsonb) from public, anon;
grant execute on function public.nx_restore_chunk(text, jsonb) to authenticated;

create or replace function public.nx_restore_all(p_id bigint, p_replace boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_pre bigint; v_d jsonb; v_p jsonb; v_pp jsonb; v_a jsonb; r_d jsonb; r_p jsonb; r_pp jsonb; r_a jsonb; v_del int := 0;
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  select data->'docs', data->'profiles', data->'profile_private', data->'airports' into v_d, v_p, v_pp, v_a from public.nx_backups where id = p_id;
  if v_d is null then raise exception 'copia no encontrada'; end if;
  v_pre := public.nx_backup_make('pre-restore');
  r_d := public.nx_restore_rows('docs', v_d, false);
  r_p := public.nx_restore_rows('profiles', v_p, false);
  r_pp := public.nx_restore_rows('profile_private', v_pp, false);
  r_a := public.nx_restore_rows('airports', v_a, false);
  if p_replace then
    delete from public.nx_docs d
     where d.coll in (select distinct x->>'coll' from jsonb_array_elements(v_d) x)
       and not exists (select 1 from jsonb_array_elements(v_d) x where x->>'coll' = d.coll and x->>'id' = d.id);
    get diagnostics v_del = row_count;
  end if;
  return jsonb_build_object('docs', r_d, 'profiles', r_p, 'profile_private', r_pp, 'airports', r_a, 'deleted', v_del, 'pre_backup', v_pre);
end $$;
revoke all on function public.nx_restore_all(bigint, boolean) from public, anon;
grant execute on function public.nx_restore_all(bigint, boolean) to authenticated;
