-- 021: «Revisión y soporte» se separa: nuevo permiso «soporte» (tickets). «revision» queda para operaciones de vuelo e incidentes.
-- Idempotente. Equivale al cambio de coll_perm en schema.sql.
create or replace function public.coll_perm(c text) returns text language sql immutable as $$
  select case
    when c in ('fleet','ap','apo','types') then 'flota'
    when c in ('tours','events','cal','chall','flights','routeCodes','remarks','dl','rew','redeem','acal') then 'operaciones'
    when c in ('news','notam','guide','tut','lnk') then 'noticias'
    when c = 'social' then 'redes'
    when c in ('brand','roles','secCfg','docs') then 'admin'
    when c in ('res','log','tx','inc','notes') then 'revision'
    when c = 'tickets' then 'soporte'
    when c in ('accept','enroll','delReq','revReq','rankCfg') then 'pilotos'
    else 'sistema'
  end
$$;
-- los niveles que ya tenían «revision» conservan también «soporte» (se pueden quitar luego en Roles y permisos)
update public.nx_docs
   set data = jsonb_set(jsonb_set(data, '{perms}', (data->'perms') || '"soporte"'::jsonb), '{sd}', 'true'::jsonb)
 where coll = 'roles' and (data->'perms') ? 'revision' and not (data->'perms') ? 'soporte' and coalesce((data->>'sd')::boolean,false) = false;
