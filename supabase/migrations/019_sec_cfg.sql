-- 019: política de seguridad editable por los admin (colección secCfg): pública para leerla al registrarse, escritura solo admin
-- Idempotente. Equivale al cambio de coll_kind/coll_perm en schema.sql.
create or replace function public.coll_kind(c text) returns text language sql immutable as $$
  select case
    when c in ('fleet','tours','events','cal','chall','flights','news','social','partners','dl','notam','rew','brand','docs','ap','apo','routeCodes','remarks','site','types','rankCfg','secCfg') then 'public'
    when c in ('roles','res','log','tx','tut','lnk') then 'shared'
    when c in ('notes','tickets','inc','enroll','accept','delReq','revReq','redeem') then 'own'
    else 'secure'
  end
$$;
create or replace function public.coll_perm(c text) returns text language sql immutable as $$
  select case
    when c in ('fleet','ap','apo','types') then 'flota'
    when c in ('tours','events','cal','chall','flights','routeCodes','remarks','dl','rew','redeem','acal') then 'operaciones'
    when c in ('news','docs','notam','guide','tut','lnk') then 'noticias'
    when c = 'social' then 'redes'
    when c in ('brand','roles','secCfg') then 'admin'
    when c in ('res','log','tx','tickets','inc','notes') then 'revision'
    when c in ('accept','enroll','delReq','revReq','rankCfg') then 'pilotos'
    else 'sistema'
  end
$$;
