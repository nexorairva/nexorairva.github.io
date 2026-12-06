-- Mensajería interna: hilos (1 a 1, grupo y avisos masivos del staff), mensajes con imagen opcional,
-- bloqueos y denuncias. Las tablas no tienen políticas: todo el acceso va por las funciones nx_msg_*
-- (security definer), que comprueban quién es cada uno.

create table if not exists public.nx_threads (
  id         text primary key,
  subject    text not null default '',
  kind       text not null default 'dm',           -- dm | group | broadcast
  created_by uuid not null,
  created_at bigint not null,
  last_at    bigint not null
);
create table if not exists public.nx_thread_members (
  thread_id text not null references public.nx_threads(id) on delete cascade,
  uid       uuid not null,
  code      text not null,
  last_read bigint not null default 0,
  archived  boolean not null default false,
  primary key (thread_id, uid)
);
create index if not exists nx_tm_uid on public.nx_thread_members(uid);
create table if not exists public.nx_msgs (
  id          text primary key,
  thread_id   text not null references public.nx_threads(id) on delete cascade,
  sender      uuid not null,
  sender_code text not null,
  body        text not null default '',
  img         text not null default '',
  ts          bigint not null
);
create index if not exists nx_msgs_thread on public.nx_msgs(thread_id, ts);
create table if not exists public.nx_blocks (
  blocker uuid not null, blocked uuid not null, ts bigint not null,
  primary key (blocker, blocked)
);
create table if not exists public.nx_msg_reports (
  id            text primary key,
  msg_id        text not null,
  thread_id     text not null,
  reporter_code text not null,
  reported_code text not null,
  reason        text not null default '',
  excerpt       text not null default '',
  ts            bigint not null,
  resolved      boolean not null default false
);
alter table public.nx_threads enable row level security;
alter table public.nx_thread_members enable row level security;
alter table public.nx_msgs enable row level security;
alter table public.nx_blocks enable row level security;
alter table public.nx_msg_reports enable row level security;

-- ¿La cuenta puede usar la mensajería? (activa y con sesión)
create or replace function public.nx_msg_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'Active' from public.profiles where id = auth.uid()), false)
$$;

-- Bandeja: hilos del usuario con el último mensaje, los participantes y los no leídos
create or replace function public.nx_msg_inbox(p_archived boolean default false) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.nx_msg_ok() then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(x order by (x->>'last_at')::bigint desc) from (
      select jsonb_build_object(
        'id', t.id, 'subject', t.subject, 'kind', t.kind, 'last_at', t.last_at, 'by', t.created_by = v_uid,
        'members', (select jsonb_agg(jsonb_build_object('code', m2.code, 'name', coalesce(pr.data->>'name', m2.code)))
                    from public.nx_thread_members m2 left join public.profiles pr on pr.id = m2.uid where m2.thread_id = t.id),
        'last', (select jsonb_build_object('code', g.sender_code, 'body', left(g.body, 140), 'img', g.img <> '', 'ts', g.ts)
                 from public.nx_msgs g where g.thread_id = t.id order by g.ts desc limit 1),
        'unread', (select count(*) from public.nx_msgs g where g.thread_id = t.id and g.ts > m.last_read and g.sender <> v_uid)
      ) as x
      from public.nx_thread_members m join public.nx_threads t on t.id = m.thread_id
      where m.uid = v_uid and m.archived = p_archived
      order by t.last_at desc limit 200) q), '[]'::jsonb);
end $$;

-- Mensajes de un hilo (y lo marca como leído)
create or replace function public.nx_msg_thread(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.nx_msg_ok() then return '[]'::jsonb; end if;
  if not exists (select 1 from public.nx_thread_members where thread_id = p_id and uid = v_uid) then return '[]'::jsonb; end if;
  update public.nx_thread_members set last_read = (extract(epoch from now())*1000)::bigint where thread_id = p_id and uid = v_uid;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', sender_code, 'body', body, 'img', img, 'ts', ts) order by ts)
                   from (select * from public.nx_msgs where thread_id = p_id order by ts desc limit 300) z), '[]'::jsonb);
end $$;

-- Total de mensajes sin leer (para el contador del menú)
create or replace function public.nx_msg_unread() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select count(*)::int from public.nx_thread_members m join public.nx_msgs g on g.thread_id = m.thread_id
    where m.uid = auth.uid() and not m.archived and g.ts > m.last_read and g.sender <> auth.uid()
      and public.nx_msg_ok()), 0)
$$;

-- Validación común de cuerpo e imagen
create or replace function public.nx_msg_clean(p_body text, p_img text) returns void
language plpgsql immutable as $$
begin
  if length(btrim(coalesce(p_body,''))) = 0 and coalesce(p_img,'') = '' then raise exception 'empty'; end if;
  if length(coalesce(p_body,'')) > 2000 then raise exception 'too_long'; end if;
  if coalesce(p_img,'') <> '' and (p_img !~ '^data:image/(jpeg|png|webp);base64,' or length(p_img) > 420000) then raise exception 'bad_image'; end if;
end $$;

-- Enviar: crea un hilo (o reutiliza el 1 a 1 existente). El staff puede escribir a cualquiera aunque lo bloqueen.
create or replace function public.nx_msg_send(p_to text[], p_subject text, p_body text, p_img text default '') returns text
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_me text; v_staff boolean; v_ids uuid[]; v_codes text[]; v_t text; v_now bigint := (extract(epoch from now())*1000)::bigint; v_kind text;
begin
  if v_uid is null or not public.nx_msg_ok() then raise exception 'no_session'; end if;
  perform public.nx_msg_clean(p_body, p_img);
  select code into v_me from public.profiles where id = v_uid;
  v_staff := public.is_staff();
  select coalesce(array_agg(id), '{}'), coalesce(array_agg(code), '{}') into v_ids, v_codes
    from public.profiles where code = any(p_to) and status = 'Active' and id <> v_uid;
  if coalesce(array_length(v_ids,1),0) = 0 then raise exception 'no_recipient'; end if;
  if array_length(v_ids,1) > 12 then raise exception 'too_many'; end if;
  if (select count(*) from public.nx_msgs where sender = v_uid and ts > v_now - 60000) >= 15 then raise exception 'rate'; end if;
  if not v_staff and exists (select 1 from public.nx_blocks b where b.blocker = any(v_ids) and b.blocked = v_uid) then raise exception 'blocked'; end if;
  if not v_staff and exists (select 1 from public.nx_blocks b where b.blocker = v_uid and b.blocked = any(v_ids)) then raise exception 'you_blocked'; end if;
  v_kind := case when array_length(v_ids,1) = 1 then 'dm' else 'group' end;
  if v_kind = 'dm' then   -- reutiliza el hilo 1 a 1 entre los dos
    select t.id into v_t from public.nx_threads t
      where t.kind = 'dm' and (select count(*) from public.nx_thread_members m where m.thread_id = t.id) = 2
        and exists (select 1 from public.nx_thread_members m where m.thread_id = t.id and m.uid = v_uid)
        and exists (select 1 from public.nx_thread_members m where m.thread_id = t.id and m.uid = v_ids[1]) limit 1;
  end if;
  if v_t is null then
    v_t := 'T' || substr(md5(random()::text || v_uid::text), 1, 10);
    insert into public.nx_threads(id, subject, kind, created_by, created_at, last_at) values (v_t, left(coalesce(p_subject,''), 120), v_kind, v_uid, v_now, v_now);
    insert into public.nx_thread_members(thread_id, uid, code, last_read) values (v_t, v_uid, v_me, v_now);
    insert into public.nx_thread_members(thread_id, uid, code) select v_t, p.id, p.code from public.profiles p where p.id = any(v_ids);
  else
    update public.nx_thread_members set archived = false where thread_id = v_t;
  end if;
  insert into public.nx_msgs(id, thread_id, sender, sender_code, body, img, ts) values ('M' || substr(md5(random()::text || v_t), 1, 12), v_t, v_uid, v_me, btrim(coalesce(p_body,'')), coalesce(p_img,''), v_now);
  update public.nx_threads set last_at = v_now where id = v_t;
  update public.nx_thread_members set last_read = v_now where thread_id = v_t and uid = v_uid;
  return v_t;
end $$;

-- Responder en un hilo del que se forma parte (los avisos masivos solo los contesta quien los envió)
create or replace function public.nx_msg_reply(p_id text, p_body text, p_img text default '') returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_me text; v_now bigint := (extract(epoch from now())*1000)::bigint; v_t public.nx_threads;
begin
  if v_uid is null or not public.nx_msg_ok() then raise exception 'no_session'; end if;
  perform public.nx_msg_clean(p_body, p_img);
  select * into v_t from public.nx_threads where id = p_id;
  if not found or not exists (select 1 from public.nx_thread_members where thread_id = p_id and uid = v_uid) then raise exception 'no_thread'; end if;
  if v_t.kind = 'broadcast' and v_t.created_by <> v_uid and not public.is_staff() then raise exception 'read_only'; end if;
  if (select count(*) from public.nx_msgs where sender = v_uid and ts > v_now - 60000) >= 15 then raise exception 'rate'; end if;
  if not public.is_staff() and v_t.kind = 'dm' and exists (
      select 1 from public.nx_thread_members m join public.nx_blocks b on b.blocker = m.uid and b.blocked = v_uid
      where m.thread_id = p_id and m.uid <> v_uid) then raise exception 'blocked'; end if;
  select code into v_me from public.profiles where id = v_uid;
  insert into public.nx_msgs(id, thread_id, sender, sender_code, body, img, ts) values ('M' || substr(md5(random()::text || p_id), 1, 12), p_id, v_uid, v_me, btrim(coalesce(p_body,'')), coalesce(p_img,''), v_now);
  update public.nx_threads set last_at = v_now where id = p_id;
  update public.nx_thread_members set last_read = v_now where thread_id = p_id and uid = v_uid;
  update public.nx_thread_members set archived = false where thread_id = p_id and uid <> v_uid;
end $$;

-- Aviso masivo del staff (requiere el permiso «noticias»): todos, un hub o solo el staff
create or replace function public.nx_msg_broadcast(p_scope text, p_val text, p_subject text, p_body text, p_img text default '') returns integer
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_me text; v_now bigint := (extract(epoch from now())*1000)::bigint; v_t text; v_n integer;
begin
  if v_uid is null or not public.has_perm('noticias') then raise exception 'no_perm'; end if;
  perform public.nx_msg_clean(p_body, p_img);
  select code into v_me from public.profiles where id = v_uid;
  v_t := 'T' || substr(md5(random()::text || v_uid::text), 1, 10);
  insert into public.nx_threads(id, subject, kind, created_by, created_at, last_at) values (v_t, left(coalesce(nullif(btrim(p_subject),''),'Aviso del staff'), 120), 'broadcast', v_uid, v_now, v_now);
  insert into public.nx_thread_members(thread_id, uid, code, last_read) values (v_t, v_uid, v_me, v_now);
  insert into public.nx_thread_members(thread_id, uid, code)
    select v_t, p.id, p.code from public.profiles p
    where p.status = 'Active' and p.id <> v_uid
      and (p_scope = 'all' or (p_scope = 'hub' and p.data->>'hub' = p_val) or (p_scope = 'staff' and p.rol is not null));
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'no_recipient'; end if;
  insert into public.nx_msgs(id, thread_id, sender, sender_code, body, img, ts) values ('M' || substr(md5(random()::text || v_t), 1, 12), v_t, v_uid, v_me, btrim(coalesce(p_body,'')), coalesce(p_img,''), v_now);
  return v_n;
end $$;

create or replace function public.nx_msg_archive(p_id text, p_on boolean) returns void
language sql security definer set search_path = public as $$
  update public.nx_thread_members set archived = p_on where thread_id = p_id and uid = auth.uid()
$$;

-- Bloquear / desbloquear a un piloto (no se puede bloquear al staff)
create or replace function public.nx_msg_block(p_code text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_t uuid; begin
  if auth.uid() is null then raise exception 'no_session'; end if;
  select id into v_t from public.profiles where code = p_code and rol is null;
  if v_t is null or v_t = auth.uid() then return; end if;
  if p_on then insert into public.nx_blocks(blocker, blocked, ts) values (auth.uid(), v_t, (extract(epoch from now())*1000)::bigint) on conflict do nothing;
  else delete from public.nx_blocks where blocker = auth.uid() and blocked = v_t; end if;
end $$;

create or replace function public.nx_msg_blocks() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(p.code), '[]'::jsonb) from public.nx_blocks b join public.profiles p on p.id = b.blocked where b.blocker = auth.uid()
$$;

-- Denunciar un mensaje: avisa al staff con permiso de soporte
create or replace function public.nx_msg_report(p_msg text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); g public.nx_msgs; v_me text; v_id text := 'R' || substr(md5(random()::text), 1, 10); s record;
begin
  if v_uid is null then raise exception 'no_session'; end if;
  select * into g from public.nx_msgs where id = p_msg;
  if not found or not exists (select 1 from public.nx_thread_members where thread_id = g.thread_id and uid = v_uid) then raise exception 'no_thread'; end if;
  select code into v_me from public.profiles where id = v_uid;
  insert into public.nx_msg_reports(id, msg_id, thread_id, reporter_code, reported_code, reason, excerpt, ts)
    values (v_id, g.id, g.thread_id, v_me, g.sender_code, left(coalesce(p_reason,''), 300), left(g.body, 300), (extract(epoch from now())*1000)::bigint);
  for s in select code from public.profiles where status = 'Active' and rol is not null loop
    if exists (select 1 from public.profiles pr where pr.code = s.code and (pr.rol = 'admin' or exists (select 1 from public.nx_docs d where d.coll = 'roles' and d.id = pr.rol and d.data->'perms' ? 'soporte'))) then
      perform public.nx_note(s.code, 'Mensaje denunciado: ' || v_me || ' denuncia a ' || g.sender_code || '. Revisa Mensajes → Moderación.');
    end if;
  end loop;
end $$;

create or replace function public.nx_msg_reports() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_perm('soporte') then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.ts desc) from (select * from public.nx_msg_reports order by ts desc limit 200) r), '[]'::jsonb);
end $$;

create or replace function public.nx_msg_resolve(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_perm('soporte') then raise exception 'no_perm'; end if;
  update public.nx_msg_reports set resolved = true where id = p_id;
end $$;

-- Staff con permiso de soporte: lee el hilo denunciado
create or replace function public.nx_msg_thread_mod(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_perm('soporte') or not exists (select 1 from public.nx_msg_reports where thread_id = p_id) then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', sender_code, 'body', body, 'img', img, 'ts', ts) order by ts)
                   from (select * from public.nx_msgs where thread_id = p_id order by ts desc limit 100) z), '[]'::jsonb);
end $$;

revoke all on function public.nx_msg_ok(), public.nx_msg_inbox(boolean), public.nx_msg_thread(text), public.nx_msg_unread(),
  public.nx_msg_clean(text,text), public.nx_msg_send(text[],text,text,text), public.nx_msg_reply(text,text,text),
  public.nx_msg_broadcast(text,text,text,text,text), public.nx_msg_archive(text,boolean), public.nx_msg_block(text,boolean),
  public.nx_msg_blocks(), public.nx_msg_report(text,text), public.nx_msg_reports(), public.nx_msg_resolve(text), public.nx_msg_thread_mod(text) from public;
grant execute on function public.nx_msg_inbox(boolean), public.nx_msg_thread(text), public.nx_msg_unread(),
  public.nx_msg_send(text[],text,text,text), public.nx_msg_reply(text,text,text), public.nx_msg_broadcast(text,text,text,text,text),
  public.nx_msg_archive(text,boolean), public.nx_msg_block(text,boolean), public.nx_msg_blocks(), public.nx_msg_report(text,text),
  public.nx_msg_reports(), public.nx_msg_resolve(text), public.nx_msg_thread_mod(text) to authenticated;
