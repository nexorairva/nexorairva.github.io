/* ===== Discord: vincular la cuenta y recibir el rol de piloto =====
   El piloto pulsa «Vincular Discord» e inicia sesión con Discord (Supabase añade esa identidad a su cuenta; no crea otra cuenta).
   Después la web manda su sesión al script del hosting (api.nexoraair.com/discord-rol.php). Ese script NO se fía del navegador: pregunta a
   Supabase quién es la sesión, qué cuenta de Discord tiene vinculada y si su alta está aprobada, y solo entonces da el rol con el bot.
   Sin cambios de esquema ni claves en la web. */
const DR_URL='https://api.nexoraair.com/discord-rol.php';
const DRS={linked:null,busy:false,msg:'',ok:false,loading:false};
const drMsgs={rol_dado:['¡Listo! Ya tienes el rol de piloto en el Discord de NEXORA AIR.','Done! You now have the pilot role on the NEXORA AIR Discord.'],
  sin_vinculo:['Primero vincula tu cuenta de Discord.','Link your Discord account first.'],
  no_activo:['Tu alta todavía no está aprobada: cuando lo esté, vuelve a pulsar este botón.','Your sign-up is not approved yet: once it is, press this button again.'],
  no_en_servidor:['Todavía no estás en el servidor de Discord. Pulsa «Abrir Discord», únete y vuelve a pulsar este botón.','You are not on the Discord server yet. Press “Open Discord”, join and press this button again.'],
  espera:['Espera unos segundos y vuelve a intentarlo.','Wait a few seconds and try again.'],
  sesion:['Vuelve a iniciar sesión en la web y prueba otra vez.','Sign in to the website again and retry.']};
const drMsg=j=>{const m=drMsgs[j&&j.motivo];return m?t(m[0],m[1]):t('No se pudo dar el rol ahora mismo. Avisa al staff por Discord.','The role could not be given right now. Tell the staff on Discord.')+(j&&/^[a-z_]{3,20}$/.test(j.motivo||'')?' ['+j.motivo+']':'')};
/* nxPaint se aplaza hasta 8 s tras cualquier clic (para no molestar al escribir): aquí el piloto acaba de pulsar un botón y tiene que ver la respuesta al instante, salvo que esté escribiendo en un campo o haya una ventana abierta */
const drPaint=()=>{const a=document.activeElement;if((a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))||document.querySelector('#modal .bg')){if(typeof nxPaint==='function')nxPaint();return}const y=window.scrollY;render();if(window.scrollY!==y)window.scrollTo(0,y)};
async function drLoad(){if(DRS.loading||!CL.on||!CL.sb||!CL.uid)return;DRS.loading=true;
  try{const r=await Promise.race([CL.sb.auth.getUserIdentities(),new Promise((_,no)=>setTimeout(()=>no(new Error('tiempo')),8000))]);const L=(r.data&&r.data.identities)||[];DRS.linked=L.some(i=>i.provider==='discord')}catch(e){DRS.linked=false}
  DRS.loading=false;drPaint();
  /* al volver de Discord tras vincular, se pide el rol una sola vez sin que el piloto tenga que pulsar nada */
  let pend=false;try{pend=sessionStorage.getItem('nx-dc-pend')==='1';if(pend)sessionStorage.removeItem('nx-dc-pend')}catch(e){}
  if(pend&&DRS.linked)A.drrol()}
function drCard(){if(!(S.session&&CL.on&&CL.sb&&CL.uid))return '';
  if(DRS.linked===null){drLoad();return card(t('Discord y rol de piloto','Discord and pilot role'),`<div class="pad"><p class="muted" style="margin:0">${t('Comprobando tu cuenta de Discord…','Checking your Discord account…')}</p></div>`)}
  const l=DRS.linked,join=typeof dcLink==='function'?dcLink():'';
  return card(t('Discord y rol de piloto','Discord and pilot role'),`<div class="pad stack">
    <p class="muted" style="margin:0">${l?t('Tu cuenta de Discord está vinculada. Si todavía no tienes el rol de piloto en el servidor, pídelo aquí: se da solo si tu alta está aprobada.','Your Discord account is linked. If you do not have the pilot role on the server yet, ask for it here: it is only given if your sign-up is approved.'):t('Vincula tu cuenta de Discord para recibir automáticamente el rol de piloto de NEXORA AIR en el servidor. Tienes que estar dentro del servidor de Discord.','Link your Discord account to automatically receive the NEXORA AIR pilot role on the server. You must be on the Discord server.')}</p>
    ${DRS.msg?`<p style="margin:0"><b>${esc(DRS.msg)}</b></p>`:''}
    <div style="display:flex;gap:8px;flex-wrap:wrap">${l?btn(DRS.busy?t('Comprobando…','Checking…'):t('Pedir mi rol de piloto','Ask for my pilot role'),'drrol','','pri sm'):btn(t('Vincular Discord','Link Discord'),'drvinc','','pri sm')}${join}</div></div>`)}
A.drvinc=async()=>{if(!(CL.on&&CL.sb&&CL.uid))return;
  try{sessionStorage.setItem('nx-dc-pend','1')}catch(e){}
  const r=await CL.sb.auth.linkIdentity({provider:'discord',options:{redirectTo:location.origin+location.pathname+'#p-perfil'}});
  if(r.error){try{sessionStorage.removeItem('nx-dc-pend')}catch(e){}toast(t('No se pudo vincular Discord: ','Could not link Discord: ')+(r.error.message||''))}};
A.drrol=async()=>{if(DRS.busy)return;DRS.busy=true;DRS.msg='';drPaint();
  try{const s=(await CL.sb.auth.getSession()).data.session;if(!s)throw new Error('sesion');
    const r=await fetch(DR_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({token:s.access_token})});
    const j=await r.json();DRS.ok=!!j.ok;DRS.msg=drMsg(j)}
  catch(e){DRS.ok=false;DRS.msg=t('No se pudo conectar con el servicio de Discord. Inténtalo de nuevo en un minuto.','Could not reach the Discord service. Try again in a minute.')}
  DRS.busy=false;drPaint()};
/* Al volver de Discord, Supabase devuelve la web sin el #p-perfil: si había un vínculo en marcha, se te lleva al perfil, donde se pide el rol */
setInterval(()=>{try{if(sessionStorage.getItem('nx-dc-pend')==='1'&&CL.uid&&S.session&&location.hash!=='#p-perfil')location.hash='p-perfil'}catch(e){}},1500);
/* Aviso en el Inicio del portal para el piloto activo que aún no ha vinculado Discord (desaparece al vincular; «Ahora no» lo oculta 30 días en este navegador) */
const drNo=()=>{try{return Date.now()-(+localStorage.getItem('nx-dc-no')||0)<30*864e5}catch(e){return false}};
function drBanner(){if(!(S.session&&CL.on&&CL.sb&&CL.uid)||drNo())return '';const p=me();if(!p||p.status!=='Active')return '';
  if(DRS.linked===null){drLoad();return ''}
  if(DRS.linked)return '';
  return `<div class="card pad" style="border-color:var(--lime,#7ED321)"><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between"><div style="min-width:220px;flex:1"><b>${t('Vincula tu Discord y recibe tu rol de piloto','Link your Discord and get your pilot role')}</b><div class="muted" style="font-size:.92rem">${t('Un clic: inicias sesión con Discord y el rol de piloto de NEXORA AIR se te da solo en el servidor.','One click: sign in with Discord and the NEXORA AIR pilot role is given to you on the server automatically.')}</div></div><div style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Vincular Discord','Link Discord'),'drvinc','','pri sm')}${btn(t('Ahora no','Not now'),'drno','','sm')}</div></div></div>`}
A.drno=()=>{try{localStorage.setItem('nx-dc-no',String(Date.now()))}catch(e){}render()};
