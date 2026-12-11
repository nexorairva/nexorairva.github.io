/* ===== Organigrama de la compañía =====
   Se guarda en S.brand.org (colección «brand»: lectura pública y escritura solo Admin), así no hace falta cambiar la base de datos.
   Cada persona: {id, area, n (nombre o ID NXR), r (cargo), ts}. Áreas fijas: Dirección, Operaciones, Recursos humanos, Comunicación y Técnico. */
const ORG_AREAS=[['dir','Dirección','Management'],['ops','Operaciones','Operations'],['rrhh','Recursos humanos','Human resources'],['com','Comunicación','Communication'],['tec','Técnico','Technical']];
/* cargos predefinidos por área: [clave, cargo ES, cargo EN, labor ES, labor EN] */
const ORG_ROLES={
 dir:[['ceo','CEO / Director general','CEO / Managing director','Dirige el proyecto, fija la línea de la aerolínea y toma las decisiones importantes.','Leads the project, sets the airline\'s direction and makes the key decisions.'],
  ['coceo','Director ejecutivo','Executive director','Participa en la dirección del proyecto y en sus decisiones.','Takes part in the leadership and decisions of the project.']],
 ops:[['dop','Director de operaciones','Operations director','Coordina rutas, flota, tours y eventos para que todo funcione.','Coordinates routes, fleet, tours and events so everything runs smoothly.'],
  ['chief','Chief Pilot','Chief Pilot','Vela por los estándares de vuelo, los rangos y la validación de vuelos.','Looks after flight standards, ranks and flight validation.'],
  ['flota','Responsable de flota','Fleet manager','Gestiona los aviones, las matrículas y las libreas.','Manages aircraft, registrations and liveries.'],
  ['evt','Responsable de eventos','Events manager','Organiza tours, eventos y desafíos para los pilotos.','Organizes tours, events and challenges for pilots.']],
 rrhh:[['drrhh','Director de RR. HH.','HR director','Gestiona las altas, la normativa y el equipo de la aerolínea.','Handles sign-ups, the rules and the airline team.'],
  ['mod','Moderador','Moderator','Revisa solicitudes y hace cumplir la normativa.','Reviews applications and enforces the rules.'],
  ['sop','Soporte al piloto','Pilot support','Atiende los tickets y resuelve las dudas de los pilotos.','Answers tickets and solves pilots\' questions.']],
 com:[['dcom','Director de comunicación','Communications director','Define la imagen y los mensajes de la aerolínea.','Defines the airline\'s image and messages.'],
  ['cm','Community manager','Community manager','Gestiona las redes sociales y el Discord.','Runs social media and the Discord.'],
  ['red','Redactor de noticias','News editor','Publica noticias y novedades de la aerolínea.','Publishes news and updates about the airline.']],
 tec:[['rtec','Responsable técnico','Technical lead','Mantiene la plataforma web, la base de datos y las integraciones.','Maintains the web platform, the database and the integrations.'],
  ['dev','Desarrollador','Developer','Desarrolla mejoras y corrige errores de la plataforma.','Builds improvements and fixes bugs on the platform.']]};
const orgRole=k=>{for(const a in ORG_ROLES){const r=ORG_ROLES[a].find(x=>x[0]===k);if(r)return{area:a,r}}return null};
const orgList=()=>Array.isArray(S.brand&&S.brand.org)?S.brand.org:[];
const orgBy=a=>orgList().filter(x=>x&&x.area===a).sort((x,y)=>(x.ts||0)-(y.ts||0));
const orgBox=(a,edit)=>{const m=orgBy(a[0]);
  return `<div class="org-box"><h3>${t(a[1],a[2])}</h3>${m.length?m.map(x=>`<div class="org-p"><div><b>${esc(x.n)}</b><span>${esc(t(x.r,x.re||x.r))}${x.i?' · '+esc(x.i):''}</span>${x.d||x.de?`<small>${esc(t(x.d||x.de,x.de||x.d))}</small>`:''}${x.m?`<a class="org-m" href="mailto:${esc(x.m)}">${esc(x.m)}</a>`:''}</div>${edit?`<span class="nw">${ico2('orgedit',x.id,t('Editar','Edit'),'✎')} ${ico2('orgdel',x.id,t('Eliminar','Delete'),'🗑','bad')}</span>`:''}</div>`).join(''):`<p class="muted org-v">${t('Puesto por cubrir','Open position')}</p>`}</div>`};
const orgChart=edit=>`<div class="org"><div class="org-top">${orgBox(ORG_AREAS[0],edit)}</div><div class="org-line" aria-hidden="true"></div><div class="org-row">${ORG_AREAS.slice(1).map(a=>orgBox(a,edit)).join('')}</div></div>`;
/* web pública: solo se muestra si ya hay personas */
const orgPublic=()=>orgList().length?`<div class="card pad stack"><h2>${t('Organigrama','Organization chart')}</h2><p class="muted">${t('El equipo que hace posible NEXORA AIR.','The team behind NEXORA AIR.')}</p>${orgChart(false)}</div>`:'';
function vSOrg(){const e=ui.org||null,ek=e?(e.k||'custom'):'';
  return head(t('Organigrama','Organization chart'),t('Define quién ocupa cada puesto. Se muestra en la web pública, en «La compañía».','Define who holds each position. It is shown on the public site, in “The company”.'))+
  card(t('Vista previa','Preview'),`<div class="pad">${orgChart(true)}</div>`)+
  `<form data-f="org" class="card form pad"><h2 class="full">${e?t('Editar puesto','Edit position'):t('Añadir persona','Add person')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}<label class="full">${t('Cargo','Position')}<select id="org-k" name="k" required>${ORG_AREAS.map(a=>`<optgroup label="${esc(t(a[1],a[2]))}">${(ORG_ROLES[a[0]]||[]).map(r=>`<option value="${r[0]}" ${ek===r[0]?'selected':''}>${esc(t(r[1],r[2]))}</option>`).join('')}</optgroup>`).join('')}<optgroup label="${t('Otro','Other')}"><option value="custom" ${ek==='custom'?'selected':''}>${t('Cargo personalizado…','Custom position…')}</option></optgroup></select></label><div class="full org-g">${sel('org','pid',t('Piloto','Pilot'),[['',t('— Otra persona —','— Someone else —')]].concat(S.pilots.filter(q=>q.status==='Active').sort((a,b)=>a.id.localeCompare(b.id)).map(q=>[q.id,q.id+' · '+q.name])),e?e.i||'':'')}${fld('org','n',t('Nombre (si no es piloto)','Name (if not a pilot)'),'text','maxlength="50"',e&&!e.i?e.n:'')}${fld('org','m',t('Correo de contacto (opcional)','Contact email (optional)'),'email','maxlength="80" placeholder="nombre@nexoraair.com"',e?e.m||'':'')}</div>
  <div class="full org-g org-cust"><p class="full muted" style="margin:0">${t('Cargo personalizado: indica su área, su nombre y una breve descripción de su labor.','Custom position: set its area, name and a short description of its role.')}</p>${sel('org','area',t('Área','Area'),ORG_AREAS.map(a=>[a[0],t(a[1],a[2])]),ek==='custom'?e.area:'dir')}${fld('org','r',t('Nombre del cargo','Position name'),'text','maxlength="50"',ek==='custom'?e.r:'')}${fld('org','d',t('Labor, breve','Short role description'),'text','maxlength="140"',ek==='custom'?e.d||'':'')}</div><div class="full err" id="org-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'orgcancel','','sm'):''}</div></form>`}
Object.assign(A,{
 orgedit:id=>{const x=orgList().find(y=>y.id===id);if(!x)return;ui.org=Object.assign({},x);render();scrollEnd()},orgcancel:()=>{ui.org=null;render()},
 orgdel:id=>{const x=orgList().find(y=>y.id===id);if(x)confirmModal(t('Quitar del organigrama','Remove from the chart'),t('Se quitará a «','«')+esc(x.n)+t('» del organigrama.','» from the chart.'),'orgdel',id)}
});
Object.assign(F,{
 org:d=>{if(!isAdmin(me()))return err('org-err',t('Solo el Admin puede editar el organigrama.','Only the Admin can edit the chart.'));
   const id=d.get('id'),k=d.get('k')||'',pr=orgRole(k),area=pr?pr.area:d.get('area'),r=pr?pr.r[1]:(d.get('r')||'').trim(),re=pr?pr.r[2]:'',dd=pr?pr.r[3]:(d.get('d')||'').trim(),de=pr?pr.r[4]:'',m=(d.get('m')||'').trim(),pid=d.get('pid')||'',pl=pid?S.pilots.find(q=>q.id===pid):null,n=pl?pl.name:(d.get('n')||'').trim(),i=pl?pl.id:'';
   if(k!=='custom'&&!pr)return err('org-err',t('Elige un cargo.','Pick a position.'));
   if(!ORG_AREAS.some(a=>a[0]===area))return err('org-err',t('Elige un área.','Pick an area.'));
   if(m&&!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(m))return err('org-err',t('El correo no es válido.','The email is not valid.'));
   if(pid&&!pl)return err('org-err',t('Ese piloto ya no existe.','That pilot no longer exists.'));
   if(!r||!n)return err('org-err',t('Indica el cargo (si es personalizado) y elige un piloto o escribe un nombre.','Enter the position (if custom) and pick a pilot or type a name.'));
   if(!Array.isArray(S.brand.org))S.brand.org=[];const old=S.brand.org.find(x=>x.id===id);
   const o={area,k,r,re,d:dd,de,n,i,m};if(old)Object.assign(old,o);else S.brand.org.push(Object.assign({id:uid('OG'),ts:Date.now()},o));
   ui.org=null;aud('Guardó un puesto del organigrama',r+' · '+n);done(t('Organigrama guardado','Chart saved'),1)},
 orgdel:d=>{S.brand.org=orgList().filter(x=>x.id!==d.get('id'));aud('Quitó a una persona del organigrama','');done(t('Quitado del organigrama','Removed from the chart'),1)}
});
STF['s-organigrama']=vSOrg;SPERM['s-organigrama']='admin';TABL['s-organigrama']=['Organigrama','Organization chart'];sgAdd('s-marca','s-organigrama');
