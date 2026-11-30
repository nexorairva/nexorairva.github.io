/* ===== Secciones nuevas del staff y del piloto: NOTAM, transferir horas, exportar, actividad, reportes, recompensas, guía y calendario administrativo ===== */
const DAYMS=864e5;
const ico2=(a,id,tt,ch,c='')=>`<button class="btn sm ${c}" data-a="${a}" data-id="${esc(id)}" title="${tt}" aria-label="${tt}">${ch}</button>`;
const isoLoc=ts=>ts?new Date(ts).toISOString().slice(0,16):'';
const parseLoc=v=>v?Date.parse(v+':00Z'):NaN;
const confirmModal=(h,txt,f,id)=>modal(h,`<form data-f="${f}" class="form pad"><input type="hidden" name="id" value="${esc(id)}"><p class="full">${txt}</p><div class="full" style="display:flex;gap:8px"><button class="btn bad" type="submit">${t('Eliminar','Delete')}</button>${btn(t('Cancelar','Cancel'),'xm','','')}</div></form>`);
function csvDownload(name,head_,rows){const q=v=>{v=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(v)&&isNaN(+v))v="'"+v;return /[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const txt='﻿'+[head_].concat(rows).map(r=>r.map(q).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'}));a.download=name+'-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
const realPilots=()=>S.pilots.filter(p=>!p.sys&&p.status!=='Pending');

/* ---------- NOTAM ---------- */
const NSEV=[['info',['Informativo','Information'],'acc'],['warn',['Aviso','Warning'],'warn'],['crit',['Crítico','Critical'],'bad']];
const nsev=k=>NSEV.find(x=>x[0]===k)||NSEV[0];
const notamAct=()=>(S.notam||[]).filter(n=>n.s<=Date.now()&&Date.now()<=n.e).sort((a,b)=>NSEV.findIndex(x=>x[0]===b.sev)-NSEV.findIndex(x=>x[0]===a.sev)||a.e-b.e);
const notamCard=()=>{const L=notamAct();return L.length?card('NOTAM',`<div class="list">${L.map(n=>`<div><div><b>${n.ap?'<span class="mono">'+esc(n.ap)+'</span> · ':''}${esc(n.n)}</b><div class="muted">${esc(n.b)}</div><div class="muted">${t('Vigente hasta ','Valid until ')}${fdt(n.e)}</div></div>${pill(t(...nsev(n.sev)[1]),nsev(n.sev)[2])}</div>`).join('')}</div>`):''};
function vSNotam(){const e=ui.nt||null,now=Date.now();
  return head('NOTAM',t('Avisos operativos con fecha de inicio y fin. Se muestran a todos mientras están vigentes y caducan solos.','Operational notices with a start and end date. Shown to everyone while valid; they expire on their own.'))+
  card((S.notam||[]).length+'',tbl([t('Aviso','Notice'),'ICAO',t('Gravedad','Severity'),t('Vigencia (UTC)','Validity (UTC)'),t('Estado','Status'),''],(S.notam||[]).slice().sort((a,b)=>b.s-a.s).map(n=>[esc(n.n),n.ap?`<span class="mono">${esc(n.ap)}</span>`:'—',pill(t(...nsev(n.sev)[1]),nsev(n.sev)[2]),fdt(n.s)+' → '+fdt(n.e),n.e<now?pill(t('Caducado','Expired'),''):n.s>now?pill(t('Programado','Scheduled'),'warn'):pill(t('Vigente','Active'),'good'),`<span class="nw">${ico2('ntedit',n.id,t('Editar','Edit'),'✎')} ${ico2('ntdel',n.id,t('Eliminar','Delete'),'🗑','bad')}</span>`]),t('Sin NOTAM.','No NOTAM.')))+
  `<form data-f="nt" class="card form pad"><h2 class="full">${e?t('Editar NOTAM','Edit NOTAM'):t('Publicar NOTAM','Publish NOTAM')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('nt','n',t('Título','Title'),'text','required maxlength="80"',e?e.n:'')}${fld('nt','ap',t('Aeropuerto ICAO (opcional)','ICAO airport (optional)'),'text','maxlength="4" pattern="[A-Za-z]{4}" style="text-transform:uppercase"',e?e.ap||'':'')}${sel('nt','sev',t('Gravedad','Severity'),NSEV.map(x=>[x[0],t(...x[1])]),e?e.sev:'info')}${fld('nt','s',t('Inicio (UTC)','Start (UTC)'),'datetime-local','required',isoLoc(e?e.s:now))}${fld('nt','e',t('Fin (UTC)','End (UTC)'),'datetime-local','required',isoLoc(e?e.e:now+7*DAYMS))}${ta('nt','b',t('Texto','Text'),e?e.b:'','required maxlength="400" rows="3"')}<div class="full err" id="nt-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Publicar','Publish')}</button>${e?btn(t('Cancelar','Cancel'),'ntcancel','','sm'):''}</div></form>`}

/* ---------- Transferir horas ---------- */
function vSHoras(){const P=realPilots(),adj=S.audit.filter(a=>/^Ajuste de horas/.test(a.a)).slice(-15).reverse();
  return head(t('Transferir horas','Transfer hours'),t('Suma o resta horas a un piloto, o pásalas de un piloto a otro (por ejemplo, horas de otra aerolínea). Siempre queda registrado con el motivo.','Add or remove hours from a pilot, or move them from one pilot to another (for example, hours from another airline). It is always logged with the reason.'))+
  card(t('Pilotos con ajuste','Pilots with an adjustment'),tbl([t('Piloto','Pilot'),t('Horas de vuelo','Flight hours'),t('Ajuste','Adjustment'),t('Total','Total')],P.filter(p=>+p.hAdj).map(p=>{const s=stats(p.id);return[esc(p.name)+' · <span class="mono">'+p.id+'</span>','>'+nd(s.hl),'>'+(s.ad>0?'+':'')+nd(s.ad),'>'+nd(s.h)]}),t('Ningún piloto tiene ajustes.','No pilot has adjustments.')))+
  `<form data-f="hrs" class="card form pad"><h2 class="full">${t('Nuevo ajuste','New adjustment')}</h2>${sel('hrs','from',t('Desde (opcional)','From (optional)'),[['',t('— Ajuste directo —','— Direct adjustment —')],...P.map(p=>[p.id,p.name+' · '+p.id])])}${sel('hrs','to',t('Piloto','Pilot'),P.map(p=>[p.id,p.name+' · '+p.id]))}${fld('hrs','h',t('Horas (negativas para restar)','Hours (negative to subtract)'),'number','required step="0.1" min="-2000" max="2000"')}${fld('hrs','why',t('Motivo','Reason'),'text','required maxlength="120"')}<div class="full err" id="hrs-err" hidden></div><div class="full"><button class="btn pri" type="submit">${t('Aplicar','Apply')}</button></div></form>`+
  card(t('Últimos ajustes','Latest adjustments'),tbl([t('Fecha','Date'),t('Quién','Who'),t('Detalle','Detail')],adj.map(a=>[fdt(a.ts),esc(a.who),esc(a.tg)]),t('Sin ajustes.','No adjustments.')))}

/* ---------- Exportar ---------- */
function vSExport(){return head(t('Exportar','Export'),t('Descarga listados en CSV (se abren en Excel). No incluyen contraseñas ni correos.','Download CSV lists (open in Excel). They contain no passwords or emails.'))+
  `<div class="grid">${card(t('Usuarios','Users'),`<div class="pad stack"><p class="muted">${t('Código, nombre, país, estado, nivel, red, IDs de red, horas, vuelos, millas, puntos y último vuelo.','Code, name, country, status, level, network, network IDs, hours, flights, miles, points and last flight.')}</p>${btn(t('Descargar usuarios (CSV)','Download users (CSV)'),'expusr','','pri')}</div>`)}
  ${card(t('Vuelos','Flights'),`<div class="pad stack"><p class="muted">${t('Todo el historial de vuelos registrados.','The whole history of logged flights.')}</p>${btn(t('Descargar vuelos (CSV)','Download flights (CSV)'),'expfl','','pri')}</div>`)}</div>`}

/* ---------- Actividad de usuarios ---------- */
function actRows(){const now=Date.now();return realPilots().map(p=>{const L=lE(p.id),last=L.reduce((m,e)=>Math.max(m,e.depTs||0),0),r30=L.filter(e=>e.depTs>now-30*DAYMS),s=stats(p.id);
  return{p,last,days:last?Math.floor((now-last)/DAYMS):null,f30:r30.length,h30:r30.reduce((a,e)=>a+e.mins,0)/60,h:s.h,fl:s.fl}})}
function vSActividad(){const f=ui.act||'all',R=actRows().filter(r=>f==='all'||(f==='30'&&(r.days==null||r.days>=30))||(f==='never'&&r.days==null)||(f==='active'&&r.days!=null&&r.days<30)).sort((a,b)=>(b.days==null?9999:b.days)-(a.days==null?9999:a.days));
  return head(t('Actividad de usuarios','User activity'),t('Quién vuela y quién ha dejado de hacerlo.','Who is flying and who has stopped.'))+
  `<div class="card pad" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b>${t('Filtro','Filter')}</b>${[['all',t('Todos','All')],['active',t('Activos (<30 días)','Active (<30 days)')],['30',t('Sin volar 30+ días','No flights 30+ days')],['never',t('Nunca han volado','Never flown')]].map(x=>`<button class="btn sm ${f===x[0]?'pri':''}" data-a="actf" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>`+
  card(R.length+'',tbl([t('Piloto','Pilot'),t('Estado','Status'),t('Último vuelo','Last flight'),t('Días sin volar','Days idle'),'>'+t('Vuelos 30 d','Flights 30 d'),'>'+t('Horas 30 d','Hours 30 d'),'>'+t('Horas totales','Total hours'),''],R.map(r=>[esc(r.p.name)+' · <span class="mono">'+r.p.id+'</span>',stPill(r.p.status,r.p),r.last?fd(r.last):'—',r.days==null?pill(t('Nunca','Never'),'warn'):r.days>=30?pill(r.days+' d','bad'):r.days+' d','>'+r.f30,'>'+nd(r.h30),'>'+nd(r.h),r.days==null||r.days>=30?btn(t('Recordar','Remind'),'actrem',r.p.id,'sm'):'']),t('Sin resultados.','No results.')))}

/* ---------- Reportes de vuelos ---------- */
function repList(){const f=ui.rep||{},d0=f.d0?Date.parse(f.d0):0,d1=f.d1?Date.parse(f.d1)+DAYMS:Infinity,q=(f.q||'').trim().toLowerCase();
  return S.log.filter(e=>(!f.st||e.status===f.st)&&(!f.pl||e.platform===f.pl)&&(e.depTs||0)>=d0&&(e.depTs||0)<d1&&(!q||(e.pilot+' '+((pilot(e.pilot)||{}).name||'')+' '+(e.no||'')+' '+e.from+' '+e.to).toLowerCase().includes(q))).sort((a,b)=>(b.depTs||0)-(a.depTs||0))}
function vSReportes(){const f=ui.rep||{},L=repList(),sts=[...new Set(S.log.map(e=>e.status))],tot=L.reduce((a,e)=>a+e.mins,0)/60,nm=L.reduce((a,e)=>a+(e.nm||0),0),rv=L.filter(e=>e.status==='En revisión').length;
  return head(t('Reportes de vuelos','Flight reports'),t('Historial de vuelos con filtros. Descarga el resultado en CSV.','Flight history with filters. Download the result as CSV.'),btn(t('Descargar CSV','Download CSV'),'repcsv','','sm'))+
  `<form data-f="repf" class="card form pad">${sel('repf','st',t('Estado','Status'),[['',t('Todos','All')],...sts],f.st||'')}${sel('repf','pl',t('Red','Network'),[['',t('Todas','All')],'VATSIM','IVAO'],f.pl||'')}${fld('repf','d0',t('Desde','From'),'date','',f.d0||'')}${fld('repf','d1',t('Hasta','To'),'date','',f.d1||'')}${fld('repf','q',t('Piloto, vuelo o aeropuerto','Pilot, flight or airport'),'search','maxlength="40"',f.q||'')}<div class="full" style="display:flex;gap:8px"><button class="btn pri sm" type="submit">${t('Filtrar','Filter')}</button>${btn(t('Limpiar','Clear'),'repclr','','sm')}</div></form>`+
  `<div class="card tiles"><div><b>${L.length}</b><span>${t('vuelos','flights')}</span></div><div><b>${nf(tot)}</b><span>${t('horas','hours')}</span></div><div><b>${nf(nm)}</b><span>${t('millas','miles')}</span></div><div><b>${rv}</b><span>${t('en revisión','under review')}</span></div></div>`+
  card(t('Vuelos','Flights'),tbl([t('Fecha','Date'),t('Piloto','Pilot'),t('Vuelo','Flight'),t('Ruta','Route'),t('Red','Network'),'>'+t('Duración','Duration'),'>nm',t('Estado','Status')],L.slice(0,200).map(e=>[fd(e.depTs||0),esc((pilot(e.pilot)||{}).name||e.pilot),`<span class="mono">${esc(e.no||'')}</span>`,esc(e.from)+' → '+esc(e.to),esc(e.platform||'—'),'>'+fh(e.mins),'>'+nf(e.nm||0),pill(e.status,e.status==='Completado'?'good':'warn')]),t('Sin vuelos con estos filtros.','No flights match these filters.'))+(L.length>200?`<div class="pad muted">${t('Se muestran 200 de ','Showing 200 of ')}${L.length}${t('. El CSV incluye todos.','. The CSV includes all.')}</div>`:''))}

/* ---------- Insignias (antes «recompensas»): catálogo único para tours, eventos, retos y vuelos ---------- */
const medalImg=(src,n,sz=64)=>src?`<img class="medal" src="${esc(src)}" alt="${esc(n||'')}" width="${sz}" height="${sz}" loading="lazy">`:'';
const medalDef=(sz=64)=>`<svg class="medal" width="${sz}" height="${sz}" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 4h10l6 18H26zM34 4h10L38 22H28z" fill="#1d6b3a"/><circle cx="32" cy="40" r="20" fill="#7ED321"/><circle cx="32" cy="40" r="15" fill="#0c3a16"/><path d="m32 31 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z" fill="#7ED321"/></svg>`;
const medalOr=(src,n,sz=64)=>src?medalImg(src,n,sz):medalDef(sz);
/* Insignia oficial de NEXORA AIR: es la que se usa cuando un tour, evento, reto o misión no tiene otra. Es virtual (no se guarda en el catálogo), así que no hace falta tocar la base de datos. Los vuelos normales no dan medalla. */
const NXB=()=>t('Insignia NEXORA','NEXORA Badge');
/* insignias conseguidas por un piloto: salen de lo que ha completado (tour, evento, reto, misión o vuelo con insignia) */
const earnedBadges=pid=>S.tx.filter(x=>x.pilot===pid&&/^(tour|ev|ch|ms|fl):/.test(x.ref)&&!/^ch:lg-/.test(x.ref)).map(x=>{const r=(S.rew||[]).find(y=>y.id===x.rw),tr=/^tour:/.test(x.ref)?TOURS.find(q=>'tour:'+q.id===x.ref):null,n=(r&&r.n)||x.bg||(tr&&bgOf(tr))||(/^(tour|ev|ch|ms):/.test(x.ref)?NXB():'');return n?{n,img:r&&r.img||'',ts:x.ts,ref:x.ref,cert:/^(tour|ev|ch):/.test(x.ref),why:certName(x)}:null}).filter(Boolean).sort((a,b)=>b.ts-a.ts);
const medalsOf=pid=>(S.redeem||[]).filter(x=>x.pilot===pid&&x.st==='Entregado'&&x.img).sort((a,b)=>(b.dts||b.ts)-(a.dts||a.ts));
const medalsCard=pid=>{const M=medalsOf(pid),B=earnedBadges(pid);if(!M.length&&!B.length)return'';
  const tile=(inner,x)=>x.cert?`<button class="medal-i medal-b" data-a="certview" data-id="${esc(x.ref)}" title="${t('Ver certificado','View certificate')}">${inner}</button>`:`<div class="medal-i" title="${esc(x.n)}">${inner}</div>`;
  return card(t('Mis medallas','My medals'),`<div class="medals pad">${B.map(x=>tile(`${medalOr(x.img,x.n,72)}<b>${esc(x.n)}</b><small class="muted">${fd(x.ts)}</small>${x.cert?`<small class="medal-cert">${t('Ver certificado','View certificate')}</small>`:''}`,x)).join('')}${M.map(x=>`<div class="medal-i" title="${esc(x.n)}">${medalImg(x.img,x.n,72)}<b>${esc(x.n)}</b><small class="muted">${fd(x.dts||x.ts)}</small></div>`).join('')}</div>`)};
const spent=pid=>(S.redeem||[]).filter(x=>x.pilot===pid&&x.st!=='Rechazado').reduce((a,x)=>a+x.cost,0);
const RWST={Pendiente:['Pendiente','Pending','warn'],Entregado:['Entregado','Delivered','good'],Rechazado:['Rechazado','Rejected','bad']};
const rwPts=r=>r?(r.pts!=null?r.pts:r.cost||0):0;
const rwOpts=()=>[['',NXB()+' · '+t('por defecto','default')],...(S.rew||[]).map(r=>[r.id,r.n+' · '+nf(rwPts(r))+' pts'])];
const rwUse0=()=>[...(S.events||[]),...(S.tours||[]),...(S.chall||[]).filter(c=>!c.base)].filter(x=>!x.rw).length;
const rwUse=id=>[...(S.events||[]),...(S.tours||[]),...(S.chall||[]),...(S.flights||[])].filter(x=>x.rw===id).length;
/* al elegir una insignia en un formulario se copian sus puntos y XP (siguen siendo editables) */
document.addEventListener('change',e=>{const x=e.target;if(!x||!x.matches||!x.matches('select[data-rwsel]'))return;const r=(S.rew||[]).find(y=>y.id===x.value),f=x.form;if(!r||!f)return;
  const put=(n,v)=>{const el=f.elements[n];if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}};
  put(x.dataset.rwsel,rwPts(r));if(x.dataset.rwxp)put(x.dataset.rwxp,r.xp||0)});
function vSRecomp(){const e=ui.rw||null;
  return head(t('Insignias','Badges'),t('La «Insignia NEXORA» es la oficial y se usa sola cuando un tour, evento o reto no lleva otra. Da de alta cada insignia propia una sola vez (nombre, imagen, puntos y XP). Luego se elige en el desplegable «Insignia» al crear un tour, evento, reto o vuelo. Al completarlo, el piloto recibe la medalla en su perfil y un certificado de NEXORA AIR con los logos, para ver y descargar.','The “NEXORA Badge” is the official one and is used automatically when a tour, event or challenge has no other. Register each custom badge once (name, image, points and XP). Then pick it in the «Badge» dropdown when creating a tour, event, challenge or flight. On completion the pilot gets the medal on their profile and a NEXORA AIR certificate with the logos, to view and download.'))+
  card(t('Catálogo','Catalogue'),tbl([t('Insignia','Badge'),t('Descripción','Description'),'>'+t('Puntos','Points'),'>XP','>'+t('En uso','In use'),''],[[`<span style="display:flex;align-items:center;gap:8px">${medalDef(28)}${esc(NXB())} ${pill(t('Oficial','Official'),'good')}</span>`,t('Insignia oficial de NEXORA AIR. Se usa cuando un tour, evento o reto no tiene otra insignia. No se edita ni se elimina.','Official NEXORA AIR badge. Used when a tour, event or challenge has no other badge. It cannot be edited or deleted.'),'>—','>—','>'+rwUse0(),'<span class="muted" title="'+t('Insignia oficial','Official badge')+'">🔒</span>']].concat((S.rew||[]).map(r=>[`<span style="display:flex;align-items:center;gap:8px">${medalOr(r.img,'',28)}${esc(r.n)}</span>`,esc(r.d||'—'),'>'+nf(rwPts(r)),'>'+nf(r.xp||0),'>'+rwUse(r.id),`<span class="nw">${ico2('rwedit',r.id,t('Editar','Edit'),'✎')} ${ico2('rwdel',r.id,t('Eliminar','Delete'),'🗑','bad')}</span>`])),t('Aún no hay insignias. Crea la primera abajo.','No badges yet. Create the first one below.')))+
  `<form data-f="rw" class="card form pad"><h2 class="full">${e?t('Editar insignia','Edit badge'):t('Nueva insignia','New badge')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('rw','n',t('Nombre de la insignia','Badge name'),'text','required maxlength="60"',e?e.n:'')}${fld('rw','pts',t('Puntos que otorga','Points awarded'),'number','required min="0" max="100000" step="1"',e?rwPts(e):100)}${fld('rw','xp','XP','number','required min="0" max="100000" step="1"',e?e.xp||0:50)}${ta('rw','d',t('Descripción (opcional)','Description (optional)'),e?e.d||'':'','maxlength="200" rows="2"')}<div class="full stack"><label>${t('Imagen de la medalla (PNG, opcional; se ajusta sola a 256×256 px cuadrado, ideal con fondo transparente)','Medal image (PNG, optional; automatically fitted to a 256×256 px square, ideally with a transparent background)')}<input id="rw-file" type="file" accept="image/png"></label><div id="rw-prev" style="display:flex;gap:10px;align-items:center">${medalOr(ui.rwImg!==undefined?ui.rwImg:(e&&e.img),'',64)}${(ui.rwImg!==undefined?ui.rwImg:(e&&e.img))?btn(t('Quitar imagen','Remove image'),'rwimgdel','','sm bad'):''}</div></div><div class="full err" id="rw-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'rwcancel','','sm'):''}</div></form>`}
/* ---------- Guía administrativa ---------- */
const GUIDE0=[['Altas de pilotos','Revisa que el ID de VATSIM/IVAO y el de SimBrief sean reales y que no haya cuentas duplicadas antes de aprobar. Rechaza con un motivo claro.'],['Revisión de vuelos','Los vuelos «En revisión» tienen la anomalía indicada (ruta distinta, desconexión en vuelo, duración corta…). Valida si el vuelo es correcto o recházalo; el piloto puede enviar su justificación.'],['Incidentes y tickets','Responde en un máximo de 72 horas. Cierra el ticket cuando el piloto confirme que está resuelto.'],['Ajuste de horas','Usa «Transferir horas» y escribe siempre el motivo. Queda registrado en la auditoría.'],['NOTAM','Publícalos con fecha de inicio y fin. Caducan solos; no hace falta borrarlos.'],['Seguimiento en IVAO y VATSIM','Solo se reconocen los vuelos con indicativo NXR y el ID de red del piloto bien rellenado. Si algo no se reconoce, mira Integraciones › Diagnóstico.']];
function vSGuia(){const e=ui.gd||null,G=S.guide||[];
  return head(t('Guía administrativa','Admin guide'),t('Manual interno del staff: procedimientos y criterios.','Internal staff handbook: procedures and criteria.'),!G.length?btn(t('Cargar guía básica','Load starter guide'),'gdstart','','sm'):'')+
  (G.length?G.map(g=>`<details class="card pad"><summary><b>${esc(g.n)}</b></summary><p style="white-space:pre-wrap;margin-top:8px">${esc(g.b)}</p><div class="nw" style="margin-top:8px">${ico2('gdedit',g.id,t('Editar','Edit'),'✎')} ${ico2('gddel',g.id,t('Eliminar','Delete'),'🗑','bad')}</div></details>`).join(''):card('',`<div class="empty">${t('La guía está vacía.','The guide is empty.')}</div>`))+
  `<form data-f="gd" class="card form pad"><h2 class="full">${e?t('Editar apartado','Edit section'):t('Nuevo apartado','New section')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('gd','n',t('Título','Title'),'text','required maxlength="80"',e?e.n:'')}${ta('gd','b',t('Contenido','Content'),e?e.b:'','required maxlength="4000" rows="8"')}<div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'gdcancel','','sm'):''}</div></form>`}

/* ---------- Calendario administrativo ---------- */
const ACK=['Reunión','Plazo','Evento','Otro'];
function vSACal(){const e=ui.ac||null,today=new Date().toISOString().slice(0,10),L=(S.acal||[]).slice().sort((a,b)=>(a.d+(a.h||'')).localeCompare(b.d+(b.h||''))),up=L.filter(x=>x.d>=today),past=L.filter(x=>x.d<today).reverse();
  const row=x=>[`<b>${x.d.split('-').reverse().join('/')}</b>${x.h?' '+esc(x.h):''}`,pill(x.k,x.k==='Plazo'?'warn':'acc'),esc(x.n)+(x.note?`<div class="muted">${esc(x.note)}</div>`:''),`<span class="nw">${x.d===today?pill(t('Hoy','Today'),'good')+' ':''}${ico2('acedit',x.id,t('Editar','Edit'),'✎')} ${ico2('acdel',x.id,t('Eliminar','Delete'),'🗑','bad')}</span>`];
  return head(t('Calendario administrativo','Admin calendar'),t('Reuniones, plazos y fechas internas del staff. No se muestra a los pilotos.','Staff meetings, deadlines and internal dates. Not shown to pilots.'))+
  card(t('Próximos','Upcoming')+' ('+up.length+')',tbl([t('Fecha','Date'),t('Tipo','Type'),t('Detalle','Detail'),''],up.map(row),t('Nada programado.','Nothing scheduled.')))+
  (past.length?card(t('Pasados','Past'),tbl([t('Fecha','Date'),t('Tipo','Type'),t('Detalle','Detail'),''],past.slice(0,15).map(row))):'')+
  `<form data-f="ac" class="card form pad"><h2 class="full">${e?t('Editar fecha','Edit date'):t('Nueva fecha','New date')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('ac','n',t('Título','Title'),'text','required maxlength="80"',e?e.n:'')}${sel('ac','k',t('Tipo','Type'),ACK.map(k=>[k,k]),e?e.k:'Reunión')}${fld('ac','d',t('Fecha','Date'),'date','required',e?e.d:today)}${fld('ac','h',t('Hora (UTC, opcional)','Time (UTC, optional)'),'time','',e?e.h||'':'')}${ta('ac','note',t('Notas','Notes'),e?e.note||'':'','maxlength="300" rows="2"')}<div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'accancel','','sm'):''}</div></form>`}

/* ---------- acciones ---------- */
const scrollEnd=()=>window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'});
Object.assign(A,{
 ntedit:id=>{const n=(S.notam||[]).find(x=>x.id===id);if(!n)return;ui.nt=Object.assign({},n);render();scrollEnd()},ntcancel:()=>{ui.nt=null;render()},
 ntdel:id=>{const n=(S.notam||[]).find(x=>x.id===id);if(n)confirmModal(t('Eliminar NOTAM','Delete NOTAM'),t('Se eliminará «','«')+esc(n.n)+t('». No se puede deshacer.','». This cannot be undone.'),'ntdel',id)},
 expusr:()=>{const now=Date.now();csvDownload('usuarios-nexora',['Código','Nombre','País','Estado','Nivel','Red','ID VATSIM','ID IVAO','Hub','Horas','Vuelos','Millas','Puntos','Último vuelo'],realPilots().map(p=>{const s=stats(p.id),last=s.L.reduce((m,e)=>Math.max(m,e.depTs||0),0);return[p.id,p.name,p.country||'',p.status,p.rol?(p.rol==='admin'?'Admin':((S.roles.find(r=>r.id===p.rol)||{}).n||p.rol)):'Piloto',p.platform||'',p.vatsim||'',p.ivao||'',p.hub||'',(+s.h).toFixed(1),s.fl,Math.round(s.nm),s.pts,last?new Date(last).toISOString().slice(0,10):'']}));aud('Exportó usuarios (CSV)','');save()},
 expfl:()=>{csvDownload('vuelos-nexora',['Fecha','Piloto','Nombre','Vuelo','Origen','Destino','Avión','Red','Minutos','Millas','Estado'],S.log.slice().sort((a,b)=>(b.depTs||0)-(a.depTs||0)).map(e=>[e.depTs?new Date(e.depTs).toISOString().slice(0,16).replace('T',' '):'',e.pilot,(pilot(e.pilot)||{}).name||'',e.no||'',e.from,e.to,e.type||'',e.platform||'',e.mins,Math.round(e.nm||0),e.status]));aud('Exportó vuelos (CSV)','');save()},
 repcsv:()=>{csvDownload('reportes-vuelos',['Fecha','Piloto','Nombre','Vuelo','Origen','Destino','Avión','Red','Minutos','Millas','Estado'],repList().map(e=>[e.depTs?new Date(e.depTs).toISOString().slice(0,16).replace('T',' '):'',e.pilot,(pilot(e.pilot)||{}).name||'',e.no||'',e.from,e.to,e.type||'',e.platform||'',e.mins,Math.round(e.nm||0),e.status]))},
 repclr:()=>{ui.rep=null;render()},
 actf:id=>{ui.act=id;render()},
 actrem:id=>{const p=pilot(id);if(!p)return;notify(id,t('Hace tiempo que no vuelas con NEXORA AIR. ¡Te echamos de menos! Reserva tu próximo vuelo cuando quieras.','You have not flown with NEXORA AIR for a while. We miss you! Book your next flight whenever you like.'));aud('Recordatorio de actividad a '+p.name,id);done(t('Recordatorio enviado','Reminder sent'),1)},
 rwedit:id=>{const r=(S.rew||[]).find(x=>x.id===id);if(!r)return;ui.rw=Object.assign({},r);ui.rwImg=undefined;render();scrollEnd()},rwcancel:()=>{ui.rw=null;ui.rwImg=undefined;render()},
 rwimgdel:()=>{ui.rwImg=null;render()},
 rwdel:id=>{const r=(S.rew||[]).find(x=>x.id===id);if(r)confirmModal(t('Eliminar insignia','Delete badge'),t('Se quitará «','«')+esc(r.n)+t('» del catálogo. Lo ya conseguido por los pilotos se conserva.','» from the catalogue. What pilots already earned is kept.'),'rwdel',id)},
 gdedit:id=>{const g=(S.guide||[]).find(x=>x.id===id);if(!g)return;ui.gd=Object.assign({},g);render();scrollEnd()},gdcancel:()=>{ui.gd=null;render()},
 gddel:id=>{const g=(S.guide||[]).find(x=>x.id===id);if(g)confirmModal(t('Eliminar apartado','Delete section'),t('Se eliminará «','«')+esc(g.n)+t('».','».'),'gddel',id)},
 gdstart:()=>{S.guide=GUIDE0.map(x=>({id:uid('G'),n:x[0],b:x[1],ts:Date.now()}));aud('Cargó la guía administrativa básica','');done('',1)},
 acedit:id=>{const x=(S.acal||[]).find(y=>y.id===id);if(!x)return;ui.ac=Object.assign({},x);render();scrollEnd()},accancel:()=>{ui.ac=null;render()},
 acdel:id=>{const x=(S.acal||[]).find(y=>y.id===id);if(x)confirmModal(t('Eliminar fecha','Delete date'),t('Se eliminará «','«')+esc(x.n)+t('».','».'),'acdel',id)}
});
const delFrom=(k,id)=>{S[k]=(S[k]||[]).filter(x=>x.id!==id)};
Object.assign(F,{
 nt:d=>{const id=d.get('id'),s=parseLoc(d.get('s')),e=parseLoc(d.get('e')),ap=(d.get('ap')||'').trim().toUpperCase();if(!(s<e))return err('nt-err',t('La fecha de fin debe ser posterior al inicio.','The end must be after the start.'));
  const o={id:id||uid('NT'),n:d.get('n').trim(),ap,sev:d.get('sev'),s,e,b:d.get('b').trim()};const i=(S.notam||[]).findIndex(x=>x.id===o.id);if(i>=0)S.notam[i]=o;else S.notam.push(o);ui.nt=null;aud('Publicó un NOTAM',o.n);done(t('NOTAM guardado','NOTAM saved'),1)},
 ntdel:d=>{const n=(S.notam||[]).find(x=>x.id===d.get('id'));delFrom('notam',d.get('id'));if(n)aud('Eliminó un NOTAM',n.n);done(t('NOTAM eliminado','NOTAM deleted'))},
 hrs:d=>{const to=pilot(d.get('to')),fr=d.get('from')?pilot(d.get('from')):null,h=Math.round(parseFloat(d.get('h'))*10)/10,why=d.get('why').trim();
  if(!to||!isFinite(h)||h===0)return err('hrs-err',t('Indica un número de horas distinto de cero.','Enter a non-zero number of hours.'));if(fr&&fr.id===to.id)return err('hrs-err',t('Origen y destino no pueden ser el mismo piloto.','Source and target cannot be the same pilot.'));
  if(fr&&h<0)return err('hrs-err',t('Al transferir entre pilotos las horas deben ser positivas.','When transferring between pilots the hours must be positive.'));
  if(fr&&stats(fr.id).h<h)return err('hrs-err',t('El piloto de origen no tiene tantas horas.','The source pilot does not have that many hours.'));
  if(!fr&&h<0&&stats(to.id).h+h<0)return err('hrs-err',t('No se pueden dejar horas negativas.','Hours cannot go below zero.'));
  to.hAdj=Math.round(((+to.hAdj||0)+h)*10)/10;if(fr)fr.hAdj=Math.round(((+fr.hAdj||0)-h)*10)/10;
  aud('Ajuste de horas',(fr?fr.id+' → ':'')+to.id+' · '+(h>0?'+':'')+h+' h · '+why);
  notify(to.id,(h>0?t('Se te han sumado ','You were credited '):t('Se te han restado ','You were debited '))+Math.abs(h)+' h'+t(': ',': ')+why);if(fr)notify(fr.id,t('Se han transferido ','Transferred ')+h+' h '+t('a ','to ')+to.name+': '+why);
  done(t('Ajuste aplicado','Adjustment applied'),1)},
 repf:d=>{ui.rep={st:d.get('st'),pl:d.get('pl'),d0:d.get('d0'),d1:d.get('d1'),q:d.get('q')};render()},
 rw:d=>{const id=d.get('id'),pts=Math.round(+d.get('pts')),xp=Math.round(+d.get('xp'));if(!(pts>=0)||!(xp>=0))return err('rw-err',t('Puntos y XP no pueden ser negativos.','Points and XP cannot be negative.'));
  const old=(S.rew||[]).find(x=>x.id===id),o={id:id||uid('RW'),n:d.get('n').trim(),pts,xp,d:(d.get('d')||'').trim(),img:ui.rwImg!==undefined?(ui.rwImg||''):(old?old.img||'':'')};
  if(old){delete old.cost;delete old.stock;delete old.used;delete old.on;Object.assign(old,o)}else S.rew.push(o);ui.rw=null;ui.rwImg=undefined;aud('Guardó una insignia',o.n);done(t('Insignia guardada','Badge saved'),1)},
 rwdel:d=>{const r=(S.rew||[]).find(x=>x.id===d.get('id'));delFrom('rew',d.get('id'));if(r)aud('Eliminó una insignia',r.n);done(t('Insignia eliminada','Badge deleted'))},
 gd:d=>{const id=d.get('id'),o={id:id||uid('G'),n:d.get('n').trim(),b:d.get('b').trim(),ts:Date.now()},i=(S.guide||[]).findIndex(x=>x.id===o.id);if(i>=0)S.guide[i]=o;else S.guide.push(o);ui.gd=null;aud('Editó la guía administrativa',o.n);done(t('Apartado guardado','Section saved'),1)},
 gddel:d=>{delFrom('guide',d.get('id'));aud('Eliminó un apartado de la guía','');done(t('Apartado eliminado','Section deleted'))},
 ac:d=>{const id=d.get('id'),o={id:id||uid('AC'),n:d.get('n').trim(),k:d.get('k'),d:d.get('d'),h:d.get('h')||'',note:(d.get('note')||'').trim()},i=(S.acal||[]).findIndex(x=>x.id===o.id);if(i>=0)S.acal[i]=o;else S.acal.push(o);ui.ac=null;aud('Guardó una fecha del calendario administrativo',o.n);done(t('Fecha guardada','Date saved'),1)},
 acdel:d=>{delFrom('acal',d.get('id'));aud('Eliminó una fecha del calendario administrativo','');done(t('Fecha eliminada','Date deleted'))}
});

/* ---------- registro en menús, permisos y rutas ---------- */
Object.assign(STF,{'s-notam':vSNotam,'s-horas':vSHoras,'s-export':vSExport,'s-actividad':vSActividad,'s-reportes':vSReportes,'s-recompensas':vSRecomp,'s-guia':vSGuia,'s-acal':vSACal});
Object.assign(SPERM,{'s-notam':'noticias','s-horas':'admin','s-export':'pilotos','s-actividad':'pilotos','s-reportes':'revision','s-recompensas':'operaciones','s-guia':'noticias','s-acal':'operaciones'});
Object.assign(TABL,{'s-pilotos':['Pilotos','Pilots'],'s-notam':['NOTAM','NOTAM'],'s-horas':['Transferir horas','Transfer hours'],'s-export':['Exportar','Export'],'s-actividad':['Actividad','Activity'],'s-reportes':['Reportes','Reports'],'s-recompensas':['Insignias','Badges'],'s-guia':['Guía administrativa','Admin guide'],'s-acal':['Calendario administrativo','Admin calendar'],'p-recompensas':['Recompensas','Rewards']});
const sgAdd=(g,k)=>{const x=SG.find(y=>y[0]===g);if(x&&!x[2].includes(k))x[2].push(k)};
['s-actividad','s-horas','s-export'].forEach(k=>sgAdd('s-pilotos',k));['s-recompensas'].forEach(k=>sgAdd('s-operaciones',k));sgAdd('s-revision','s-reportes');['s-notam'].forEach(k=>sgAdd('s-noticias',k));['s-guia','s-acal'].forEach(k=>sgAdd('s-marca',k));


document.addEventListener('change',async e=>{const x=e.target;if(x.id!=='rw-file'||!x.files||!x.files[0])return;const d=await readPng(x.files[0],256,256);x.value='';
  if(!d)return toast(t('Solo se admiten archivos PNG válidos.','Only valid PNG files are accepted.'));ui.rwImg=d;const pv=document.getElementById('rw-prev');if(pv)pv.innerHTML=medalOr(d,'',64)+btn(t('Quitar imagen','Remove image'),'rwimgdel','','sm bad')});

/* horas mínimas de cada rango (Staff › Configuración) */
Object.assign(F,{
 rk:d=>{const h=[0];for(let k=1;k<RANKS.length;k++){const v=Math.round(+d.get('h'+k));if(!isFinite(v)||v<1||v>100000)return err('rk-err',t('Indica horas válidas (entre 1 y 100000) para cada rango.','Enter valid hours (1 to 100000) for every rank.'));h.push(v)}
   for(let k=1;k<h.length;k++)if(h[k]<=h[k-1])return err('rk-err',t('Cada rango debe pedir más horas que el anterior ('+t(RANKS[k][0],RANKS[k][1])+').','Each rank must need more hours than the previous one ('+t(RANKS[k][0],RANKS[k][1])+').'));
   S.rankCfg={h};aud('Cambió las horas de rango',h.slice(1).join(' / '));done(t('Rangos guardados','Ranks saved'))}
});

/* el cuadro de rangos vive en la pestaña Pilotos */
{const base=vSPilotos;STF['s-pilotos']=()=>base()+rkCard()}

/* eventos: cambiar el día de inicio y de fin */
Object.assign(A,{
 evedit:id=>{const e=S.events.find(x=>x.id===id);if(!e)return;modal(t('Fechas y aeronave del evento','Event dates and aircraft')+' · '+esc(e.n),`<form data-f="evd" data-id="${esc(id)}" class="form pad">${fld('evd','s',t('Día de inicio','Start day'),'date','required',dIso(e.s))}${fld('evd','e',t('Día de fin','End day'),'date','required',dIso(e.e))}${acReqSel('evd',e.ac||'')}<div class="full err" id="evd-err" hidden></div><div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Guardar fechas','Save dates')}</button>${btn(t('Cancelar','Cancel'),'xm','','')}</div></form>`)}
});
Object.assign(F,{
 evd:(d,f)=>{const e=S.events.find(x=>x.id===f.dataset.id);if(!e)return;const s=dayS(d.get('s')),en=dayE(d.get('e'));if(!s||!en||en<s)return err('evd-err',t('El día de fin no puede ser anterior al de inicio.','The end day cannot be before the start day.'));
   e.s=s;e.e=en;e.rng=1;e.ac=d.get('ac')||undefined;aud('Cambió las fechas o la aeronave del evento',e.n+' · '+d.get('s')+' → '+d.get('e'));done(t('Fechas guardadas','Dates saved'))}
});

/* Configuración de la página: marca (logos, fondo) y configuración general en una sola pestaña */
const noHead=h=>h.replace(/^<div class="head">.*?<\/h1>(<p>.*?<\/p>)?<\/div><\/div>/s,'');
function vSPagina(){const p=me(),a=can('admin',p),c=can('sistema',p);
  return head(t('Configuración de la página','Page settings'),t('Marca, fondo y ajustes generales de la web en un solo sitio.','Brand, background and general website settings in one place.'))+
   (a?`<h2 class="rt-h">${t('Marca y aspecto','Brand and look')}</h2>`+noHead(vSMarca()):'')+(c?`<h2 class="rt-h">${t('Ajustes generales','General settings')}</h2>`+noHead(vSConfig()):'')}
STF['s-marca']=vSPagina;STF['s-config']=vSPagina;TABL['s-marca']=['Configuración página','Page settings'];
SPERM['s-marca']='sistema';

F.sec=d=>{if(!isAdmin(me()))return;const n=k=>Math.round(+d.get(k)),o={pw:Math.min(64,Math.max(6,n('pw')||8)),att:Math.min(20,Math.max(3,n('att')||5)),lock:Math.min(1440,Math.max(1,n('lock')||10))};S.secCfg=o;aud('Cambió la política de seguridad',`pw ${o.pw} · intentos ${o.att} · bloqueo ${o.lock} min`);done(t('Política guardada','Policy saved'))};
A.secreset=()=>{if(!isAdmin(me()))return;delete S.secCfg;aud('Restableció la política de seguridad');done(t('Valores restablecidos','Defaults restored'))};
