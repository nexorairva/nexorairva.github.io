/* ----- Auditorías de red (VATSIM / IVAO): datos que piden las redes, con descarga en PDF y CSV -----
   Solo lee datos existentes (pilotos y vuelos completados). Sin cambios de esquema. Permiso: admin. */
const AUD_NETS=['VATSIM','IVAO'],AUD_DAYS=90;
/* Requisitos de VATSIM según VATSIM-POL-VA Partner v1.5 (15 ene 2026) y VA Associate v1.2: contrástalos con la política vigente.
   Partner: auditoría cada 90 días; 50 vuelos y 15 pilotos distintos en 90 días con el prefijo del VA; responder en 10 días (aviso a las 96 h); baja tras la 2.ª auditoría fallida.
   Associate: auditoría cada 60 días, 50 vuelos y 10 pilotos en 60 días, crecimiento del 20 %, máximo 180 días (se audita contra los requisitos de Partner). */
const AUD_REQ={VATSIM:[
  {k:'fl',es:'Partner: al menos 50 vuelos en la red en 90 días',en:'Partner: at least 50 flights on the network in 90 days',m:'flights',min:50},
  {k:'act',es:'Partner: al menos 15 pilotos distintos que hayan volado en 90 días',en:'Partner: at least 15 distinct pilots who flew in 90 days',m:'flew',min:15},
  {k:'reg',es:'Todos los pilotos del roster con ID de VATSIM vinculado',en:'Every roster pilot has a linked VATSIM ID',m:'reg',min:1}],IVAO:[
  {k:'p30',es:'Mínimo: al menos 1 piloto activo en los últimos 30 días',en:'Minimum: at least 1 active pilot in the last 30 days',m:'p30',min:1},
  {k:'h30',es:'Mínimo: al menos 1 hora de vuelo en los últimos 30 días',en:'Minimum: at least 1 flight hour in the last 30 days',m:'h30',min:1}]};
/* IVAO (reglas F.5): se mide por mes; 2 meses seguidos sin 1 piloto y 1 h = pérdida de certificación. Estrellas: nivel = min(pilotos activos, horas) -> 0:1-4, 1:5-9, 2:10-14, 3:15-24, 4:25-39, 5:40+.
   Subir/bajar de estrella exige 3 meses seguidos. Web con dominio de pago y logo de IVAO enlazado (7 días tras aprobar); cada plan de vuelo lleva la remark IVAOVA/<ICAO>; responder en 7 días; si no cumples, suspensión de 15 días. */
const ivaoStar=(p,h)=>{const n=Math.min(p,h);return n<1?null:n>=40?5:n>=25?4:n>=15?3:n>=10?2:n>=5?1:0};
const audQ=x=>{x=String(x==null?'':x);return /^[=+\-@\t\r]/.test(x)?"'"+x:x};
const audCsv=rows=>'﻿'+rows.map(r=>r.map(c=>{c=audQ(c);return /[",;\n\r]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(',')).join('\r\n');
const audShort=n=>{const w=String(n||'').trim().split(/\s+/).filter(Boolean);return w.length?w[0]+(w.length>1?' '+w[1][0]+'.':''):''};
function audData(net){const now=Date.now(),from=now-AUD_DAYS*864e5,key=net.toLowerCase();
  const P=(typeof realPilots==='function'?realPilots():S.pilots.filter(p=>p.status==='Active'&&!p.sys)).filter(p=>p.status==='Active'),
    reg=P.filter(p=>String(p[key]||(p.pubnet&&p.pubnet[key[0]])||'').trim()),
    F=S.log.filter(e=>e.status==='Completado'&&e.platform===net&&e.depTs>=from&&e.depTs<=now).sort((a,b)=>b.depTs-a.depTs),
    byP={};F.forEach(e=>{const o=byP[e.pilot]||(byP[e.pilot]={n:0,m:0,last:0});o.n++;o.m+=(e.mins||0);o.last=Math.max(o.last,e.depTs)});
  const cid=p=>String(p[key]||(p.pubnet&&p.pubnet[key[0]])||'').trim();
  const pil=reg.map(p=>{const s=stats(p.id),o=byP[p.id]||{n:0,m:0,last:0};return{id:p.id,name:audShort(p.name),cid:cid(p),rank:s.rank.n,joined:p.joined||0,fl:o.n,h:o.m/60,last:o.last}}).sort((a,b)=>String(a.id).localeCompare(String(b.id),undefined,{numeric:true}));
  const fl=F.map(e=>{const p=S.pilots.find(x=>x.id===e.pilot)||{};return{ts:e.depTs,cs:String(e.cs||e.no||'').toUpperCase(),pid:e.pilot,cid:cid(p),from:icaoOf(e.from)||e.from,to:icaoOf(e.to)||e.to,type:e.type||'',mins:e.mins||0,nm:e.nm||0,ses:e.session||''}});
  const f30=F.filter(e=>e.depTs>=now-30*864e5),m={p30:new Set(f30.map(e=>e.pilot)).size,h30:f30.reduce((a,e)=>a+(e.mins||0),0)/60,reg:reg.length,flew:Object.keys(byP).length,flights:F.length,hours:F.reduce((a,e)=>a+(e.mins||0),0)/60,miles:F.reduce((a,e)=>a+(e.nm||0),0)};
  return{net,now,from,m,pil,fl,checks:(AUD_REQ[net]||[]).map(r=>({es:r.es,en:r.en,have:Math.round(m[r.m]*10)/10,min:r.min,ok:m[r.m]>=r.min}))}}

/* ----- Generador mínimo de PDF con texto (Helvetica, A4) ----- */
function miniPdf(items,footer){const PW=595,PH=842,M=40,pages=[[]];let y=PH-M;
  const enc=s=>String(s==null?'':s).replace(/[→⇒]/g,'->').replace(/[—–]/g,'-').replace(/[“”«»]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,'...').replace(/[^\x20-\x7e\xa0-\xff]/g,'?').replace(/[\\()]/g,'\\$&');
  const W=(s,sz)=>String(s).length*sz*.52,fit=(s,w,sz)=>{s=String(s==null?'':s);let n=Math.max(1,Math.floor(w/(sz*.52)));return s.length>n?s.slice(0,Math.max(1,n-1))+'.':s};
  const put=(x,yy,s,sz,b)=>pages[pages.length-1].push(`BT /F${b?2:1} ${sz} Tf ${x.toFixed(1)} ${yy.toFixed(1)} Td (${enc(s)}) Tj ET`);
  const line=(yy,g)=>pages[pages.length-1].push(`${g} G 0.5 w ${M} ${yy.toFixed(1)} m ${PW-M} ${yy.toFixed(1)} l S`);
  const need=h=>{if(y-h<M+24){pages.push([]);y=PH-M}};
  items.forEach(it=>{
    if(it.t==='h1'){need(34);put(M,y-18,it.s,18,1);y-=28}
    else if(it.t==='h2'){need(30);y-=8;put(M,y-12,it.s,12,1);y-=16;line(y,'0.6');y-=6}
    else if(it.t==='p'){const sz=it.sz||10,cols=Math.max(20,Math.floor((PW-2*M)/(sz*.52))),ws=String(it.s).split(/\s+/),ls=[];let cur='';ws.forEach(w=>{if((cur+' '+w).trim().length>cols){ls.push(cur);cur=w}else cur=(cur+' '+w).trim()});if(cur)ls.push(cur);ls.forEach(l=>{need(sz+5);put(M,y-sz,l,sz,it.b);y-=sz+4});y-=2}
    else if(it.t==='row'){const sz=8.5,tw=PW-2*M,tot=it.w.reduce((a,b)=>a+b,0);need(14);let x=M;it.c.forEach((c,i)=>{const w=tw*it.w[i]/tot;put(x+2,y-9,fit(c,w-4,sz),sz,it.b);x+=w});y-=13;line(y+1,it.b?'0.3':'0.85')}
    else if(it.t==='gap'){y-=it.h||8}});
  const N=pages.length,objs=[],add=s=>{objs.push(s);return objs.length};
  add('<< /Type /Catalog /Pages 2 0 R >>');add('PAGES');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids=[];pages.forEach((p,i)=>{const ft=`BT /F1 8 Tf ${M} ${M-6} Td (${enc(footer+' - '+(i+1)+'/'+N)}) Tj ET`,body=p.join('\n')+'\n'+ft,c=add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${c} 0 R >>`))});
  objs[1]=`<< /Type /Pages /Count ${N} /Kids [${kids.map(k=>k+' 0 R').join(' ')}] >>`;
  let out='%PDF-1.4\n',offs=[];objs.forEach((o,i)=>{offs.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
  const xr=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  return new Blob([Uint8Array.from(out,c=>c.charCodeAt(0)&255)],{type:'application/pdf'})}

function audPdf(net){const d=audData(net),L=x=>t(x[0],x[1]),nf1=v=>(Math.round(v*10)/10).toFixed(1),I=[];
  I.push({t:'h1',s:'NEXORA AIR VA - '+L(['Informe de auditoría','Audit report'])+' '+net});
  I.push({t:'p',s:'ICAO NXR · IATA ND · '+L(['indicativo NEXO','callsign NEXO'])+' · nexoraair.com · '+(typeof VAP_MAIL==='function'?VAP_MAIL():'')});
  I.push({t:'p',s:L(['Periodo','Period'])+': '+fd(d.from)+' - '+fd(d.now)+' (UTC, '+AUD_DAYS+' '+L(['días','days'])+') · '+L(['Generado','Generated'])+': '+fdt(d.now)});
  I.push({t:'h2',s:L(['Resumen','Summary'])});
  [[L(['Pilotos activos con ID de '+net,'Active pilots with a '+net+' ID']),d.m.reg],[L(['Pilotos que han volado en el periodo','Pilots who flew in the period']),d.m.flew],[L(['Vuelos completados','Completed flights']),d.m.flights],[L(['Horas de vuelo','Flight hours']),nf1(d.m.hours)],[L(['Millas náuticas','Nautical miles']),Math.round(d.m.miles)]].forEach(r=>I.push({t:'row',c:[r[0],String(r[1])],w:[5,1]}));
  if(d.checks.length){I.push({t:'h2',s:L(['Requisitos de la red (orientativos)','Network requirements (indicative)'])});d.checks.forEach(c=>I.push({t:'row',c:[L([c.es,c.en]),c.have+' / '+c.min,c.ok?L(['Cumple','Met']):L(['No cumple','Not met'])],w:[8,1.2,1.2]}));
    I.push({t:'p',s:audNote(net,d,L),sz:8})}
  I.push({t:'h2',s:L(['Plantilla de pilotos','Pilot roster'])+' ('+d.pil.length+') - '+L(['vuelos y horas de los últimos 90 días','flights and hours in the last 90 days'])});
  I.push({t:'row',b:1,c:[L(['ID piloto','Pilot ID']),L(['Piloto','Pilot']),'ID '+net,L(['Rango','Rank']),L(['Alta','Joined']),L(['Vuelos','Flights']),L(['Horas','Hours']),L(['Últ. vuelo','Last flight'])],w:[1.1,1.6,1.2,1.6,1.2,.9,.9,1.3]});
  d.pil.forEach(p=>I.push({t:'row',c:[p.id,p.name,p.cid,p.rank,p.joined?fd(p.joined):'-',p.fl,nf1(p.h),p.last?fd(p.last):'-'],w:[1.1,1.6,1.2,1.6,1.2,.9,.9,1.3]}));
  I.push({t:'h2',s:L(['Vuelos del periodo','Flights in the period'])+' ('+d.fl.length+')'});
  I.push({t:'row',b:1,c:[L(['Fecha UTC','Date UTC']),L(['Indicativo','Callsign']),L(['Piloto','Pilot']),'ID '+net,L(['Origen','From']),L(['Destino','To']),L(['Avión','Aircraft']),'Min'],w:[1.3,1.4,1.1,1.2,1,1,1,.7]});
  d.fl.forEach(f=>I.push({t:'row',c:[fd(f.ts),f.cs,f.pid,f.cid,f.from,f.to,f.type,f.mins],w:[1.3,1.4,1.1,1.2,1,1,1,.7]}));
  I.push({t:'gap',h:10});I.push({t:'p',s:L(['Documento generado por la plataforma de NEXORA AIR VA a partir de sus propios registros. Los nombres se muestran abreviados.','Document generated by the NEXORA AIR VA platform from its own records. Names are shown abbreviated.']),sz:8});
  return miniPdf(I,'NEXORA AIR VA - '+net+' - '+fd(d.now))}

function audCsvP(net){const d=audData(net);return audCsv([['ID piloto','Piloto','ID '+net,'Rango','Alta','Vuelos '+AUD_DAYS+' d','Horas '+AUD_DAYS+' d','Ultimo vuelo']].concat(d.pil.map(p=>[p.id,p.name,p.cid,p.rank,p.joined?fd(p.joined):'',p.fl,(Math.round(p.h*10)/10),p.last?fd(p.last):''])))}
function audCsvV(net){const d=audData(net);return audCsv([['Fecha UTC','Indicativo','ID piloto','ID '+net,'Origen','Destino','Avion','Minutos','Millas nm','Sesion']].concat(d.fl.map(f=>[fd(f.ts)+' '+fz(f.ts),f.cs,f.pid,f.cid,f.from,f.to,f.type,f.mins,Math.round(f.nm),f.ses])))}

/* ----- Contador de la próxima auditoría (S.audCfg, solo admin; colección propia en nx_docs, sin cambios de esquema) ----- */
const AUD_CYC={VATSIM:90,IVAO:30};
const audCfg=net=>Object.assign({next:'',lead:14,cyc:AUD_CYC[net]||90},(S.audCfg||{})[net]||{});
function audDue(net){const c=audCfg(net);if(!/^\d{4}-\d{2}-\d{2}$/.test(c.next))return null;const target=Date.parse(c.next+'T00:00:00Z');if(isNaN(target))return null;
  const days=Math.ceil((target-Date.now())/864e5),lead=Math.max(1,+c.lead||14);return{c,target,days,lead,start:target-lead*864e5,st:days<0?'late':days<=lead?'prep':'ok'}}
function audAlerts(){if(typeof can!=='function'||!can(SPERM['s-auditorias']))return[];const o=[];
  AUD_NETS.forEach(n=>{const d=audDue(n);if(!d||d.st==='ok')return;o.push([d.st==='late'?t('Auditoría '+n+' vencida desde hace '+(-d.days)+' d','Overdue '+n+' audit: '+(-d.days)+' d ago'):t('Auditoría '+n+': faltan '+d.days+' d, prepara el informe','Audit '+n+': '+d.days+' d left, prepare the report'),d.st==='late'?'bad':'warn','s-auditorias'])});return o}
const audCountdown=net=>{const d=audDue(net),c=audCfg(net),sel=(v,a)=>`<option value="${v}"${+c.lead===v?' selected':''}>${a}</option>`;
  const state=!d?`<p class="muted">${t('Aún no hay fecha. Cuando la red te avise de la auditoría (o tras la última), apunta aquí la fecha límite y te avisaremos con antelación en el Resumen.','No date yet. When the network notifies you of the audit (or after the last one), set the deadline here and we will warn you in advance on the Summary.')}</p>`:
    `<p style="font-size:1.1em;margin:0"><b>${d.st==='late'?t('Vencida hace '+(-d.days)+' días','Overdue by '+(-d.days)+' days'):t('Faltan '+d.days+' días','In '+d.days+' days')}</b> · ${pill(d.st==='late'?t('Vencida','Overdue'):d.st==='prep'?t('Toca preparar','Time to prepare'):t('En plazo','On track'),d.st==='late'?'bad':d.st==='prep'?'warn':'good')}</p>
    <p class="muted" style="margin:4px 0 0">${t('Fecha límite: ','Deadline: ')+fd(d.target)+' · '+t('Empieza a preparar el ','Start preparing on ')+fd(d.start)+' ('+d.lead+' '+t('días antes','days before')+')'}</p>`;
  return card(t('Próxima auditoría de '+net,'Next '+net+' audit'),`<div class="pad stack">${state}
    <form data-f="audcfg" class="form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end"><input type="hidden" name="net" value="${net}">
      <label>${t('Fecha límite','Deadline')}<br><input type="date" name="next" value="${esc(c.next)}" required></label>
      <label>${t('Avisar con','Warn')}<br><select name="lead">${sel(7,t('7 días','7 days'))}${sel(14,t('14 días','14 days'))}${sel(21,t('21 días','21 days'))}${sel(30,t('30 días','30 days'))}</select></label>
      <label>${t('Ciclo (días)','Cycle (days)')}<br><input type="number" name="cyc" min="7" max="365" value="${+c.cyc}" style="width:90px"></label>
      <button class="btn pri" type="submit">${t('Guardar','Save')}</button></form>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Auditoría entregada: siguiente en '+c.cyc+' días','Audit sent: next in '+c.cyc+' days'),'audsent',net,'sm')}${d?btn(t('Quitar fecha','Clear date'),'audclr',net,'sm'):''}</div>
    <p class="muted" style="margin:0">${t('VATSIM: Partner cada 90 días, Associate cada 60 (confirma el ciclo en el aviso que te envíen). Tienes 10 días para responder desde la petición.','VATSIM: Partner every 90 days, Associate every 60 (confirm in the notice you receive). You have 10 days to reply from the request.')}</p></div>`)};
const audNote=(net,d,L)=>net==='VATSIM'?L(['Datos de la política oficial de VATSIM (Partner v1.5 y Associate v1.2); contrástalos con la versión vigente.','From VATSIM\'s official policy (Partner v1.5, Associate v1.2); check against the current version.']):(()=>{const st=ivaoStar(Math.floor(d.m.p30),d.m.h30);return L(['Reglas F.5 de IVAO. Nivel actual por los últimos 30 días: '+(st==null?'sin certificación mínima':st+' estrella(s)')+'. Cambiar de estrella exige 3 meses seguidos; 2 meses sin el mínimo = pérdida de la certificación. Cada plan de vuelo debe llevar IVAOVA/<ICAO>.','IVAO rules F.5. Current level from the last 30 days: '+(st==null?'below minimum':st+' star(s)')+'. A star change needs 3 consecutive months; 2 months below the minimum lose certification. Every flight plan must carry IVAOVA/<ICAO>.'])})();
function vSAudRed(){const net=AUD_NETS.includes(ui.audNet)?ui.audNet:'VATSIM',d=audData(net),nf1=v=>(Math.round(v*10)/10).toFixed(1);
  const tabs=`<div style="display:flex;gap:8px;flex-wrap:wrap">${AUD_NETS.map(n=>btn(n,'audnet',n,n===net?'pri':'')).join('')}</div>`;
  const tiles=`<div class="card tiles"><div><b>${d.m.reg}</b><span>${t('pilotos con ID de '+net,'pilots with a '+net+' ID')}</span></div><div><b>${d.m.flew}</b><span>${t('han volado en 90 días','flew in 90 days')}</span></div><div><b>${d.m.flights}</b><span>${t('vuelos en 90 días','flights in 90 days')}</span></div><div><b>${nf1(d.m.hours)}</b><span>${t('horas','hours')}</span></div></div>`;
  const checks=d.checks.length?card(t('Requisitos de la red (orientativos)','Network requirements (indicative)'),tbl([t('Requisito','Requirement'),'>'+t('Ahora','Now'),'>'+t('Meta','Target'),t('Estado','Status')],d.checks.map(c=>[t(c.es,c.en),'>'+c.have,'>'+c.min,pill(c.ok?t('Cumple','Met'):t('Falta','Missing'),c.ok?'good':'warn')]))+`<p class="muted pad">${audNote(net,d,x=>t(x[0],x[1]))}</p>`):
    card(t('Requisitos de la red','Network requirements'),`<p class="pad muted">${t('Aún no hay requisitos de IVAO cargados. Cuando recibas su política o su aviso de auditoría, pásamelos y los añado aquí con su estado.','No IVAO requirements loaded yet. When you get their policy or audit notice, send it over and they will be added here with their status.')}</p>`);
  const roster=card(t('Plantilla de pilotos','Pilot roster')+' · '+d.pil.length,tbl([t('ID piloto','Pilot ID'),t('Piloto','Pilot'),'ID '+net,t('Rango','Rank'),t('Alta','Joined'),'>'+t('Vuelos 90 d','Flights 90 d'),'>'+t('Horas 90 d','Hours 90 d'),t('Último vuelo','Last flight')],d.pil.slice(0,60).map(p=>[`<span class="mono">${esc(p.id)}</span>`,esc(p.name),`<span class="mono">${esc(p.cid)}</span>`,esc(p.rank),p.joined?fd(p.joined):'—','>'+p.fl,'>'+nf1(p.h),p.last?fd(p.last):'—']),t('Ningún piloto activo ha indicado su ID de '+net+'.','No active pilot has entered a '+net+' ID.'))+(d.pil.length>60?`<p class="muted pad">${t('Se muestran 60 de '+d.pil.length+'; el PDF y el CSV llevan todos.','Showing 60 of '+d.pil.length+'; the PDF and CSV include all.')}</p>`:''));
  const flights=card(t('Vuelos de los últimos 90 días','Flights in the last 90 days')+' · '+d.fl.length,tbl([t('Fecha (UTC)','Date (UTC)'),t('Indicativo','Callsign'),t('Piloto','Pilot'),'ID '+net,t('Ruta','Route'),t('Avión','Aircraft'),'>Min'],d.fl.slice(0,15).map(f=>[fd(f.ts),`<span class="mono">${esc(f.cs)}</span>`,esc(f.pid),`<span class="mono">${esc(f.cid)}</span>`,esc(f.from)+' → '+esc(f.to),esc(f.type),'>'+f.mins]),t('Sin vuelos completados en '+net+' en este periodo.','No completed flights on '+net+' in this period.'))+(d.fl.length>15?`<p class="muted pad">${t('Últimos 15 de '+d.fl.length+'; el PDF y el CSV llevan todos.','Latest 15 of '+d.fl.length+'; the PDF and CSV include all.')}</p>`:''));
  return head(t('Auditorías de red','Network audits'),t('Los datos que piden VATSIM e IVAO, calculados con los registros de la plataforma. Descarga el informe en PDF para enviarlo, o los datos en CSV.','The data VATSIM and IVAO ask for, computed from the platform records. Download the report as PDF to send it, or the data as CSV.'))+tabs+
    `<div class="card pad stack"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${btn('⬇ '+t('Informe PDF','PDF report')+' · '+net,'audpdf',net,'pri')}${btn('⬇ '+t('Pilotos (CSV)','Pilots (CSV)'),'audcsvp',net)}${btn('⬇ '+t('Vuelos (CSV)','Flights (CSV)'),'audcsvv',net)}</div><p class="muted" style="margin:0">${t('Periodo: ','Period: ')+fd(d.from)+' – '+fd(d.now)+' (UTC). '+t('Los nombres salen abreviados. Cada descarga queda anotada en Auditoría.','Names are abbreviated. Each download is logged in Audit.')}</p></div>`+audCountdown(net)+tiles+checks+roster+flights}

Object.assign(A,{audnet:n=>{if(AUD_NETS.includes(n)){ui.audNet=n;render()}},
  audpdf:n=>{if(!AUD_NETS.includes(n))return;saveBlob(audPdf(n),'NEXORA-AIR-auditoria-'+n+'-'+new Date().toISOString().slice(0,10)+'.pdf');aud('Descargó el informe de auditoría '+n,'');toast(t('Informe PDF generado','PDF report generated'))},
  audcsvp:n=>{if(!AUD_NETS.includes(n))return;saveBlob(new Blob([audCsvP(n)],{type:'text/csv;charset=utf-8'}),'NEXORA-AIR-pilotos-'+n+'.csv');aud('Descargó los pilotos de '+n+' (CSV)','')},
  audcsvv:n=>{if(!AUD_NETS.includes(n))return;saveBlob(new Blob([audCsvV(n)],{type:'text/csv;charset=utf-8'}),'NEXORA-AIR-vuelos-'+n+'.csv');aud('Descargó los vuelos de '+n+' (CSV)','')}});
F.audcfg=d=>{if(!isAdmin(me()))return;const net=d.get('net');if(!AUD_NETS.includes(net))return;const next=String(d.get('next')||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(next)||isNaN(Date.parse(next)))return toast(t('Fecha no válida','Invalid date'));
  const lead=[7,14,21,30].includes(+d.get('lead'))?+d.get('lead'):14,cyc=Math.min(365,Math.max(7,Math.round(+d.get('cyc'))||AUD_CYC[net]));S.audCfg=Object.assign({},S.audCfg,{[net]:{next,lead,cyc}});aud('Fijó la próxima auditoría '+net,next);done(t('Fecha guardada','Date saved'))};
Object.assign(A,{audsent:n=>{if(!isAdmin(me())||!AUD_NETS.includes(n))return;const c=audCfg(n),nx=new Date(Date.now()+c.cyc*864e5).toISOString().slice(0,10);S.audCfg=Object.assign({},S.audCfg,{[n]:{next:nx,lead:c.lead,cyc:c.cyc}});aud('Auditoría '+n+' entregada; próxima',nx);done(t('Próxima auditoría: '+nx,'Next audit: '+nx))},
  audclr:n=>{if(!isAdmin(me())||!AUD_NETS.includes(n))return;const o=Object.assign({},S.audCfg);delete o[n];S.audCfg=o;aud('Quitó la fecha de auditoría '+n,'');done(t('Fecha eliminada','Date cleared'))}});
STF['s-auditorias']=vSAudRed;SPERM['s-auditorias']='admin';TABL['s-auditorias']=['Auditorías de red','Network audits'];sgAdd('s-marca','s-auditorias');
