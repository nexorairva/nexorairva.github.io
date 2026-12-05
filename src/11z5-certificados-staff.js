/* ----- Staff · Certificados: emitir a mano, reenviar el aviso, ver/descargar y revocar -----
   Los certificados automáticos salen de settle() (02-data-state.js) cuando el piloto cumple un tour, evento o desafío. Aquí el staff
   puede emitir uno a mano (ref 'cm:<tipo>:<id>', settle() no los toca) o volver a avisar al piloto si algo falló. Escribir en tx
   de otro piloto exige el permiso «revision» (RLS), el mismo que el ajuste manual de puntos. */
const CERT_K={ch:['Desafío','Challenge'],tour:['Tour','Tour'],ev:['Evento','Event'],otro:['Logro','Achievement']};
/* Catálogo: todo lo que da certificado, con sus puntos y XP (desafíos, tours y eventos creados). */
function certCatalog(){const o=[];(CHALL||[]).forEach(c=>o.push({v:'ch:'+c.id,k:'ch',n:c.n,pts:+c.pts||0,xp:+c.xp||0}));(typeof TOURS!=='undefined'?TOURS:[]).forEach(c=>o.push({v:'tour:'+c.id,k:'tour',n:c.n,pts:+c.pts||0,xp:+c.xp||0}));(S.events||[]).forEach(c=>o.push({v:'ev:'+c.id,k:'ev',n:c.n,pts:+c.x||0,xp:60}));return o}
const certIsMan=x=>/^cm:/.test(x.ref);
function vSCert(){const f=ui.certF||'',Ps=realPilots().filter(p=>p.status!=='Pending'),pn=id=>{const p=P_(id);return p?(p.name||p.id):id},
  names=[...new Set([...(typeof BASE!=='undefined'?BASE:[]),...CHALL,...(typeof TOURS!=='undefined'?TOURS:[]),...S.events].map(x=>x.n).filter(Boolean))].sort(),
  cat=certCatalog(),rows=[];Ps.forEach(p=>{if(f&&p.id!==f)return;certList(p.id).forEach(x=>rows.push({p,x}))});rows.sort((a,b)=>b.x.ts-a.x.ts);
  const L=rows.slice(0,200).map(({p,x})=>{const k=certKind(x.ref),id=esc(p.id+'|'+x.ref);
    return[esc(p.id)+' · '+esc(pn(p.id)),t(...k),esc(certName(x)),fd(x.ts),certIsMan(x)?pill(t('Manual','Manual'),'warn'):pill(t('Automático','Automatic'),'ok'),
    `<span class="nw"><button class="btn sm" data-a="scertview" data-id="${id}">${t('Ver','View')}</button> <button class="btn sm" data-a="scertnote" data-id="${id}">${t('Avisar','Notify')}</button>${certIsMan(x)?` <button class="btn sm bad" data-a="scertdel" data-id="${id}" aria-label="${t('Revocar','Revoke')}">🗑</button>`:''}</span>`]});
  return head(t('Certificados','Certificates'),t('Los certificados se generan solos cuando un piloto cumple un tour, evento o desafío. Desde aquí puedes emitir uno a mano, volver a avisar al piloto o revocar los manuales si hubo un error.','Certificates are generated automatically when a pilot completes a tour, event or challenge. From here you can issue one by hand, notify the pilot again or revoke manual ones if something went wrong.'))+
  `<form data-f="emitcert" class="card form pad"><h2 class="full">${t('Emitir certificado','Issue certificate')}</h2>
  ${sel('ec','pilot',t('Piloto','Pilot'),Ps.map(p=>[p.id,p.id+' · '+pn(p.id)]))}
  <label class="full">${t('Certificado','Certificate')}<select id="ec-item" name="item">${[['ch',t('Desafíos','Challenges')],['tour','Tours'],['ev',t('Eventos','Events')]].map(([k,l])=>{const L=cat.filter(x=>x.k===k);return L.length?`<optgroup label="${esc(l)}">${L.map(x=>`<option value="${esc(x.v)}">${esc(x.n)} · ${x.pts} ${t('pts','pts')} · ${x.xp} XP</option>`).join('')}</optgroup>`:''}).join('')}<option value="otro">${t('Otro (logro personalizado)…','Other (custom achievement)…')}</option></select></label>
  <div id="ec-custom" class="full" hidden>${fld('ec','n',t('Nombre del logro','Achievement name'),'text','maxlength="80"')}</div>
  ${fld('ec','d',t('Fecha','Date'),'date','required',new Date().toISOString().slice(0,10))}${fld('ec','pts',t('Puntos','Points'),'number','min="0" max="100000"',String((cat[0]||{}).pts||0))}${fld('ec','xp','XP','number','min="0" max="100000"',String((cat[0]||{}).xp||0))}
  <div class="full err" id="ec-err" hidden></div><div class="full"><button class="btn pri" type="submit">${t('Emitir y avisar al piloto','Issue and notify the pilot')}</button></div></form>`+
  card(t('Certificados emitidos','Issued certificates')+' ('+rows.length+')',`<form data-f="certflt" class="form pad" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${sel('cf','p',t('Filtrar por piloto','Filter by pilot'),[['',t('Todos','All')],...Ps.map(p=>[p.id,p.id+' · '+pn(p.id)])],f)}<button class="btn sm" type="submit">${t('Filtrar','Filter')}</button></form>`+
  tbl([t('Piloto','Pilot'),t('Tipo','Type'),t('Logro','Achievement'),t('Fecha','Date'),t('Origen','Source'),''],L,t('No hay certificados todavía.','No certificates yet.'))+(rows.length>200?`<p class="muted pad">${t('Se muestran los 200 más recientes; filtra por piloto para ver el resto.','Showing the 200 most recent; filter by pilot to see the rest.')}</p>`:''))}
const scertSplit=id=>{const i=(id||'').indexOf('|');return[id.slice(0,i),id.slice(i+1)]};
const scertGet=id=>{const[pid,ref]=scertSplit(id),x=certList(pid).find(r=>r.ref===ref);return x?{pid,ref,x}:null};
Object.assign(STF,{'s-certificados':vSCert});Object.assign(SPERM,{'s-certificados':'revision'});TABL['s-certificados']=['Certificados','Certificates'];sgAdd('s-operaciones','s-certificados');
Object.assign(A,{
 scertview:async id=>{const g=scertGet(id);if(!g)return;modal(certName(g.x)+' · '+g.pid,`<div class="pad stack"><img class="cert-big" id="cert-big" alt="${t('Certificado','Certificate')}" width="877" height="620"><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${btn('PNG ↓','scertpng',id,'pri sm')}${btn('PDF ↓','scertpdf',id,'sm')}</div></div>`);
  const c=await certCanvas(g.pid,g.ref),im=document.getElementById('cert-big');if(c&&im)im.src=c.toDataURL('image/jpeg',.85)},
 scertpng:async id=>{const g=scertGet(id);if(!g)return;const c=await certCanvas(g.pid,g.ref);if(c)c.toBlob(b=>saveBlob(b,certFile(g.pid,g.ref,'png')),'image/png')},
 scertpdf:async id=>{const g=scertGet(id);if(!g)return;const c=await certCanvas(g.pid,g.ref);if(c)saveBlob(pdfFromJpeg(certJpegBytes(c),c.width,c.height),certFile(g.pid,g.ref,'pdf'))},
 scertnote:id=>{const g=scertGet(id);if(!g)return;notify(g.pid,t('Tu certificado «','Your certificate “')+certName(g.x)+t('» está disponible en Descargas → Certificados.','” is available in Downloads → Certificates.'));aud('Reenvió el aviso de un certificado',certName(g.x)+' → '+g.pid);save();toast(t('Aviso enviado al piloto','Notice sent to the pilot'))},
 scertdel:id=>{const g=scertGet(id);if(!g||!certIsMan(g.x))return;modal(t('Revocar certificado','Revoke certificate'),`<form data-f="certdel" class="form pad"><input type="hidden" name="id" value="${esc(id)}"><p class="full">${t('Se retirará «','«')}${esc(certName(g.x))}${t('» a ','» from ')}${esc(g.pid)}${g.x.pts?t(' y se restarán sus ',' and its ')+g.x.pts+t(' puntos.',' points will be removed.'):'.'}</p><div class="full" style="display:flex;gap:8px"><button class="btn bad" type="submit">${t('Revocar','Revoke')}</button>${btn(t('Cancelar','Cancel'),'xm','','')}</div></form>`)}
});
Object.assign(F,{
 certflt:d=>{ui.certF=d.get('p')||'';render()},
 emitcert:d=>{const pid=d.get('pilot'),it=d.get('item'),p=P_(pid),c=certCatalog().find(x=>x.v===it),kind=c?c.k:'otro',n=(c?c.n:(d.get('n')||'').trim()).slice(0,80);if(!p||!n)return err('ec-err',t('Elige un piloto y un certificado (o escribe el nombre del logro).','Choose a pilot and a certificate (or write the achievement name).'));
  const why=CERT_K[kind][0]+': '+n;if(certList(pid).some(x=>certName(x)===n))return err('ec-err',t('Ese piloto ya tiene ese certificado: usa «Avisar» en la lista para volver a notificarle.','That pilot already has that certificate: use “Notify” in the list to notify again.'));
  const ts=Date.parse((d.get('d')||'')+'T12:00:00Z')||Date.now(),pts=Math.max(0,+d.get('pts')||0),xp=Math.max(0,+d.get('xp')||0);
  S.tx.push({id:uid('X'),pilot:pid,ref:'cm:'+kind+':'+uid('C'),ts,pts,xp,why,man:1});
  notify(pid,t('Se te ha emitido un certificado: ','A certificate has been issued to you: ')+n+(pts?' (+'+pts+' '+t('puntos','points')+')':'')+t(' · Disponible en Descargas → Certificados',' · Available in Downloads → Certificates'));
  aud('Emitió un certificado manual',n+' → '+pid);done(t('Certificado emitido y piloto avisado','Certificate issued and pilot notified'))},
 certdel:d=>{const g=scertGet(d.get('id'));if(!g||!certIsMan(g.x))return;S.tx=S.tx.filter(x=>x.id!==g.x.id);aud('Revocó un certificado manual',certName(g.x)+' → '+g.pid);done(t('Certificado revocado','Certificate revoked'))}
});
document.addEventListener('change',e=>{const x=e.target;if(!x||x.id!=='ec-item')return;const c=certCatalog().find(y=>y.v===x.value),cu=document.getElementById('ec-custom'),pt=document.getElementById('ec-pts'),xp=document.getElementById('ec-xp');
  if(cu)cu.hidden=x.value!=='otro';if(c){if(pt)pt.value=c.pts;if(xp)xp.value=c.xp}else{if(pt)pt.value=0;if(xp)xp.value=0}});
