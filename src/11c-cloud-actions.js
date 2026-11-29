/* ===== acciones de cuenta en modo nube (Supabase Auth) ===== */
/* al volver desde el enlace del correo: formulario de nueva contraseña, o aviso si el enlace ya no vale */
function nxLinkNotice(){
  if(NX_REC&&CL.on&&CL.uid&&window.nxRecovery){window.nxRecovery();return}
  if(NX_ERR||NX_REC)modal(t('Enlace no válido o caducado','Link invalid or expired'),`<div class="pad stack"><p>${t('El enlace para cambiar la contraseña ya no es válido. Caducan a la hora y solo se pueden usar una vez. Pide uno nuevo y ábrelo en cuanto te llegue.','The password link is no longer valid. They expire after an hour and can only be used once. Request a new one and open it as soon as it arrives.')}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${CL.on?btn(t('Pedir un enlace nuevo','Request a new link'),'forgot','','pri'):''}${btn(t('Cerrar','Close'),'xm','','')}</div></div>`)}
function cloudHook(){if(!CL.on)return;
  const afterAuth=async()=>{const u=(await CL.sb.auth.getUser()).data.user;CL.uid=u?u.id:null;CL.email=u?u.email:'';await cloudPull()};
  const old={logout:A.logout,del:F.del};
  F.login=async d=>{remSet(!!d.get('rem'),d.get('user').trim().toLowerCase());const r=await CL.sb.auth.signInWithPassword({email:d.get('user').trim().toLowerCase(),password:d.get('pass')});
    if(!r.error&&d.get('rem')){try{if(window.PasswordCredential&&navigator.credentials)await navigator.credentials.store(new PasswordCredential({id:d.get('user').trim().toLowerCase(),password:d.get('pass'),name:d.get('user').trim().toLowerCase()}))}catch(e){}}   /* la contraseña la guarda el gestor del navegador, nunca la web */
    if(r.error)return err('login-err',t('Correo o contraseña incorrectos. Si tu solicitud fue rechazada, vuelve a registrarte.','Wrong email or password. If your request was rejected, sign up again.'));
    await afterAuth();const p=me();if(!p)return err('login-err',t('Tu perfil aún no existe. Inténtalo de nuevo.','Your profile does not exist yet. Try again.'));go(isStaff(p)?'s-dash':'portal')};
  F.reg=async d=>{const pl=d.get('platform'),id=pl==='VATSIM'?d.get('vatsim'):d.get('ivao');if(!id)return err('reg-err',t('Indica tu ID de ','Enter your ')+pl+t('.',' ID.'));
    if((d.get('pass')||'').length<8)return err('reg-err',t('La contraseña debe tener al menos 8 caracteres.','Password must be at least 8 characters.'));
    const cn=(d.get('code')||'').trim();if(cn&&!/^[0-9]{3,4}$/.test(cn))return err('reg-err',t('El ID son 3 o 4 cifras, o déjalo vacío.','The ID is 3 or 4 digits, or leave it empty.'));
    if(cn&&!(await codeFree(cn)))return err('reg-err',t('Ese ID de piloto ya está en uso. Elige otro.','That pilot ID is already taken. Choose another one.'));
    const r=await CL.sb.auth.signUp({email:d.get('email').trim().toLowerCase(),password:d.get('pass'),options:{data:{code:cn?'NXR'+cn:'',name:d.get('name').trim(),country:(d.get('country')||'').toUpperCase(),user:d.get('user').trim(),platform:pl,vatsim:d.get('vatsim')||'',ivao:d.get('ivao')||'',simbrief:d.get('simbrief')||''}}});
    if(r.error){if(cn&&!(await codeFree(cn)))return err('reg-err',t('Ese ID de piloto ya está en uso. Elige otro.','That pilot ID is already taken. Choose another one.'));return err('reg-err',r.error.message)}
    if(r.data.session){await afterAuth();go(isStaff(me())?'s-dash':'portal');toast(t('Cuenta creada. El staff revisará tu plataforma.','Account created. Staff will review your platform.'))}
    else{go('login');toast(t('Revisa tu correo para confirmar la cuenta.','Check your email to confirm the account.'))}};
  A.logout=async()=>{await CL.sb.auth.signOut();CL.uid=null;CL.email='';await cloudPull();go('inicio')};
  /* recuperar contraseña: correo con enlace (Supabase Auth) y formulario de nueva contraseña al volver */
  A.forgot=()=>{const em=(document.getElementById('login-user')||{}).value||'';modal(t('Recuperar contraseña','Recover password'),`<form data-f="forgot" class="form pad"><p class="full muted">${t('Escribe el correo con el que te registraste y te enviaremos un enlace para crear una contraseña nueva.','Enter the email you registered with and we will send you a link to create a new password.')}</p>${fld('forgot','email',t('Correo electrónico','Email'),'email','required autocomplete="email"',em)}<div class="full err" id="forgot-err" hidden></div><div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Enviar enlace','Send link')}</button>${btn(t('Cancelar','Cancel'),'xm','','')}</div></form>`)};
  F.forgot=async d=>{const em=(d.get('email')||'').trim().toLowerCase();if(!em)return;
    const r=await CL.sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname});
    if(r.error)return err('forgot-err',/rate|seconds|limit/i.test(r.error.message)?t('Espera unos minutos antes de pedir otro enlace.','Wait a few minutes before asking for another link.'):r.error.message);
    modal(t('Revisa tu correo','Check your email'),`<div class="pad stack"><p>${t('Si ese correo está registrado, te hemos enviado un enlace para crear una contraseña nueva. Puede tardar unos minutos; mira también en spam.','If that email is registered, we have sent you a link to create a new password. It may take a few minutes; check spam too.')}</p><div><button class="btn pri" data-a="xm">${t('Entendido','Got it')}</button></div></div>`)};
  window.nxRecovery=()=>{window.nxRecShown=1;modal(t('Crea tu nueva contraseña','Create your new password'),`<form data-f="newpw" class="form pad">${fld('newpw','new',t('Nueva contraseña (mín. 8)','New password (min. 8)'),'password','required minlength="8" autocomplete="new-password"')}${fld('newpw','new2',t('Repite la contraseña','Repeat the password'),'password','required minlength="8" autocomplete="new-password"')}<div class="full err" id="newpw-err" hidden></div><div class="full"><button class="btn pri" type="submit">${t('Guardar contraseña','Save password')}</button></div></form>`)};
  F.newpw=async d=>{const a=d.get('new')||'';if(a.length<8)return err('newpw-err',t('La contraseña debe tener al menos 8 caracteres.','Password must be at least 8 characters.'));if(a!==d.get('new2'))return err('newpw-err',t('Las contraseñas no coinciden.','Passwords do not match.'));
    const r=await CL.sb.auth.updateUser({password:a});if(r.error)return err('newpw-err',r.error.message);await CL.sb.auth.signOut();CL.uid=null;CL.email='';window.nxRecShown=0;await cloudPull();modal();go('login');toast(t('Contraseña cambiada. Ya puedes entrar con la nueva.','Password changed. You can now log in with the new one.'))};
  F.pw=async d=>{const r=await CL.sb.auth.updateUser({password:d.get('new')});if(r.error)return err('pw-err',r.error.message);await CL.sb.auth.signOut();CL.uid=null;await cloudPull();go('login');toast(t('Contraseña cambiada. Vuelve a entrar.','Password changed. Log in again.'))};
  F.del=async d=>{const r=await CL.sb.auth.signInWithPassword({email:CL.email,password:d.get('pass')});if(r.error)return err('del-err',t('Contraseña incorrecta.','Wrong password.'));return old.del(d)};
  /* rechazar una alta o eliminar una cuenta: se borra de verdad en Supabase (perfil, datos y usuario de acceso) */
  const rm=async(id,msg,audTxt)=>{const p=P_(id);if(!p||!p.uid)return;const r=await CL.sb.rpc('remove_pilot',{p_uid:p.uid});
    if(r.error){toast(t('No se pudo eliminar: ','Could not remove: ')+r.error.message);return}
    await cloudPull();aud(audTxt,id);save();modal();render();toast(msg)};
  F.drj=(d,f)=>rm(f.dataset.id,t('Solicitud rechazada. Tendrá que volver a registrarse.','Request rejected. They will have to sign up again.'),'Rechazó solicitud');
  A.deluser=id=>rm(id,t('Cuenta eliminada','Account deleted'),'Eliminó la cuenta');
  A.demo=()=>{}}
