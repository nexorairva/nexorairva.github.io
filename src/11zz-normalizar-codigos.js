/* ===== Códigos de aeropuerto: todo se guarda y se cuenta en ICAO =====
   El catálogo global va por IATA (CPH, ARN) y la red de vuelo usa ICAO (EKCH, ESSA). Lo que se guardaba con clave IATA (etapas de tour,
   reservas, vuelos antiguos) se corrige aquí: el admin ve cuánto hay por cambiar y lo normaliza de una vez. El IATA sigue existiendo solo
   como información y para buscar. */
const ncI=c=>{const s=String(c||'').trim().toUpperCase(),i=icaoOf(s);return i&&i!==s?i:null};
function ncScan(){const o={log:[],res:[],tours:[]};
  (S.log||[]).forEach(e=>{if(ncI(e.from)||ncI(e.to))o.log.push(e)});
  (S.res||[]).forEach(r=>{if(ncI(r.from)||ncI(r.to))o.res.push(r)});
  (S.tours||[]).forEach(tr=>{if((tr.stages||[]).some(s=>s.some(r=>ncI(r[0])||ncI(r[1]))))o.tours.push(tr)});
  return o}
const ncTot=o=>o.log.length+o.res.length+o.tours.length;
const ncTxt=o=>`<b>${nf(o.log.length)}</b> ${t('vuelos del Logbook','Logbook flights')} · <b>${nf(o.res.length)}</b> ${t('reservas','bookings')} · <b>${nf(o.tours.length)}</b> ${t('tours (etapas)','tours (stages)')}`;
function ncCard(){const o=ncScan(),n=ncTot(o);
  return card(t('Códigos de aeropuerto: todo en ICAO','Airport codes: everything in ICAO'),`<div class="pad stack"><p class="muted" style="margin:0">${t('Los vuelos, las reservas y las etapas de los tours deben guardar el código ICAO (EKCH), no el IATA (CPH). Así se reconocen los vuelos de la red y cuentan bien en tours, retos y pasaporte. El IATA solo se muestra como información.','Flights, bookings and tour stages must store the ICAO code (EKCH), not the IATA one (CPH). That way network flights are recognised and count properly in tours, challenges and passport. IATA is only shown as information.')}</p>
    <p style="margin:0">${n?t('Pendiente de normalizar: ','Pending: ')+ncTxt(o):'<b>'+t('Todo está ya en ICAO.','Everything is already in ICAO.')+'</b>'}</p>${n?btn(t('Normalizar a ICAO','Normalize to ICAO'),'ncask','','pri'):''}</div>`)}
A.ncask=()=>{if(!isAdmin(me()))return;const o=ncScan();if(!ncTot(o)){toast(t('Todo está ya en ICAO.','Everything is already in ICAO.'));return}
  modal(t('Normalizar códigos a ICAO','Normalize codes to ICAO'),`<div class="pad stack"><p style="margin:0">${t('Se van a cambiar a ICAO: ','Will be changed to ICAO: ')}${ncTxt(o)}.</p><p class="muted" style="margin:0">${t('Solo cambia el código del aeropuerto (CPH → EKCH); fechas, horas, millas y puntos no se tocan. Quedará anotado en la auditoría.','Only the airport code changes (CPH → EKCH); dates, hours, miles and points are untouched. It will be recorded in the audit log.')}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Sí, normalizar','Yes, normalize'),'ncok','','pri')}<button class="btn" data-a="xm">${t('No, cancelar','No, cancel')}</button></div></div>`)};
A.ncok=()=>{if(!isAdmin(me()))return;const o=ncScan(),n=ncTot(o);
  o.log.forEach(e=>{e.from=ncI(e.from)||e.from;e.to=ncI(e.to)||e.to});
  o.res.forEach(r=>{r.from=ncI(r.from)||r.from;r.to=ncI(r.to)||r.to;r.fromI=icaoOf(r.from);r.toI=icaoOf(r.to)});
  o.tours.forEach(tr=>{tr.stages=tr.stages.map(s=>s.map(r=>[ncI(r[0])||r[0],ncI(r[1])||r[1]]))});
  TOURS=S.tours;aud('Normalizó códigos de aeropuerto a ICAO',o.log.length+' vuelos · '+o.res.length+' reservas · '+o.tours.length+' tours');
  settle();done(t('Códigos normalizados a ICAO ('+n+' elementos).','Codes normalized to ICAO ('+n+' items).'))};
