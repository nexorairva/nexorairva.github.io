/* Vuelos en revisión: al pinchar en el piloto se abre su reporte completo, con aprobar / rechazar dentro */
A.vrep=id=>{const e=S.log.find(x=>x.id===id);if(!e)return;const p=pilot(e.pilot)||{},ty=TYPES[e.type]||{n:e.type,mf:''},res=S.res.find(r=>r.entryId===id||r.id===e.resId),exp=(typeof cmins==='function'&&e.nm)?cmins(e.nm,e.type):null,
  dif=exp?e.mins-exp:null,net=e.platform==='IVAO'?p.ivao:p.vatsim,
  sbL=e.sb==='ok'?t('Coincide con el plan de SimBrief','Matches the SimBrief plan'):e.sb==='discrepancia'?t('Discrepancia con el plan de SimBrief','Discrepancy with the SimBrief plan'):t('Sin comprobar','Not checked'),
  rev=e.status==='En revisión';
  modal(t('Reporte del vuelo ','Flight report ')+esc(e.no),
   `<div class="stack pad">
    <dl class="kv">${kv(t('Piloto','Pilot'),esc(p.name||e.pilot)+' <span class="mono muted">'+esc(e.pilot)+'</span>')}${kv(t('Rango','Rank'),esc(stats(e.pilot).rank.n))}${kv(e.platform+' ID',net?(e.platform==='IVAO'?ivaoLink(net):esc(net)):'')}${kv(t('Estado','Status'),pill(rev?t('En revisión','Under review'):esc(e.status),rev?'warn':'good'))}</dl>
    <dl class="kv psec">${kv(t('Vuelo','Flight'),'<span class="mono">'+esc(e.no)+'</span>'+(e.kind==='official'?'':' · '+esc(e.kind)))}${kv(t('Ruta','Route'),rt(e.from,e.to))}${kv(t('Aeronave','Aircraft'),esc((ty.mf+' '+ty.n).trim())+(res&&regLab(res)?' · <span class="mono">'+esc(regLab(res))+'</span>':''))}${kv(t('Red','Network'),esc(e.platform||''))}</dl>
    <dl class="kv psec">${kv(t('Salida','Departure'),fd(e.depTs)+' · '+fz(e.depTs))}${kv(t('Llegada','Arrival'),fd(e.arrTs)+' · '+fz(e.arrTs))}${kv(t('Duración','Duration'),fh(e.mins)+(exp?' <span class="muted">('+t('esperada ','expected ')+fh(exp)+(dif?', '+(dif>0?'+':'−')+Math.abs(dif)+' min':'')+')</span>':''))}${kv(t('Distancia','Distance'),nf(e.nm)+' nm')}${kv(t('Sesión','Session'),'<span class="mono">'+esc(e.session||'')+'</span>')}${kv('SimBrief',sbL)}</dl>
    <div><b>${t('Anomalías detectadas','Detected anomalies')}</b>${e.an&&e.an.length?'<ul>'+e.an.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>':'<p class="muted" style="margin:4px 0 0">'+t('Ninguna.','None.')+'</p>'}</div>
    <div><b>${t('Justificación del piloto','Pilot explanation')}</b><p style="margin:4px 0 0">${e.just?esc(e.just):'<span class="muted">'+t('El piloto aún no ha enviado justificación.','The pilot has not sent an explanation yet.')+'</span>'}</p></div>
    ${e.pn?`<div><b>${t('Notas del piloto','Pilot notes')}</b><p style="margin:4px 0 0">${esc(e.pn)}</p></div>`:''}
    ${rev?`<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${btn(t('Rechazar','Reject'),'vrj',e.id,'bad')} ${btn(t('Aprobar','Approve'),'vap',e.id,'good')}</div>`:''}</div>`,true)};
