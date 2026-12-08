/* Vuelos en revisión: al pinchar en el piloto se abre su reporte completo, con aprobar / rechazar dentro */
A.vrep=id=>{const e=S.log.find(x=>x.id===id);if(!e)return;const p=pilot(e.pilot)||{},ty=TYPES[e.type]||{n:e.type,mf:''},res=S.res.find(r=>r.entryId===id||r.id===e.resId),exp=(typeof cmins==='function'&&e.nm)?cmins(e.nm,e.type):null,
  dif=exp?e.mins-exp:null,net=e.platform==='IVAO'?p.ivao:p.vatsim,
  sbL=e.sb==='ok'?t('Coincide con el plan de SimBrief','Matches the SimBrief plan'):e.sb==='discrepancia'?t('Discrepancia con el plan de SimBrief','Discrepancy with the SimBrief plan'):t('Sin comprobar','Not checked'),
  rev=e.status==='En revisión',
  nrm=x=>String(x||'').toUpperCase().split(/\s+/).filter(Boolean),
  rmk=(()=>{try{const src=res||e;let x=remOf(src);const d=new Date(e.depTs||Date.now()),ds=String(d.getUTCFullYear()).slice(2)+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0');x=String(x).replace(/\{DOF\}/g,ds);if(/\{REG\}/.test(x))x=x.replace(/\s*REG\/\{REG\}/g,'').replace(/\{REG\}/g,'');if(!/DOF\//.test(x))x+=' DOF/'+ds;return x}catch(_){return ''}})(),
  real=String(e.rmk||'').trim(),
  miss=real&&rmk?nrm(rmk).filter(w=>!/^OPR\//.test(w)&&w!=='AIR'&&!nrm(real).includes(w)):[],
  miss2=miss.filter(w=>!((e.an||[]).some(a=>/Observaciones del plan de IVAO/.test(a))&&/^(IVAOVA\/NXR|RADIO\/NEXO)$/.test(w))),
  why=(e.an||[]).slice().concat(miss2.length?[t('El remark del plan de vuelo no incluye: '+miss2.join(' '),'The flight-plan remark does not include: '+miss2.join(' '))]:[]),
  trk=(()=>{const iv=e.platform==='IVAO',vt=e.platform==='VATSIM';if(!iv&&!vt)return '';const cid=String(net||'').replace(/[^0-9]/g,'');
    const datos=`${cid?'<b>ID '+esc(cid)+'</b> · ':''}${t('indicativo','callsign')} <b class="mono">${esc(e.cs||e.no)}</b> · ${fd(e.depTs)} · ${fz(e.depTs)} · ${rt(e.from,e.to)}`;
    return iv?`<div><b>${t('Revisar en el tracker de IVAO','Check on the IVAO tracker')}</b><p class="muted" style="margin:4px 0 0;font-size:.85em">${t('El tracker de IVAO exige iniciar sesión con la cuenta del piloto, así que desde aquí no se puede abrir. Usa «Pedir explicación» para que el piloto adjunte una captura de su conexión. Datos del vuelo: ','The IVAO tracker requires signing in with the pilot\'s own account, so it cannot be opened from here. Use “Ask for explanation” so the pilot attaches a screenshot of the connection. Flight data: ')}${datos}</p></div>`
    :`<div><b>${t('Revisar en el tracker','Check on the tracker')}</b><p style="margin:4px 0 8px"><a class="btn sm" href="https://stats.vatsim.net/" target="_blank" rel="noopener noreferrer">VATSIM Stats ↗</a></p><p class="muted" style="margin:0;font-size:.85em">${t('Busca la conexión con: ','Look for the connection with: ')}${datos}</p></div>`})(),
  ctx=(()=>{try{const sm=(a,b)=>String(a||'').toUpperCase()===String(b||'').toUpperCase(),rf=r=>r.fromI||r.from,rtt=r=>r.toI||r.to,L=[],DAY=864e5,
      R=(r)=>`<b class="mono">${esc(rf(r))} → ${esc(rtt(r))}</b>${r.depTs?' · '+fd(r.depTs):''}`,
      mine=S.res.filter(r=>r.pilot===e.pilot&&r.id!==(res&&res.id)&&ACTIVE.includes(r.status)),
      exact=S.res.filter(r=>r.pilot===e.pilot&&r.id!==(res&&res.id)&&sm(rf(r),e.from)&&sm(rtt(r),e.to)&&r.status!=='rejected'&&r.status!=='cancelled'),
      near=S.log.filter(x=>x.pilot===e.pilot&&x.id!==e.id&&Math.abs((x.depTs||0)-(e.depTs||0))<3*DAY).sort((a,b)=>a.depTs-b.depTs);
    if(res){L.push(t('Reserva a la que quedó enlazado: ','Booking it was linked to: ')+R(res));
      if(sm(rtt(res),e.from))L.push(pill(t('Posible tramo encadenado','Possible chained leg'),'warn')+' '+t('El vuelo sale de '+e.from+', donde terminaba esa reserva.','The flight departs from '+e.from+', where that booking ended.'));
      const flown=near.some(x=>sm(x.from,rf(res))&&sm(x.to,rtt(res)));
      L.push(flown?pill(t('El tramo reservado consta volado','The booked leg is on record as flown'),'good'):pill(t('El tramo reservado no consta volado en ±3 días','The booked leg is not on record as flown within ±3 days'),'warn'))}
    else L.push(t('El vuelo no está enlazado con ninguna reserva.','The flight is not linked to any booking.'));
    if(exact.length)L.push(pill(t('Tiene una reserva con la ruta volada','Has a booking for the flown route'),'bad')+' '+exact.map(R).join(' · ')+' — '+t('puede ser la que le correspondía.','it may be the one that applied.'));
    if(mine.length)L.push(t('Otras reservas abiertas: ','Other open bookings: ')+mine.map(R).join(' · '));
    if(near.length)L.push(t('Vuelos suyos en ±3 días: ','Its flights within ±3 days: ')+near.map(x=>`<span class="mono">${esc(x.from)} → ${esc(x.to)}</span> (${esc(x.status)})`).join(' · '));
    return `<div><b>${t('Contexto del piloto','Pilot context')}</b><ul style="margin:4px 0 0">${L.map(x=>'<li>'+x+'</li>').join('')}</ul><p class="muted" style="margin:6px 0 0;font-size:.85em">${t('Es información de apoyo: decide el staff y nada se rechaza solo.','Supporting information only: staff decides and nothing is rejected automatically.')}</p></div>`}catch(_){return ''}})(),
  rmkBlock=real?`<p style="margin:4px 0 0"><code class="mono" style="word-break:break-word">${esc(real)}</code> ${miss.length?pill(t('Faltan: ','Missing: ')+esc(miss.join(' ')),'warn'):pill(t('Correcto','Correct'),'good')}</p><p class="muted" style="margin:4px 0 0;font-size:.85em">${t('Leído del plan de vuelo en ','Read from the flight plan on ')+esc(e.platform||'la red')+'. '+t('Esperado: ','Expected: ')}<span class="mono">${esc(rmk)}</span></p>`:`<p class="muted" style="margin:4px 0 0">${t('No consta el remark real de este vuelo (solo se guarda en vuelos detectados desde la actualización). ','The actual remark of this flight is not available (only saved for flights detected since the update). ')}${rmk?t('Remark que le correspondía: ','Remark that applied: ')+'<code class="mono" style="word-break:break-word">'+esc(rmk)+'</code>':''}</p>`;
  (ui.vwhy=ui.vwhy||{})[id]=why;
  modal(t('Reporte del vuelo ','Flight report ')+esc(e.no),
   `<div class="stack pad">
    <dl class="kv">${kv(t('Piloto','Pilot'),esc(p.name||e.pilot)+' <span class="mono muted">'+esc(e.pilot)+'</span>')}${kv(t('Rango','Rank'),esc(stats(e.pilot).rank.n))}${kv(e.platform+' ID',net?(e.platform==='IVAO'?ivaoLink(net):esc(net)):'')}${kv(t('Estado','Status'),pill(rev?t('En revisión','Under review'):esc(e.status),rev?'warn':'good'))}</dl>
    <dl class="kv psec">${kv(t('Vuelo','Flight'),'<span class="mono">'+esc(e.no)+'</span>'+(e.kind==='official'?'':' · '+esc(e.kind)))}${kv(t('Ruta','Route'),rt(e.from,e.to))}${kv(t('Aeronave','Aircraft'),esc((ty.mf+' '+ty.n).trim())+(res&&regLab(res)?' · <span class="mono">'+esc(regLab(res))+'</span>':''))}${kv(t('Red','Network'),esc(e.platform||''))}</dl>
    <dl class="kv psec">${kv(t('Salida','Departure'),fd(e.depTs)+' · '+fz(e.depTs))}${kv(t('Llegada','Arrival'),fd(e.arrTs)+' · '+fz(e.arrTs))}${kv(t('Duración','Duration'),fh(e.mins)+(exp?' <span class="muted">('+t('esperada ','expected ')+fh(exp)+(dif?', '+(dif>0?'+':'−')+Math.abs(dif)+' min':'')+')</span>':''))}${kv(t('Distancia','Distance'),nf(e.nm)+' nm')}${kv(t('Sesión','Session'),'<span class="mono">'+esc(e.session||'')+'</span>')}${kv('SimBrief',sbL)}</dl>
    <div><b>${t('Remark en su plan de vuelo','Remark in the flight plan')}</b>${rmkBlock}</div>
    ${ctx}
    ${trk}
    <div><b>${t('Anomalías detectadas','Detected anomalies')}</b>${e.an&&e.an.length?'<ul>'+e.an.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>':'<p class="muted" style="margin:4px 0 0">'+t('Ninguna.','None.')+'</p>'}</div>
    <div><b>${t('Justificación del piloto','Pilot explanation')}</b><p style="margin:4px 0 0">${e.just?esc(e.just):'<span class="muted">'+t('El piloto aún no ha enviado justificación.','The pilot has not sent an explanation yet.')+'</span>'}</p></div>
    ${e.pn?`<div><b>${t('Notas del piloto','Pilot notes')}</b><p style="margin:4px 0 0">${esc(e.pn)}</p></div>`:''}
    ${rev?`<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${btn(t('Pedir explicación','Ask for explanation'),'vask',e.id,'')} ${btn(t('Rechazar','Reject'),'vrj',e.id,'bad')} ${btn(t('Aprobar','Approve'),'vap',e.id,'good')}</div>`:''}</div>`,true)};
/* Pedir explicación: abre un mensaje directo al piloto con el reporte citado; el reporte sigue en revisión */
A.vask=id=>{const e=S.log.find(x=>x.id===id);if(!e)return;const p=pilot(e.pilot)||{},why=(ui.vwhy||{})[id]||[],u=mbU(),cs=e.cs||e.no;
  const nm=String(p.name||e.pilot).split(' ')[0],ruta=(e.from||'')+' → '+(e.to||''),lst=why.length?'\n\n'+t('Lo que hemos visto:','What we noticed:')+'\n'+why.map(x=>'- '+x).join('\n'):'';
  u.nw={to:[e.pilot],q:'',subject:t('Aclaración sobre tu vuelo ','About your flight ')+cs,bc:false,scope:'all'};u.sel='';u.tab='in';u.img='';
  u.draft=t('Hola '+nm+':\n\nAl registrar tu vuelo '+cs+' ('+ruta+', '+fd(e.depTs)+') hemos visto algunas diferencias con tu reserva. No es ninguna reclamación: queremos asegurarnos de que queda bien registrado.','Hi '+nm+':\n\nWhen recording your flight '+cs+' ('+ruta+', '+fd(e.depTs)+') we noticed some differences with your booking. This is not a complaint: we just want to make sure it is recorded correctly.')+lst+
   (e.platform==='IVAO'?t('\n\nSi puedes, adjunta una captura de tu conexión en el tracker de IVAO (tracker.ivao.aero) con este vuelo.','\n\nIf you can, attach a screenshot of your connection on the IVAO tracker (tracker.ivao.aero) for this flight.'):'')+
   t('\n\n¿Nos cuentas cómo fue? Por ejemplo, si encadenaste varios tramos o reservaste otro vuelo distinto. Con tu respuesta lo dejamos bien.\n\nGracias,\nEl staff de NEXORA AIR','\n\nCould you tell us how it went? For example, if you chained several legs or booked a different flight. With your answer we will sort it out.\n\nThanks,\nNEXORA AIR staff');
  aud('Pidió explicación de un vuelo en revisión',cs+' '+e.pilot);modal();location.hash='p-mensajes';render()};
Object.assign(F,{vrjc:d=>{const e=S.log.find(x=>x.id===d.get('id'));if(!e)return;aud('Rechazó vuelo en revisión',(e.cs||e.no)+' '+e.pilot);rejectEntry(e);done(t('Vuelo rechazado y efectos revertidos','Flight rejected, effects reverted'))}});
