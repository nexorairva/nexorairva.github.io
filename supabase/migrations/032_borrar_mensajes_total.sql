-- Borrar mensajes de verdad: se elimina la fila (sin rastro «Mensaje eliminado»).
-- Si la conversación se queda sin mensajes, se elimina también.
-- Las denuncias conservan su extracto (nx_msg_reports no depende de la fila).
create or replace function public.nx_msg_delete(p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare v_th text;
begin
  if auth.uid() is null or not public.nx_msg_ok() then raise exception 'no_session'; end if;
  delete from public.nx_msgs where id = p_id and sender = auth.uid() returning thread_id into v_th;
  if v_th is null then raise exception 'no_msg'; end if;
  if not exists (select 1 from public.nx_msgs where thread_id = v_th) then
    delete from public.nx_threads where id = v_th;
  end if;
end $$;

-- Limpia los que ya estaban marcados como borrados con la migración 031
with d as (delete from public.nx_msgs where deleted returning thread_id)
delete from public.nx_threads t where t.id in (select thread_id from d)
  and not exists (select 1 from public.nx_msgs g where g.thread_id = t.id);

revoke all on function public.nx_msg_delete(text) from public;
grant execute on function public.nx_msg_delete(text) to authenticated;
