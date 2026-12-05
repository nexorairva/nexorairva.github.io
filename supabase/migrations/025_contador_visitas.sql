-- Contador de visitas de la web pública: solo guarda un total por día (sin IP, sin cookies, sin datos personales).
-- Se ejecuta una vez en el SQL Editor de Supabase. Si no se ejecuta, la web simplemente no muestra el contador.
create table if not exists public.site_visits (day date primary key default current_date, n bigint not null default 0);
alter table public.site_visits enable row level security;   -- sin políticas: solo se toca desde la función de abajo
create or replace function public.nx_visit(p_count boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_total bigint; v_today bigint;
begin
  if p_count then
    insert into public.site_visits(day, n) values (current_date, 1) on conflict (day) do update set n = public.site_visits.n + 1;
  end if;
  select coalesce(sum(n), 0) into v_total from public.site_visits;
  select coalesce(n, 0) into v_today from public.site_visits where day = current_date;
  return jsonb_build_object('total', v_total, 'today', v_today);
end $$;
revoke all on function public.nx_visit(boolean) from public;
grant execute on function public.nx_visit(boolean) to anon, authenticated;
