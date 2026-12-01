/* ----- METAR / TAF en el caso operacional (Aviation Weather Center, NOAA; sin clave) ----- */
const WXC={},WXT={m:10*60000,t:30*60000,err:5*60000};let WXB=0;
function wxIds(r){return[...new Set([r.fromI||icaoOf(r.from),r.toI||icaoOf(r.to)].map(x=>String(x||'').toUpperCase()).filter(x=>/^[A-Z]{4}$/.test(x)))]}
function wxFetch(ids){const need=ids.filter(i=>{const c=WXC[i];return!c||Date.now()-c.ts>(c.err?WXT.err:WXT.m)&&!c.busy});if(!need.length||DEMO&&!window.WXDEMO)return;
  need.forEach(i=>WXC[i]=Object.assign(WXC[i]||{},{busy:1,ts:WXC[i]?WXC[i].ts:0}));
  const base='https://aviationweather.gov/api/data/',q='?ids='+need.join(',')+'&format=json',ld=u=>{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),9000);return fetch(base+u+q,{signal:ac.signal}).then(x=>{clearTimeout(tm);if(!x.ok)throw 0;return x.status===204?[]:x.json()})};
  Promise.all([ld('metar'),ld('taf')]).then(([m,f])=>{need.forEach(i=>{const mm=(Array.isArray(m)?m:[]).find(x=>x.icaoId===i),tf=(Array.isArray(f)?f:[]).find(x=>x.icaoId===i);WXC[i]={ts:Date.now(),m:mm||null,f:tf||null}})}).catch(()=>{need.forEach(i=>WXC[i]={ts:Date.now(),err:1})}).then(()=>{const a=document.activeElement;if(/p-caso/.test(location.hash)&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render()})}
function wxSum(m){const o=[],w=m.wspd;
  if(m.wdir!=null||w!=null)o.push((m.wdir==='VRB'?t('Variable','Variable'):m.wdir!=null?m.wdir+'°':'—')+' '+(w!=null?w+' kt':'')+(m.wgst?' ('+t('ráfagas ','gusts ')+m.wgst+')':''));
  if(m.visib!=null&&m.visib!=='')o.push(t('Vis ','Vis ')+m.visib+' SM');
  const cl=(m.clouds||[]).filter(c=>/BKN|OVC|VV/.test(c.cover)&&c.base!=null).sort((a,b)=>a.base-b.base)[0];o.push(cl?t('Techo ','Ceiling ')+cl.cover+' '+cl.base+' ft':t('Sin techo','No ceiling'));
  if(m.temp!=null)o.push(m.temp+'/'+(m.dewp!=null?m.dewp:'—')+' °C');if(m.altim!=null)o.push('QNH '+Math.round(m.altim));return o}
function wxBlock(i){const c=WXC[i];if(!c||c.err||!c.m&&!c.f)return`<div class="wx-b"><b class="mono">${esc(i)}</b><span class="muted">${c&&!c.busy?t('Sin METAR/TAF disponible.','No METAR/TAF available.'):t('Cargando…','Loading…')}</span></div>`;
  const m=c.m,fc=m&&m.fltCat,kind=fc==='VFR'?'good':fc?'warn':'acc';
  return`<div class="wx-b"><div class="wx-h"><b class="mono">${esc(i)}</b>${fc?pill(esc(fc),kind):''}</div>${m?`<div class="wx-s">${wxSum(m).map(x=>`<span>${esc(x)}</span>`).join('')}</div><code class="mono wx-r">${esc(m.rawOb||m.rawMETAR||'')}</code>`:''}${c.f&&c.f.rawTAF?`<code class="mono wx-r">${esc(c.f.rawTAF)}</code>`:''}</div>`}
function wxCard(r){const ids=wxIds(r);if(!ids.length)return'';wxFetch(ids);if(ids.every(i=>WXC[i]&&WXC[i].err))return'';
  return card(t('Tiempo en ruta','Weather en route'),`<div class="pad stack">${ids.map(wxBlock).join('')}<p class="muted" style="font-size:.78rem">${t('METAR y TAF de salida y llegada. Datos del Aviation Weather Center (NOAA). Solo para simulación.','METAR and TAF for departure and arrival. Data from the Aviation Weather Center (NOAA). For simulation only.')}</p></div>`)}
