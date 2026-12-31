-- 067: CORREO DE ALTA APROBADA, versión con el rol de Discord automático. Sustituye por completo a la de la migración 065 (sirve haya sido ejecutada o no).
-- · Ya no se pide avisar al staff para el rol: el piloto se une al Discord, entra en su Perfil › «Discord y rol de piloto», pulsa «Vincular Discord»
--   y recibe el rol de piloto solo.
-- · Mantiene el botón «Unirme al Discord» (invitación de Staff › Redes sociales), los tutoriales y el pie sin «sin ánimo de lucro».
-- Solo reemplaza la función del disparador; no cambia tablas. Idempotente. Pegar en el editor SQL de Supabase.
create or replace function public.nx_on_profile_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_mail text; v_name text; v_html text; v_btn text; v_dc text; v_dcb text := '';
begin
  if old.status = 'Pending' and new.status = 'Active' then
    select email into v_mail from auth.users where id = new.id;
    v_name := public.nx_esc(new.data->>'name');
    v_btn := 'display:inline-block;background:#7ED321;color:#06231A;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px';
    -- invitación de Discord guardada en Staff › Redes sociales (se ignora la dirección genérica de ejemplo)
    select d.data->>'url' into v_dc from public.nx_docs d
     where d.coll = 'social' and d.data->>'k' = 'discord' and coalesce(d.data->>'url','') ~* '^https?://'
       and coalesce(d.data->>'url','') !~* '^https?://(www\.)?discord\.com/?$'
     order by d.updated_at desc limit 1;
    if v_dc is not null then
      v_dcb := '<br><a href="' || public.nx_esc(v_dc) || '" style="display:inline-block;margin-top:8px;background:#5865F2;color:#ffffff;font-weight:700;text-decoration:none;padding:8px 16px;border-radius:999px;font-size:14px">Unirme al Discord</a>';
    end if;
    v_html :=
      '<div style="background:#f3f6f4;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#10231a">'
      || '<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden">'
      || '<div style="background:#06231A;padding:20px 24px"><span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:.12em">NEXORA <span style="color:#7ED321">AIR</span></span></div>'
      || '<div style="padding:24px">'
      || '<h2 style="margin:0 0 8px">¡Bienvenido a bordo, ' || v_name || '!</h2>'
      || '<p style="margin:0 0 16px">Tu alta ha sido <b>aprobada</b>. Ya puedes entrar con tu correo y tu contraseña.</p>'
      || '<div style="border:2px dashed #0B5E3B;border-radius:10px;padding:12px 16px;margin:0 0 18px;text-align:center"><div style="font-size:12px;letter-spacing:.14em;color:#4a6357">TU ID DE PILOTO</div><div style="font-size:26px;font-weight:700;letter-spacing:.08em;color:#0B5E3B">' || new.code || '</div></div>'
      || '<p style="margin:0 0 6px"><b>Tus primeros pasos</b></p>'
      || '<ol style="margin:0 0 20px;padding-left:20px;line-height:1.55">'
      || '<li><b>Empieza por los tutoriales del portal</b> (Ayuda y soporte › Tutoriales). Ahí encontrarás cómo funciona toda la web: cómo reservar y volar, cómo se validan tus vuelos de forma automática, tours, eventos y desafíos, tu logbook y estadísticas, las descargas (libreas y herramientas para pilotos), tu perfil y tu carné, y cómo pedir ayuda al staff.</li>'
      || '<li><b>Únete a nuestro Discord</b> y pon tu apodo como «' || new.code || ' Tu nombre»: así saldrás conectado en la web y podrás resolver cualquier duda con la comunidad y el staff.' || v_dcb || '</li>'
      || '<li><b>Recibe tu rol de piloto:</b> <a href="https://nexoraair.com/#p-perfil" style="color:#0B5E3B;font-weight:700">entra en tu Perfil</a> del portal (tarjeta «Discord y rol de piloto») y pulsa <b>Vincular Discord</b>. Si al entrar no te lleva al Perfil, búscalo en el menú. Recibirás automáticamente el rol de piloto de NEXORA AIR en el servidor.</li>'
      || '<li><b>Personaliza tu carné</b> (opcional): puedes añadir la imagen que quieras en tu carné de piloto, no tiene por qué ser tu foto.</li>'
      || '<li><b>Reserva tu primer vuelo</b> y conéctate a la red de vuelo que prefieras.</li>'
      || '</ol>'
      || '<p style="margin:0 0 22px;text-align:center"><a href="https://nexoraair.com" style="' || v_btn || '">Entrar al portal</a></p>'
      || '<hr style="border:none;border-top:1px solid #dfe8e2;margin:0 0 16px">'
      || '<p style="margin:0 0 8px;color:#4a6357;font-size:14px"><b>Welcome aboard!</b> Your NEXORA AIR sign-up has been approved. Your pilot ID is <b>' || new.code || '</b>. Log in at <a href="https://nexoraair.com">nexoraair.com</a> and start with the tutorials (Help &amp; support › Tutorials), which explain how the whole website works. Join our Discord with the nickname “' || new.code || ' Your name”, then <a href="https://nexoraair.com/#p-perfil">go to your Profile</a> in the portal (“Discord and pilot role” card) and press “Link Discord”: you will automatically get the NEXORA AIR pilot role. You can also add any image to your pilot ID card (optional). Then book your first flight.</p>'
      || '<p style="margin:0;color:#7b8d83;font-size:12px">NEXORA AIR es una aerolínea virtual. Solo simulación; no válida para vuelo real. / NEXORA AIR is a virtual airline. Simulation only; not valid for real-world flight.</p>'
      || '</div></div></div>';
    perform public.nx_mail(v_mail, 'Bienvenido a NEXORA AIR: tu alta ha sido aprobada', v_html);
  end if;
  return null;
end $$;
