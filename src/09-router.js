
/* ===== router / layout ===== */
const OPSTABS=[['portal',['Resumen','Overview']],['p-rutas',['Rutas de NEXORA AIR','NEXORA AIR routes']],['p-charter',['Vuelos charter','Charter flights']],['p-tours',['Tours','Tours']],['p-eventos',['Eventos','Events']],['p-vuelos',['Vuelos','Flights']]];
function opsBar(cur){const L=OPSTABS.filter(x=>x[0]!=='p-vuelos'||ui.opsSearch||cur==='p-vuelos');return'<div class="tabs" role="tablist">'+L.map(x=>'<a href="#'+x[0]+'" role="tab" '+(x[0]===cur?'aria-selected="true"':'')+'>'+t(...x[1])+'</a>').join('')+'</div>'}
const opsW=(k,f)=>()=>opsBar(k)+f();
const PUB={redes:vRedes,inicio:vInicio,compania:vCompania,flota:vFlota,destinos:vDestinos,rutas:()=>routesView(false),operaciones:()=>flightsView(false),tours:vTours,pilotos:vPilotosPub,noticias:vNoticias,normativa:vNormativa,contacto:vContacto,registro:vRegistro,login:vLogin};
const POR={'p-redes':vRedes,portal:vDash,'p-ops':vDash,'p-vuelos':opsW('p-vuelos',()=>flightsView(true)),'p-reservas':vDash,'p-caso':vCaso,'p-rutas':opsW('p-rutas',()=>routesView(true)),'p-charter':opsW('p-charter',vCharter),'p-logbook':vLogbook,'p-stats':vStats,'p-perfil':vPerfil,'p-logros':vLogros,'p-rankings':vRankings,'p-desafios':vDesafios,'p-misiones':vMisiones,'p-tours':opsW('p-tours',vPTours),'p-eventos':opsW('p-eventos',vEventos),'p-calendario':vCalendario,'p-noticias':vPNoticias,'p-soporte':vSoporte,'p-incidentes':vIncidentes,'p-normativa':vPNormativa,'p-libreas':()=>vPDl('liv'),'p-documentos':()=>vPDl('doc'),'p-logos':()=>vPDl('logo'),'p-certificados':vPCert};
const STF={'s-guiaadm':vSGuiaAdm,'s-charter':vSCharter,'s-redes':vSRedes,'s-marca':vSMarca,'s-roles':vSRoles,'s-dash':vSDash,'s-pilotos':vSPilotos,'s-operaciones':vSOperaciones,'s-revision':vSRevision,'s-incidentes':vSIncidentes,'s-tickets':vSTickets,'s-flota':vSFlota,'s-tours':vSContenido,'s-aeropuertos':vSAeropuertos,'s-rutas':vSRutas,'s-contenido':vSContenido,'s-descargas':vSDescargas,'s-noticias':vSNoticias,'s-normativa':vSNormativa,'s-integraciones':vSIntegr,'s-seguridad':vSSeg,'s-auditoria':vSAud,'s-config':vSConfig};
const themeBtn=()=>{if(!BR().themeBtn)return'';const d=document.documentElement.getAttribute('data-theme')!=='light';return`<button class="btn sm" data-a="theme" title="${d?t('Cambiar a modo claro','Switch to light mode'):t('Cambiar a modo oscuro','Switch to dark mode')}" aria-label="${t('Cambiar tema','Toggle theme')}">${d?'☀':'🌙'}</button>`};
const langBtn=()=>themeBtn()+`<button class="btn sm" data-a="lang">${S.lang==='es'?'EN':'ES'}</button>`;
const NETS=()=>(S.partners||[]).filter(x=>x.k==='net'),PARTS=()=>(S.partners||[]).filter(x=>x.k!=='net');
const logoTile=x=>{const im=`<img src="${esc(x.img)}" alt="${esc(x.n)}" loading="lazy">`;return x.url?`<a class="lgt" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" title="${esc(x.n)}">${im}</a>`:`<span class="lgt" title="${esc(x.n)}">${im}</span>`};
/* Colaboraciones: máximo 3 logos visibles; si hay más, rotan solos de 3 en 3 */
let PTI=0;const PTMAX=3;
const ptWin=()=>{const L=PARTS(),n=L.length;if(n<=PTMAX)return L;const pg=Math.ceil(n/PTMAX),i=PTI%pg;return [0,1,2].map(k=>L[(i*PTMAX+k)%n])};
const partnersBar=()=>PARTS().length?`<section class="partners"><h2>${t('Colaboraciones','Collaborations')}</h2><div id="ptrow">${ptWin().map(logoTile).join('')}</div></section>`:'';
setInterval(()=>{const row=document.getElementById('ptrow');if(!row||document.hidden||PARTS().length<=PTMAX||row.matches(':hover')||row.contains(document.activeElement))return;PTI++;row.classList.add('ptfade');setTimeout(()=>{const r=document.getElementById('ptrow');if(!r)return;r.innerHTML=ptWin().map(logoTile).join('');r.classList.remove('ptfade')},350)},4500);
const netsBar=()=>NETS().length?`<div class="nets-m" aria-label="${t('Redes de vuelo oficiales','Official flight networks')}"><small>${t('Redes de vuelo oficiales','Official flight networks')}</small><div>${NETS().map(logoTile).join('')}</div></div>`:'';
/* Redes de vuelo: logos fijos en el lateral izquierdo (en móvil van en el pie) */
function netRail(on){let r=document.getElementById('netrail');const L=on?NETS():[];
  if(!L.length){if(r)r.remove();document.body.classList.remove('has-nets');return}
  if(!r){r=document.createElement('aside');r.id='netrail';document.body.appendChild(r)}
  r.setAttribute('aria-label',t('Redes de vuelo','Flight networks'));r.innerHTML=`<small>${t('Redes de vuelo oficiales','Official flight networks')}</small>`+L.map(logoTile).join('');document.body.classList.add('has-nets')}
const foot=(pt=true,pub=false)=>(pt?partnersBar():'')+netsBar()+`<div class="fbox">${rgpdBox()}<div class="copy">© ${new Date().getFullYear()} NEXORA AIR. ${t('Todos los derechos reservados.','All rights reserved.')}</div><div class="foot"><span>${LEGAL()}</span><span>NEXORA AIR VA · NXR ${CL.on?'':`· ${t('Prototipo con datos de ejemplo guardados en este navegador','Prototype with sample data stored in this browser')} <button class="btn sm" data-a="reset">${t('Restablecer','Reset')}</button>`}</span></div></div>`;
const gateCard=(h,b)=>head(h)+`<div class="card pad stack"><p>${b}</p></div>`;
/* Tema: siempre nocturno salvo que el staff active el botón de cambio de tema (Staff → Marca); el aviso se guarda en el navegador para pintar bien desde el primer momento */
function themeRule(){const on=!!(S.brand&&S.brand.themeBtn);try{localStorage.setItem('nexora-themebtn',on?'1':'0')}catch(e){}if(!on&&document.documentElement.getAttribute('data-theme')!=='dark')document.documentElement.setAttribute('data-theme','dark')}
/* Barra superior de la web pública. En la portada se pinta dentro del hero (vInicio); en el resto de páginas, fija arriba con el menú */
function pubTop(n){const se=S.session,hub=n==='inicio',ac=ACC();
  return `<div class="top"><a class="brand" href="#inicio">${logoImg(58)}<small>VA · NXR</small></a>${hub?'':`<nav class="nav top-nav" aria-label="${t('Secciones','Sections')}">${ac.map(a=>`<a href="#${a[0]}" ${a[0]===n?'aria-current="page"':''}>${a[1]}</a>`).join('')}</nav>`}<div class="tools">${langBtn()}${se?`<a class="btn pri sm" href="#${isStaff(pilot(se.id))?'s-dash':'portal'}">${t('Mi portal','My portal')}</a>`:`<a class="btn sm" href="#login">Login</a><a class="btn join sm" href="#registro">${t('Únete','Join')}</a>`}</div></div>`}
function render(){tick();themeRule();const n=location.hash.slice(1)||'inicio',se=S.session;let out;
  /* Mantenimiento: quien no es staff solo ve el aviso (el acceso al login sigue abierto para que el staff pueda entrar) */
  if(S.maint&&n!=='login'&&!isStaff(se?pilot(se.id):null)){
    $('#app').innerHTML=`<div class="wrap"><div class="top"><a class="brand" href="#inicio">${logoImg(58)}<small>VA · NXR</small></a><div class="tools">${langBtn()}</div></div><main id="main" class="maint-page"><div class="card pad stack" style="text-align:center;align-items:center;margin:8vh auto 0;max-width:560px"><h1>${t('Estamos en mantenimiento','We are under maintenance')}</h1><p>${t('NEXORA AIR está en mantenimiento controlado. Vuelve en unos minutos.','NEXORA AIR is under controlled maintenance. Please come back shortly.')}</p>${se?`<button class="btn sm" data-a="logout" type="button">${t('Cerrar sesión','Log out')}</button>`:`<a class="muted" href="#login" style="font-size:.85rem">${t('Acceso staff','Staff access')}</a>`}</div></main></div>`;
    document.documentElement.lang=S.lang;setFav();return}
  const AL={'s-seguridad':'s-roles','s-config':'s-marca'};if(AL[n]){location.hash=AL[n];return}
  if((POR[n]||STF[n])&&!se){location.hash='login';return}
  if(STF[n]&&!isStaff(pilot(se.id))){location.hash='portal';return}
  const navL=(items,cur)=>items.map(x=>`<a href="#${x[0]}" ${x[0]===cur?'aria-current="page"':''}>${x[1]}</a>`).join('');
  if(PUB[n]){const hub=n==='inicio';
    out=`<div class="wrap">${hub?'':pubTop(n)}<main style="padding-top:10px">${hub?'':`<a class="btn sm back-home" href="#inicio">‹ ${t('Inicio','Home')}</a>`}${PUB[n]()}</main>${foot()}</div>`}
  else if(POR[n]||STF[n]){const st=!!STF[n],p=me();let nav,body;
    const un=S.notes.filter(x=>x.to===p.id&&!x.read).length;
    const OKS=h=>can(SPERM[h],p);if(st){nav=groupNav(SG,n,OKS);body=can(SPERM[n],p)?tabsBar(SG,n,OKS)+STF[n]():gateCard(t('Sin permiso','No permission'),t('Tu nivel de staff no incluye esta área. Pide a un administrador que te la asigne.','Your staff level does not include this area. Ask an administrator to assign it.'))}
    else{nav=groupNav(PTG,n,()=>true);
      if(S.maint&&!isStaff(p))body=gateCard(t('Mantenimiento','Maintenance'),t('NEXORA AIR está en mantenimiento controlado. Vuelve en unos minutos.','NEXORA AIR is under controlled maintenance. Please come back shortly.'));
      else if(p.status==='Pending')body=gateCard(t('Solicitud pendiente','Request pending'),t('El staff está revisando tu alta y la plataforma de vuelo (VATSIM/IVAO).','Staff is reviewing your sign-up and flight network (VATSIM/IVAO).'));
      else if(!accepted(p)&&n!=='p-normativa')body=gateCard(t('Aceptación requerida','Acceptance required'),t('Hay una versión nueva de la normativa, los términos o la privacidad. Acéptala para volver a operar.','A new version of the rules, terms or privacy policy is out. Accept it to resume operations.')+` <a class="btn pri sm" href="#p-normativa">${t('Revisar y aceptar','Review and accept')}</a>`);
      else body=tabsBar(PTG,n,()=>true)+POR[n]()+(p.status==='Suspended'?`<div class="legal">${t('Cuenta suspendida: ','Account suspended: ')}${esc(p.susp?p.susp.reason:'')} ${S.revReq.includes(p.id)?'':btn(t('Solicitar revisión','Request review'),'revreq','','sm')}</div>`:'')}
    out=`<div class="wrap"><div class="top"><a class="brand" href="#${st?'s-dash':'portal'}">${logoImg(58)}<small>${st?'STAFF':'PORTAL'}</small></a><div class="tools">${isStaff(p)?`<a class="btn sm" href="#${st?'portal':'s-dash'}">${st?t('Ir al portal de piloto','Pilot portal'):t('Ir a staff','Staff')}</a>`:''}<a class="btn sm" href="#inicio">${t('Web pública','Public site')}</a><button class="btn sm" data-a="bell">🔔 ${un||''}</button>${langBtn()}<button class="btn sm" data-a="logout">${t('Salir','Log out')}</button></div></div><div class="shell"><nav class="side" aria-label="${st?'Staff':'Portal'}">${nav}</nav><main style="padding-top:0">${body}</main></div>${foot(n==='portal')}</div>`}
  else{location.hash=se?'portal':'inicio';return}
  $('#app').innerHTML=out;document.documentElement.lang=S.lang;setFav();countUp();netRail(!STF[n]);clockMount()}
window.addEventListener('hashchange',()=>{modal();render();window.scrollTo(0,0)});
