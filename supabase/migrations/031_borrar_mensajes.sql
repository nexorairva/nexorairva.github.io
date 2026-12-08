-- Borrar mensajes enviados: el autor puede eliminar un mensaje suyo «para todos».
-- Se vacían el texto y la imagen y queda una marca «Mensaje eliminado» para no romper la conversación.
-- Las denuncias ya hechas conservan su extracto (nx_msg_reports.excerpt).
alter table public.nx_msgs add column if not exists deleted boolean not null default false;

create or replace function public.nx_msg_delete(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.nx_msg_ok() then raise exception 'no_session'; end if;
  update public.nx_msgs set body = '', img = '', deleted = true where id = p_id and sender = auth.uid() and not deleted;
  if not found then raise exception 'no_msg'; end if;
end $$;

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
        'last', (select jsonb_build_object('code', g.sender_code, 'body', left(g.body, 140), 'img', g.img <> '', 'ts', g.ts, 'del', g.deleted)
                 from public.nx_msgs g where g.thread_id = t.id order by g.ts desc limit 1),
        'unread', (select count(*) from public.nx_msgs g where g.thread_id = t.id and g.ts > m.last_read and g.sender <> v_uid and not g.deleted)
      ) as x
      from public.nx_thread_members m join public.nx_threads t on t.id = m.thread_id
      where m.uid = v_uid and m.archived = p_archived
      order by t.last_at desc limit 200) q), '[]'::jsonb);
end $$;

create or replace function public.nx_msg_thread(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.nx_msg_ok() then return '[]'::jsonb; end if;
  if not exists (select 1 from public.nx_thread_members where thread_id = p_id and uid = v_uid) then return '[]'::jsonb; end if;
  update public.nx_thread_members set last_read = (extract(epoch from now())*1000)::bigint where thread_id = p_id and uid = v_uid;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', sender_code, 'body', body, 'img', img, 'ts', ts, 'del', deleted) order by ts)
                   from (select * from public.nx_msgs where thread_id = p_id order by ts desc limit 300) z), '[]'::jsonb);
end $$;

create or replace function public.nx_msg_unread() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select count(*)::int from public.nx_thread_members m join public.nx_msgs g on g.thread_id = m.thread_id
    where m.uid = auth.uid() and not m.archived and g.ts > m.last_read and g.sender <> auth.uid() and not g.deleted
      and public.nx_msg_ok()), 0)
$$;

create or replace function public.nx_msg_thread_mod(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_perm('soporte') or not exists (select 1 from public.nx_msg_reports where thread_id = p_id) then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', sender_code, 'body', body, 'img', img, 'ts', ts, 'del', deleted) order by ts)
                   from (select * from public.nx_msgs where thread_id = p_id order by ts desc limit 100) z), '[]'::jsonb);
end $$;

revoke all on function public.nx_msg_delete(text) from public;
grant execute on function public.nx_msg_delete(text) to authenticated;
