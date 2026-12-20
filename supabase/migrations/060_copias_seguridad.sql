-- 060: COPIAS DE SEGURIDAD (Staff › Administración › Copias de seguridad, solo Admin).
-- Cada noche (03:15 UTC, pg_cron) se guarda una copia completa de los datos del VA: documentos (nx_docs: flota, tours, reservas, logbook, noticias, marca…),
-- perfiles de piloto (+ datos privados de plataforma), posiciones de aeropuertos y visitas. Se conservan las 7 últimas automáticas y las 10 últimas manuales.
-- NO incluye los mensajes privados entre pilotos (privacidad) ni las imágenes subidas al almacenamiento (bucket «downloads»; solo se guardan sus direcciones).
-- Desde el panel se puede crear una copia al momento, descargarla como archivo JSON (guárdala fuera de Supabase: una copia dentro de la misma base no protege
-- si se pierde el proyecto) y restaurar UNA colección concreta (p. ej. «news» si borras una noticia por error); antes de restaurar se hace otra copia automática. Idempotente.

create table if not exists public.nx_backups (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('auto','manual','pre-restore')),
  n_docs int not null default 0, n_profiles int not null default 0,
  data jsonb not null
);
alter table public.nx_backups enable row level security;   -- sin políticas: solo mediante las funciones de abajo
create index if not exists nx_backups_created on public.nx_backups(created_at desc);

create or replace function public.nx_backup_make(p_kind text default 'auto') returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_docs jsonb; v_prof jsonb; v_priv jsonb; v_ap jsonb; v_vis jsonb;
begin
  if p_kind not in ('auto','manual','pre-restore') then raise exception 'tipo no válido'; end if;
  select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) into v_docs from public.nx_docs d;
  select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) into v_prof from public.profiles p;
  select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) into v_priv from public.profile_private p;
  select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) into v_ap from public.nx_airport_pos a;
  select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) into v_vis from public.site_visits v;
  insert into public.nx_backups(kind, n_docs, n_profiles, data)
    values (p_kind, jsonb_array_length(v_docs), jsonb_array_length(v_prof),
            jsonb_build_object('docs', v_docs, 'profiles', v_prof, 'profile_private', v_priv, 'airports', v_ap, 'visits', v_vis))
    returning id into v_id;
  -- retención
  delete from public.nx_backups where kind = 'auto' and id not in (select id from public.nx_backups where kind = 'auto' order by created_at desc limit 7);
  delete from public.nx_backups where kind <> 'auto' and id not in (select id from public.nx_backups where kind <> 'auto' order by created_at desc limit 10);
  return v_id;
exception when others then
  raise warning 'nx_backup_make: %', sqlerrm;
  perform public.nx_diag_srv('servidor', 'copia de seguridad (' || coalesce(p_kind,'?') || '): ' || sqlerrm, 'nx_backup_make');
  if p_kind <> 'auto' then raise; end if;
  return null;
end $$;
revoke all on function public.nx_backup_make(text) from public, anon, authenticated;

-- las que llama la web (comprueban que sea Admin)
create or replace function public.nx_backup_new() returns bigint
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  return public.nx_backup_make('manual');
end $$;
revoke all on function public.nx_backup_new() from public, anon;
grant execute on function public.nx_backup_new() to authenticated;

create or replace function public.nx_backup_list() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_cron boolean := false;
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  begin execute 'select exists (select 1 from cron.job where jobname = ''nx-backup-daily'')' into v_cron; exception when others then v_cron := false; end;
  return jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'created_at', b.created_at, 'kind', b.kind, 'n_docs', b.n_docs, 'n_profiles', b.n_profiles, 'bytes', pg_column_size(b.data)) order by b.created_at desc) from public.nx_backups b), '[]'::jsonb),
    'live_docs', (select count(*) from public.nx_docs),
    'live_profiles', (select count(*) from public.profiles),
    'db_bytes', pg_database_size(current_database()),
    'cron', v_cron);
end $$;
revoke all on function public.nx_backup_list() from public, anon;
grant execute on function public.nx_backup_list() to authenticated;

-- trozos de una copia para descargarla (la parte «docs» sale sin credenciales ni enlaces secretos de las integraciones)
create or replace function public.nx_backup_part(p_id bigint, p_part text, p_from int default 0, p_n int default 500) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  if p_part not in ('docs','profiles','profile_private','airports','visits') then raise exception 'parte no válida'; end if;
  select coalesce(jsonb_agg(
      case when p_part = 'docs' and x.e->>'coll' = 'intg' then jsonb_set(x.e, '{data}', (x.e->'data') - 'sec' - 'url' - 'hd') else x.e end
      order by x.i), '[]'::jsonb) into v
    from (select e, i from public.nx_backups b, jsonb_array_elements(b.data->p_part) with ordinality t(e, i)
           where b.id = p_id and i > p_from and i <= p_from + least(greatest(p_n, 1), 1000)) x;
  return v;
end $$;
revoke all on function public.nx_backup_part(bigint, text, int, int) from public, anon;
grant execute on function public.nx_backup_part(bigint, text, int, int) to authenticated;

create or replace function public.nx_backup_colls(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('coll', c, 'n', n) order by c)
    from (select e->>'coll' c, count(*) n from public.nx_backups b, jsonb_array_elements(b.data->'docs') e where b.id = p_id group by 1) q), '[]'::jsonb);
end $$;
revoke all on function public.nx_backup_colls(bigint) from public, anon;
grant execute on function public.nx_backup_colls(bigint) to authenticated;

-- restaura UNA colección de nx_docs a como estaba en la copia (p_replace = true también borra lo creado después). Antes hace otra copia.
create or replace function public.nx_backup_restore(p_id bigint, p_coll text, p_replace boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_up int; v_del int := 0; v_pre bigint;
begin
  if not public.has_perm('admin') then raise exception 'sin permiso'; end if;
  if not exists (select 1 from public.nx_backups where id = p_id) then raise exception 'copia no encontrada'; end if;
  v_pre := public.nx_backup_make('pre-restore');
  create temp table _bk on commit drop as
    select e->>'coll' coll, e->>'id' id, nullif(e->>'owner','')::uuid owner, e->'data' data
      from public.nx_backups b, jsonb_array_elements(b.data->'docs') e where b.id = p_id and e->>'coll' = p_coll;
  insert into public.nx_docs(coll, id, owner, data, updated_at)
    select coll, id, owner, data, now() from _bk
    on conflict (coll, id) do update set data = excluded.data, owner = excluded.owner, updated_at = now();
  get diagnostics v_up = row_count;
  if p_replace then
    delete from public.nx_docs d where d.coll = p_coll and not exists (select 1 from _bk k where k.id = d.id);
    get diagnostics v_del = row_count;
  end if;
  return jsonb_build_object('restored', v_up, 'deleted', v_del, 'pre_backup', v_pre);
end $$;
revoke all on function public.nx_backup_restore(bigint, text, boolean) from public, anon;
grant execute on function public.nx_backup_restore(bigint, text, boolean) to authenticated;

do $$
begin
  if to_regnamespace('cron') is not null then
    perform cron.schedule('nx-backup-daily', '15 3 * * *', 'select public.nx_backup_make(''auto'')');
  end if;
end $$;
-- primera copia ahora mismo (para no esperar a la noche)
select public.nx_backup_make('auto');
