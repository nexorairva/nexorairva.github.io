-- 062: CORREOS A PILOTOS desde Staff › Comunicación › Correos. Solo Admin. Idempotente.
-- · nx_mail_send(desde, asunto, html, ids, prueba): envía un correo a cada piloto ACTIVO de la lista (uno a uno, sin que vean a los demás) o, con
--   prueba = true, solo al correo del propio administrador. Los correos de los pilotos nunca salen al navegador: el servidor los lee de auth.users.
-- · Usa la misma integración de correo que ya envía las altas (Staff › Integraciones: dirección + clave). Solo cambia el remitente, que debe ser una
--   cuenta de @nexoraair.com. El script PHP del hosting valida además su propia lista de cuentas permitidas.
-- · Límites: 200 destinatarios por envío, asunto de hasta 150 caracteres y mensaje de hasta 20000.

create or replace function public.nx_mail_from(p_from text, p_to text, p_subject text, p_html text, p_name text default 'NEXORA AIR') returns boolean
language plpgsql security definer set search_path = public as $$
declare i jsonb; v_key text;
begin
  if coalesce(p_to,'') = '' then return false; end if;
  select d.data into i from public.nx_docs d
   where d.coll = 'intg' and coalesce(d.data->>'st','') <> 'Desactivada' and coalesce(d.data->>'url','') <> '' and coalesce(d.data->>'from','') <> ''
   order by d.updated_at desc limit 1;
  if i is null then return false; end if;
  v_key := coalesce(i->>'sec','');
  if v_key = '' then return false; end if;
  perform net.http_post(url := i->>'url',
    headers := jsonb_build_object('Authorization', case when v_key ~* '^bearer ' then v_key else 'Bearer ' || v_key end, 'Content-Type', 'application/json', 'User-Agent', 'NexoraAirVA/1.0'),
    body := jsonb_build_object('from', p_name || ' <' || p_from || '>', 'to', jsonb_build_array(p_to), 'subject', p_subject, 'html', p_html),
    timeout_milliseconds := 15000);
  return true;
exception when others then
  raise warning 'nx_mail_from: %', sqlerrm;
  return false;
end $$;
revoke all on function public.nx_mail_from(text,text,text,text,text) from public, anon, authenticated;

create or replace function public.nx_mail_send(p_from text, p_subject text, p_html text, p_ids text[], p_test boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_from text := lower(trim(coalesce(p_from,''))); v_sub text := regexp_replace(trim(coalesce(p_subject,'')), '[\r\n]+', ' ', 'g');
        r record; n int := 0; sk int := 0;
begin
  if not public.has_perm('admin') then raise exception 'permiso'; end if;
  if v_from !~ '^[a-z0-9._-]{2,40}@nexoraair\.com$' then raise exception 'remitente'; end if;
  if v_sub = '' or length(v_sub) > 150 then raise exception 'asunto'; end if;
  if coalesce(p_html,'') = '' or length(p_html) > 20000 then raise exception 'mensaje'; end if;
  if not exists (select 1 from public.nx_docs d where d.coll = 'intg' and coalesce(d.data->>'st','') <> 'Desactivada'
                  and coalesce(d.data->>'url','') <> '' and coalesce(d.data->>'from','') <> '' and coalesce(d.data->>'sec','') <> '') then
    raise exception 'sin_integracion';
  end if;
  if p_test then
    for r in select u.email from auth.users u where u.id = auth.uid() loop
      if public.nx_mail_from(v_from, r.email, '[PRUEBA] ' || v_sub, p_html) then n := n + 1; else sk := sk + 1; end if;
    end loop;
    return jsonb_build_object('sent', n, 'skipped', sk, 'test', true);
  end if;
  if coalesce(array_length(p_ids, 1), 0) = 0 then raise exception 'destinatarios'; end if;
  if array_length(p_ids, 1) > 200 then raise exception 'demasiados'; end if;
  for r in select u.email from public.profiles p join auth.users u on u.id = p.id
            where p.code = any(p_ids) and p.status = 'Active' and coalesce(u.email,'') <> '' loop
    if public.nx_mail_from(v_from, r.email, v_sub, p_html) then n := n + 1; else sk := sk + 1; end if;
  end loop;
  return jsonb_build_object('sent', n, 'skipped', sk + greatest(0, array_length(p_ids, 1) - n - sk), 'test', false);
end $$;
revoke all on function public.nx_mail_send(text,text,text,text[],boolean) from public, anon;
grant execute on function public.nx_mail_send(text,text,text,text[],boolean) to authenticated;
