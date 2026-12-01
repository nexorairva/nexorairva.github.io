-- Correo de alta aprobada: plantilla completa (ES + EN) con primeros pasos.
-- Solo reemplaza la función del trigger; no cambia tablas. (Pegar en el editor SQL de Supabase.)
create or replace function public.nx_on_profile_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_mail text; v_name text; v_html text; v_btn text;
begin
  if old.status = 'Pending' and new.status = 'Active' then
    select email into v_mail from auth.users where id = new.id;
    v_name := public.nx_esc(new.data->>'name');
    v_btn := 'display:inline-block;background:#7ED321;color:#06231A;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px';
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
      || '<li><b>Lee el manual del piloto</b> en el portal (Ayuda y soporte › Tutoriales): cómo reservar, volar, hacer el check-in y validar tus vuelos.</li>'
      || '<li><b>Únete a nuestro Discord</b> y pon tu apodo como «' || new.code || ' Tu nombre»: así saldrás conectado en la web y podrás resolver cualquier duda con la comunidad y el staff.</li>'
      || '<li><b>Personaliza tu carné</b> (opcional): puedes añadir la imagen que quieras en tu carné de piloto, no tiene por qué ser tu foto.</li>'
      || '<li><b>Reserva tu primer vuelo</b> y conéctate a la red de vuelo que prefieras.</li>'
      || '</ol>'
      || '<p style="margin:0 0 22px;text-align:center"><a href="https://nexoraair.com" style="' || v_btn || '">Entrar al portal</a></p>'
      || '<hr style="border:none;border-top:1px solid #dfe8e2;margin:0 0 16px">'
      || '<p style="margin:0 0 8px;color:#4a6357;font-size:14px"><b>Welcome aboard!</b> Your NEXORA AIR sign-up has been approved. Your pilot ID is <b>' || new.code || '</b>. Log in at <a href="https://nexoraair.com">nexoraair.com</a>, read the pilot manual (Help &amp; support › Tutorials), join our Discord with the nickname “' || new.code || ' Your name”, optionally add any image to your pilot ID card, and book your first flight.</p>'
      || '<p style="margin:0;color:#7b8d83;font-size:12px">NEXORA AIR es una aerolínea virtual sin ánimo de lucro. Solo simulación; no válida para vuelo real. / NEXORA AIR is a non-profit virtual airline. Simulation only.</p>'
      || '</div></div></div>';
    perform public.nx_mail(v_mail, 'Bienvenido a NEXORA AIR: tu alta ha sido aprobada', v_html);
  end if;
  return null;
end $$;
