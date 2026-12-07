-- Hitos «Tal día como hoy» propios de la aerolínea (colección 'hitos' de nx_docs):
-- lectura pública (se muestran en la portada) y edición con el permiso de noticias.
create or replace function public.coll_kind(c text) returns text language sql immutable as $$
  select case
    when c in ('fleet','tours','events','cal','chall','flights','news','social','partners','dl','notam','rew','brand','docs','ap','apo','routeCodes','remarks','site','types','rankCfg','secCfg','hitos') then 'public'
    when c in ('roles','res','log','tx','tut','lnk') then 'shared'
    when c in ('notes','tickets','inc','enroll','accept','delReq','revReq','redeem') then 'own'
    else 'secure'
  end
$$;
create or replace function public.coll_perm(c text) returns text language sql immutable as $$
  select case
    when c in ('fleet','ap','apo','types') then 'flota'
    when c in ('tours','events','cal','chall','flights','routeCodes','remarks','dl','rew','redeem','acal') then 'operaciones'
    when c in ('news','notam','guide','tut','lnk','hitos') then 'noticias'
    when c = 'social' then 'redes'
    when c in ('brand','roles','secCfg','docs') then 'admin'
    when c in ('res','log','tx','inc','notes') then 'revision'
    when c = 'tickets' then 'soporte'
    when c in ('accept','enroll','delReq','revReq','rankCfg') then 'pilotos'
    else 'sistema'
  end
$$;
