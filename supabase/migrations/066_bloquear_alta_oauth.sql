-- 066: BLOQUEAR ALTAS POR DISCORD. Al activar el inicio de sesión con Discord en Supabase, cualquiera podría crear una cuenta saltándose el formulario
-- de alta. Esta función solo añade una comprobación al principio: si la cuenta nueva no viene del formulario (proveedor distinto de «email»), se rechaza.
-- No cambia tablas. Idempotente. Vincular Discord a una cuenta que ya existe NO crea usuarios, así que sigue funcionando.
-- Pegar en el editor SQL de Supabase.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean; md jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        v_code text; v_name text;
begin
  -- 066: las cuentas solo se crean con el formulario de alta de la web (correo y contraseña). Un inicio de sesión con Discord u otro proveedor
  -- NO crea cuenta nueva (el vínculo de Discord solo se añade a una cuenta que ya existe y no pasa por aquí).
  if coalesce(new.raw_app_meta_data->>'provider','email') <> 'email' then raise exception 'SOLO_ALTA_WEB'; end if;
  select not exists (select 1 from public.profiles) into first_user;
  -- ID elegido por el piloto en el alta (NXR + 3 o 4 cifras); si no viene, el siguiente libre
  v_code := upper(nullif(btrim(coalesce(md->>'code','')), ''));
  if v_code is null then v_code := public.next_pilot_code();
  elsif v_code !~ '^NXR[0-9]{3,4}$' then raise exception 'ID_NO_VALIDO';
  elsif exists (select 1 from public.profiles where code = v_code) then raise exception 'ID_EN_USO';
  end if;
  v_name := left(coalesce(md->>'name', split_part(new.email,'@',1)), 80);
  insert into public.profiles(id, code, status, rol, net_ok, data)
  values (new.id, v_code,
          case when first_user then 'Active' else 'Pending' end,
          case when first_user then 'admin' end, first_user,
          jsonb_build_object('name', v_name,
                             'country', left(coalesce(md->>'country',''), 2),
                             'user', left(coalesce(md->>'user', split_part(new.email,'@',1)), 40),
                             'platform', case when md->>'platform' in ('IVAO','VATSIM') then md->>'platform' else '' end,
                             'hub', 'LEMD', 'fav', '[]'::jsonb, 'favT', '[]'::jsonb, 'badges', '[]'::jsonb));
  insert into public.profile_private(id, data)
  values (new.id, jsonb_build_object('vatsim', left(coalesce(md->>'vatsim',''), 20),
                                     'ivao', left(coalesce(md->>'ivao',''), 20),
                                     'simbrief', left(coalesce(md->>'simbrief',''), 40)));
  -- Aviso al staff: una notificación (campana) para cada admin y cada nivel con permiso "pilotos".
  if not first_user then
    insert into public.nx_docs(coll, id, owner, data)
    select 'notes', x.nid, x.uid,
           jsonb_build_object('id', x.nid, 'to', x.code,
             'text', 'Nueva alta pendiente de revisión: ' || v_name || ' (' || v_code || ')',
             'en',   'New sign-up pending review: '       || v_name || ' (' || v_code || ')',
             'ts', (extract(epoch from now()) * 1000)::bigint, 'read', false, 'go', 's-pilotos')
    from (select pr.id as uid, pr.code, 'N-' || replace(gen_random_uuid()::text, '-', '') as nid
            from public.profiles pr
           where pr.id <> new.id
             and (pr.rol = 'admin'
                  or exists (select 1 from public.nx_docs d
                              where d.coll = 'roles' and d.id = pr.rol and d.data->'perms' ? 'pilotos'))) x;
  end if;
  if not first_user then
    perform public.nx_mail(new.email, 'Hemos recibido tu solicitud · NEXORA AIR',
      '<p>Hola ' || public.nx_esc(v_name) || ',</p><p>Hemos recibido tu solicitud de alta en NEXORA AIR con el ID <b>' || v_code || '</b>. Está <b>en revisión</b>: el staff la revisará y te avisaremos por correo cuando se apruebe.</p>'
      || '<p>We have received your NEXORA AIR sign-up request with ID <b>' || v_code || '</b>. It is <b>under review</b>; we will email you when it is approved.</p>');
  end if;
  return new;
end $$;
