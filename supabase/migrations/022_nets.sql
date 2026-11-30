-- 022: nueva colección «nets» (logos de las redes de vuelo, lateral izquierdo de la web). Pública en lectura; la edita el permiso «sistema» (igual que «partners»).
-- Idempotente. Equivale al cambio de coll_kind en schema.sql.
create or replace function public.coll_kind(c text) returns text language sql immutable as $$
  select case
    when c in ('fleet','tours','events','cal','chall','flights','news','social','partners','nets','dl','notam','rew','brand','docs','ap','apo','routeCodes','remarks','site','types','rankCfg','secCfg') then 'public'
    when c in ('roles','res','log','tx','tut','lnk') then 'shared'
    when c in ('notes','tickets','inc','enroll','accept','delReq','revReq','redeem') then 'own'
    else 'secure'
  end
$$;
