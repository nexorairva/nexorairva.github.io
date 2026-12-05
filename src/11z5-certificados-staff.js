/* ----- Staff · Certificados: emitir a mano, reenviar el aviso, ver/descargar y revocar -----
   Los certificados automáticos salen de settle() (02-data-state.js) cuando el piloto cumple un tour, evento o desafío. Aquí el staff
   puede emitir uno a mano (ref 'cm:<tipo>:<id>', settle() no los toca) o volver a avisar al piloto si algo falló. Escribir en tx
   de otro piloto exige el permiso «revision» (RLS), el mismo que el ajuste manual de puntos. */
const CERT_K={ch:['Desafío','Challenge'],tour:['Tour','Tour'],ev:['Evento','Event'],otro:['Logro','Achievement']};
const certIsMan=x=>/^cm:/.test(x.ref);
function vSCert(){const f=ui.certF||'',Ps=realPilots().filter(p=>p.status!=='Pending'),pn=id=>{const p=P_(id);return p?(p.name||p.id):id},
  names=[...new Set([...(typeof BASE!=='undefined'?BASE:[]),...CHALL,...(typeof TOURS!=='undefined'?TOURS:[]),...S.events].map(x=>x.n).filter(Boolean))].sort(),
  rows=[];Ps.forEach(p=>{if(f&&p.id!==f)return;certList(p.id).forEach(x=>rows.push({p,x}))});rows.sort((a,b)=>b.x.ts-a.x.ts);
  const L=rows.slice(0,200).map(({p,x})=>{const k=certKind(x.ref),id=esc(p.id+'|'+x.ref);
    return[esc(p.id)+' · '+esc(pn(p.id)),t(...k),esc(certName(x)),fd(x.ts),certIsMan(x)?pill(t('Manual','Manual'),'warn'):pill(t('Automático','Automatic'),'ok'),
    `<span class="nw"><button class="btn sm" data-a="scertview" data-id="${id}">${t('Ver','View')}</button> <button class="btn sm" data-a="scertnote" data-id="${id}">${t('Avisar','Notify')}</button>${certIsMan(x)?` <button class="btn sm bad" data-a="scertdel" data-id="${id}" aria-label="${t('Revocar','Revoke')}">🗑</button>`:''}</span>`]});
  return head(t('Certificados','Certificates'),t('Los certificados se generan solos cuando un piloto cumple un tour, evento o desafío. Desde aquí puedes emitir uno a mano, volver a avisar al piloto o revocar los manuales si hubo un error.','Certificates are generated automatically when a pilot completes a tour, event or challenge. From here you can issue one by hand, notify the pilot again or revoke manual ones if something went wrong.'))+
  `<form data-f="emitcert" class="card form pad"><h2 class="full">${t('Emitir certificado','Issue certificate')}</h2>
  ${sel('ec','pilot',t('Piloto','Pilot'),Ps.map(p=>[p.id,p.id+' · '+pn(p.id)]))}${sel('ec','kind',t('Tipo','Type'),Object.keys(CERT_K).map(k=>[k,t(...CERT_K[k])]),'ch')}
  <label class="full">${t('Nombre del desafío, tour o logro','Challenge, tour or achievement name')}<input id="ec-n" name="n" required maxlength="80" list="ec-names" autocomplete="off"></label><datalist id="ec-names">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
  ${fld('ec','d',t('Fecha','Date'),'date','required',new Date().toISOString().slice(0,10))}${fld('ec','pts',t('Puntos (opcional)','Points (optional)'),'number','min="0" max="100000"','0')}${fld('ec','xp','XP ('+t('opcional','optional')+')','number','min="0" max="100000"','0')}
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
 emitcert:d=>{const pid=d.get('pilot'),kind=CERT_K[d.get('kind')]?d.get('kind'):'ch',n=(d.get('n')||'').trim().slice(0,80),p=P_(pid);if(!p||!n)return err('ec-err',t('Elige un piloto y escribe el nombre.','Choose a pilot and write the name.'));
  const why=(CERT_K[kind][0])+': '+n;if(certList(pid).some(x=>x.why===why||certName(x)===n))return err('ec-err',t('Ese piloto ya tiene un certificado con ese nombre: usa «Avisar» en la lista para volver a notificarle.','That pilot already has a certificate with that name: use “Notify” in the list to notify again.'));
  const ts=Date.parse((d.get('d')||'')+'T12:00:00Z')||Date.now();
  S.tx.push({id:uid('X'),pilot:pid,ref:'cm:'+kind+':'+uid('C'),ts,pts:Math.max(0,+d.get('pts')||0),xp:Math.max(0,+d.get('xp')||0),why,man:1});
  notify(pid,t('Se te ha emitido un certificado: ','A certificate has been issued to you: ')+n+t(' · Disponible en Descargas → Certificados',' · Available in Downloads → Certificates'));
  aud('Emitió un certificado manual',n+' → '+pid);done(t('Certificado emitido y piloto avisado','Certificate issued and pilot notified'))},
 certdel:d=>{const g=scertGet(d.get('id'));if(!g||!certIsMan(g.x))return;S.tx=S.tx.filter(x=>x.id!==g.x.id);aud('Revocó un certificado manual',certName(g.x)+' → '+g.pid);done(t('Certificado revocado','Certificate revoked'))}
});
