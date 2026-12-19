-- 050: permiso de staff «reportes» (editar y borrar reportes de vuelo).
-- Editar un reporte reescribe el vuelo del Logbook y lo derivado (puntos, avisos, reservas), que viven en las colecciones que protege «revision».
-- Por eso quien tenga «reportes» pasa también las comprobaciones de «revision» en la base de datos; en la web, aprobar o rechazar vuelos sigue
-- dependiendo solo de «revision». Es la misma función has_perm de siempre con una condición más. Idempotente.
create or replace function public.has_perm(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case
      when pr.rol = 'admin' then true
      when pr.rol is null   then false
      when p = 'admin'      then false
      else exists (select 1 from public.nx_docs d
                   where d.coll = 'roles' and d.id = pr.rol
                     and (d.data->'perms' ? p or (p = 'revision' and d.data->'perms' ? 'reportes')))
    end
    from public.profiles pr where pr.id = auth.uid()), false)
$$;
