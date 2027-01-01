-- 068: «Eliminar conversación» en Mensajes. Quien la elimina deja de verla (sale de la conversación);
--      los demás participantes la conservan. Si no queda nadie, se borran también sus mensajes.
--      Si alguien le vuelve a escribir en un mensaje 1 a 1, se abre una conversación nueva.
--      Las denuncias conservan su extracto. Idempotente. No cambia tablas.
create or replace function public.nx_msg_leave(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.nx_msg_ok() then raise exception 'no_session'; end if;
  delete from public.nx_thread_members where thread_id = p_id and uid = auth.uid();
  if not found then raise exception 'no_thread'; end if;
  if not exists (select 1 from public.nx_thread_members where thread_id = p_id) then
    delete from public.nx_msgs where thread_id = p_id;
    delete from public.nx_threads where id = p_id;
  end if;
end $$;
revoke all on function public.nx_msg_leave(text) from public;
grant execute on function public.nx_msg_leave(text) to authenticated;
