/* ----- Caso operacional: pistas y frecuencias (OurAirports, dominio público; archivo airport-info.json) ----- */
let APINFO=null,APINFO_P=null;
function apInfoLoad(){if(APINFO_P)return;APINFO_P=fetch('airport-info.json').then(x=>x.ok?x.json():{}).catch(()=>({})).then(d=>{APINFO=d;if(/p-caso/.test(location.hash))render()})}
const SURF={ASP:'asfalto',CON:'hormigón',GRS:'hierba',GRVL:'grava',GVL:'grava',DIRT:'tierra',TURF:'césped',WATER:'agua',UNK:'—'};
const SURF_EN={ASP:'asphalt',CON:'concrete',GRS:'grass',GRVL:'gravel',GVL:'gravel',DIRT:'dirt',TURF:'turf',WATER:'water',UNK:'—'};
function apInfoBlock(code){const d=APINFO&&APINFO[code],nm=apName(code);if(!d)return`<div class="wx-b"><b class="mono">${esc(code)}</b><span class="muted">${esc(nm)} · ${t('sin datos de pistas y frecuencias.','no runway or frequency data.')}</span></div>`;
  const sf=s=>{const k=String(s||'UNK').split('-')[0];return(t(SURF[k],SURF_EN[k])||s)};
  return`<div class="wx-b"><div class="wx-h"><b class="mono">${esc(code)}</b><span>${esc(nm)}</span>${d.e!=null?`<span class="muted">${t('Elevación','Elevation')} ${nf(d.e)} ft</span>`:''}</div>
  ${d.r?`<div class="vr">${d.r.map(x=>`<div><span class="mono">${esc(x[0])}</span><b>${nf(Math.round(x[1]*.3048))} m <span class="muted">· ${nf(x[1])} ft${x[2]?' × '+Math.round(x[2]*.3048)+' m':''} · ${esc(sf(x[3]))}${x[4]?' · '+t('iluminada','lit'):''}</span></b></div>`).join('')}</div>`:''}
  ${d.f?`<div class="wx-s">${d.f.map(x=>`<span><b>${esc(x[0])}</b> <span class="mono">${Number(x[1]).toFixed(3)}</span></span>`).join('')}</div>`:''}</div>`}
function apInfoCard(r){const ids=wxIds(r);if(!ids.length)return'';apInfoLoad();if(APINFO&&!ids.some(i=>APINFO[i]))return'';
  return card(t('Pistas y frecuencias','Runways and frequencies'),`<div class="pad stack">${APINFO?ids.map(apInfoBlock).join(''):`<span class="muted">${t('Cargando…','Loading…')}</span>`}<p class="muted" style="font-size:.78rem">${t('Datos de OurAirports (dominio público). Pueden no estar al día: solo para simulación, no válidos para vuelo real.','Data from OurAirports (public domain). May be out of date: simulation only, not valid for real flight.')}</p></div>`)}
