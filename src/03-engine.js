
/* ===== engine ===== */
const ACTIVE=['reserved','checkedin','flying','review'];
const myRes=pid=>S.res.filter(r=>r.pilot===pid&&ACTIVE.includes(r.status)).sort((a,b)=>a.depTs-b.depTs);
function accepted(p){return['norm','terms','priv'].every(d=>S.accept.some(a=>a.pid===p.id&&a.doc===d&&a.v===S.docs[d].v))}
function tick(){const now=Date.now();rebuildTypes();
  S.pilots.forEach(p=>{if(p.status==='Suspended'&&p.susp&&!p.susp.ended&&p.susp.until<now)p.susp.ended=true;
    if(p.status==='Active'&&!p.away){const l=S.log.filter(e=>e.pilot===p.id).map(e=>e.depTs);const last=Math.max(p.joined,...l);if(now-last>90*DAY){p.status='Inactive';notify(p.id,t('Tu cuenta está marcada como inactiva. Completa un vuelo para reactivarla.','Your account is marked inactive. Complete a flight to reactivate it.'))}}});
  S.inc.forEach(i=>{if(i.responded||!['Abierta','Reabierta'].includes(i.st))return;const rem=i.deadline-now;
    if(rem<=24*H&&!i.r24){i.r24=1;notify(i.pilot,t('Recordatorio: te quedan menos de 24 h para responder al incidente ','Reminder: under 24 h left to answer incident ')+i.id)}
    if(rem<=0){i.st='Sin respuesta';notify(i.pilot,t('Plazo agotado en el incidente ','Deadline reached on incident ')+i.id)}});
  S.tickets.forEach(k=>{if(k.st!=='Closed'&&now-k.last>7*DAY){k.st='Closed';k.msgs=[]}});
  S.res.forEach(r=>{if(r.status==='reserved'||r.status==='checkedin'){if(r.expires?now>r.expires:now>r.depTs+4*H)r.status='expired'}});
  S.audit=S.audit.filter(a=>a.ts>now-365*DAY);save()}
function whyNot(p,i,ts){if(S.maint)return t('La plataforma está en mantenimiento.','Platform under maintenance.');
  if(p.status!=='Active'&&p.status!=='Inactive')return t('Tu cuenta no puede reservar ahora.','Your account cannot book right now.');
  if(p.away)return t('Estás en modo ausente. Vuelve a estar activo desde tu perfil para reservar.','You are in away mode. Go back to active from your profile to book.');
  if(!accepted(p))return t('Debes aceptar la normativa vigente.','You must accept the current rules.');return null}
function openReserve(id){const p=me();if(!p){go('login');return}const i=instances().find(x=>x.id===id);if(!i||i.free<=0||i.blocked){toast(t('Este vuelo ya no está disponible.','This flight is no longer available.'));render();return}
  const e=whyNot(p);if(e){toast(e);return}if(S.res.some(r=>r.instId===id&&r.pilot===p.id&&r.status!=='cancelled')){toast(t('Ya tienes este vuelo reservado.','You already booked this flight.'));return}
  const imm=i.ts-Date.now()<30*MIN;
  modal(t('Reservar ','Book ')+i.no,`<form data-f="rsv" data-id="${id}" class="form pad"><div class="full">${rt(i.from,i.to)}<p class="muted">${t('Código de vuelo asignado: ','Assigned flight code: ')}<b class="mono">${me().id}</b></p><p class="muted">${fdt(i.ts)} · ${nf(i.nm)} nm · ${fh(i.mins)} · ${TYPES[i.type].mf} ${TYPES[i.type].n}</p></div>
   ${imm?`<label class="full" style="flex-direction:row;align-items:center;gap:8px;color:var(--warn)"><input id="rsv-imm" type="checkbox" name="imm"> ${t('Salida inminente: confirmo que despego en menos de 30 minutos.','Imminent departure: I confirm I depart in under 30 minutes.')}</label>`:''}
   <div class="full"><button class="btn pri" type="submit">${t('Confirmar reserva','Confirm booking')}</button></div></form>`)}
function doReserve(id,plat,imm){const p=me(),i=instances().find(x=>x.id===id);if(!i||i.free<=0)return t('Vuelo no disponible.','Flight unavailable.');
  if(i.ts-Date.now()<30*MIN&&!imm)return t('Confirma la salida inminente.','Confirm the imminent departure.');
  const r={id:uid('R'),pilot:p.id,kind:'official',no:p.id,sched:i.no,instId:id,from:icaoOf(i.from),to:icaoOf(i.to),fromI:icaoOf(i.from),toI:icaoOf(i.to),type:i.type,depTs:i.ts,mins:i.mins,nm:i.nm,platform:plat,status:'reserved',created:Date.now(),simbrief:null,checkin:null,session:'S-'+(hs(id+p.id)%1e6).toString(36).toUpperCase(),log:[{ts:Date.now(),text:t('Reserva creada; caso operacional abierto','Booking created; operational case opened')}]};
  S.res.push(r);ui.case=r.id;save();return r}
function rlog(r,tx){r.log.push({ts:Date.now(),text:tx})}
function validated(r,e,before){const p=pilot(e.pilot);if(r)r.status='closed';rlog&&r&&rlog(r,t('Validado automáticamente','Automatically validated'));
  e.status='Completado';if(r&&r.sched&&!e.sched)e.sched=r.sched;flightTx(e);if(p.away)delete p.away;if(p.status==='Inactive'){p.status='Active';notify(p.id,t('Cuenta reactivada.','Account reactivated.'))}
  settle();const a=rankOf(stats(p.id).h);if(a.i>before)notify(p.id,t('¡Ascenso a ','Promoted to ')+a.n+'!');
  notify(p.id,t('Vuelo ','Flight ')+e.no+' '+icaoOf(e.from)+'-'+icaoOf(e.to)+t(' validado y añadido a tu Logbook.',' validated and added to your Logbook.'))}
function cancelRes(r,why){r.status='cancelled';rlog(r,why||t('Cancelada por el piloto','Cancelled by pilot'))}
function rejectEntry(e){S.log=S.log.filter(x=>x.id!==e.id);S.tx=S.tx.filter(x=>x.ref!=='fl:'+e.id);const r=S.res.find(x=>x.entryId===e.id);if(r){r.status='rejected';r.hidden=1}settle();notify(e.pilot,t('Vuelo ','Flight ')+e.no+t(' rechazado: se han revertido horas, millas y puntos.',' rejected: hours, miles and points were reverted.'))}
function score(i,p){let s=0;const L=lE(p.id),rk=rankOf(stats(p.id).h).i;
  if(p.hub&&icaoOf(i.from)===icaoOf(p.hub))s+=30;if(p.fav.includes(i.no))s+=25;if(p.favT.includes(i.type))s+=12;
  if(TOURS.some(tr=>(S.enroll[p.id]||{})[tr.id]&&tr.stages.some(st=>st.some(r=>sameRt(r,i.from,i.to)))))s+=15;
  if(!L.some(e=>icaoOf(e.to)===icaoOf(i.to)||icaoOf(e.from)===icaoOf(i.to)))s+=10;if(i.nm>2500&&rk<2)s-=20;if(i.nm<500&&rk>=3)s-=8;
  if(i.ts-Date.now()<3*H)s+=20;return s+i.free/i.slots*10}

/* ===== ui helpers ===== */
const ui={fl:{sort:'',from:'',to:'',type:'',hub:'',band:'',dur:'',tour:'',seats:'',state:''},rk:'gen',case:null,edit:false,stp:'',cal:'',ctab:'all',tk:null};
const $=s=>document.querySelector(s);
const pill=(x,c='')=>`<span class="pill ${c}">${esc(x)}</span>`;
/* códigos de aeropuerto: se muestra siempre el ICAO; el IATA solo como información (al pasar el ratón) */
const apI=c=>icaoOf(c);
const apIa=c=>{c=norm(c);return S.ap[c]?S.ap[c][0]:(APX[c]&&c.length===3?c:'')};
const rt=(a,b)=>`<span class="route"><b title="${esc(apIa(a))}">${esc(icaoOf(a))}</b><i>→</i><b title="${esc(apIa(b))}">${esc(icaoOf(b))}</b></span>`;
const btn=(l,a,id='',c='')=>`<button class="btn ${c}" data-a="${a}" data-id="${esc(id)}">${l}</button>`;
const card=(h,b,act='')=>`<section class="card"><header><h2>${h}</h2>${act}</header>${b}</section>`;
const tbl=(hs_,rows,empty)=>{const nm=hs_.map(h=>String(h).startsWith('>'));return`<div class="scroll"><table><thead><tr>${hs_.map((h,i)=>`<th class="${nm[i]?'num':''}">${esc(String(h).replace(/^>/,''))}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr class="${r.cls||''}">${r.map((c,i)=>`<td class="${nm[i]?'num':''}">${typeof c==='string'&&c.startsWith('>')?c.slice(1):c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${hs_.length}" class="empty">${empty||t('Sin datos.','No data.')}</td></tr>`}</tbody></table></div>`};
const fld=(f,n,l,ty='text',at='',v='')=>`<label>${l}<input id="${f}-${n}" name="${n}" type="${ty}" value="${esc(v)}" ${at}></label>`;
const sel=(f,n,l,o,v='',at='')=>`<label>${l}<select id="${f}-${n}" name="${n}" ${at}>${o.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`}).join('')}</select></label>`;
const ta=(f,n,l,v='',at='')=>`<label class="full">${l}<textarea id="${f}-${n}" name="${n}" ${at}>${esc(v)}</textarea></label>`;
const head=(h,p,act='')=>`<div class="head"><div><h1>${h}</h1>${p?`<p>${p}</p>`:''}</div>${act}</div>`;
const stPill=(s,p)=>p&&p.away&&(s==='Active'||s==='Inactive')?pill(t('Ausente','Away'),'warn'):pill({Active:t('Activo','Active'),Inactive:t('Inactivo','Inactive'),Suspended:t('Suspendido','Suspended'),Pending:t('Pendiente','Pending')}[s]||s,{Active:'good',Inactive:'warn',Suspended:'bad',Pending:'warn'}[s]);
let tt;function toast(x){const e=$('#toast');e.textContent=x;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3400)}
function modal(h,b,w){$('#modal').innerHTML=b===undefined?'':`<div class="bg" data-a="xm"><div class="modal${w?' wide':''}" role="dialog" aria-modal="true"><header><h2>${h}</h2><button class="btn sm" data-a="xm" type="button">${t('Cerrar','Close')}</button></header>${b}</div></div>`}
function go(n){if(location.hash.slice(1)===n)render();else location.hash=n}

/* ===== routes (CSV) and airports ===== */
let RT=[],RTOK=false;const CATV='2026-11-29';
const BITS=[['A20N',1],['A21N',2],['B738',4],['B789',8],['E195',16]];
async function loadData(){
  /* versión del catálogo: al cambiarla se descartan las importaciones guardadas en cada navegador */
  try{if(localStorage.getItem('nexora-va-catv')!==CATV){localStorage.removeItem('nexora-va-apx');localStorage.removeItem('nexora-va-rt');localStorage.setItem('nexora-va-catv',CATV)}}catch(e){}
  try{const a=await (await fetch('airports.csv')).text();a.split('\n').forEach(l=>{const c=l.split(',');if(c.length>=5&&!APX[c[0]])APX[c[0]]=[+c[1],+c[2],c[3],c[4],c[5]||'',c[6]||'',(c[7]||'').trim()]})}catch(e){}
  try{const x=JSON.parse(localStorage.getItem('nexora-va-apx')||'null');if(x)Object.assign(APX,x)}catch(e){}
  try{let r=null;try{r=localStorage.getItem('nexora-va-rt')}catch(e){}if(!r)r=await (await fetch('routes.csv')).text();RT=r.split('\n').filter(Boolean).map(l=>{const c=l.split(',');return[norm(c[0]),norm(c[1]),+c[2]]});RTOK=true}catch(e){}
  applyApo();render()}
function importAirports(txt){const o={};let n=0;txt.split(/\r?\n/).forEach(l=>{const m=l.match(/("([^"]*)"|[^,]*)(,|$)/g);if(!m)return;const c=m.map(x=>x.replace(/,$/,'').replace(/^"|"$/g,''));if(c.length<8)return;const iata=c[4];if(/^[A-Z]{3}$/.test(iata)&&!isNaN(+c[6])&&!isNaN(+c[7])){o[iata]=[+c[6],+c[7],c[2],c[3]];n++}});
  Object.assign(APX,o);try{localStorage.setItem('nexora-va-apx',JSON.stringify(o))}catch(e){}return n}
const EQM={};[['320 32N 32S 32A 319 31N 318 31B',1],['321 32B 32Q',2],['738 73H 73W 737 73G 73J 73C 739 73Y 7M8 7M9 733 734 735 736 73F 73R 73M 73X',4],['787 788 789 78X 332 333 330 359 351 358 763 764 767 772 773 77L 77W 777 744 748 388 343 346 345 342 340 310',8],['E90 E95 E70 E75 E7W E170 E190 E195 CR9 CRJ CR7 CR2 CR1 ERJ ER4 ER3 DH4',16]].forEach(([k,b])=>k.split(' ').forEach(x=>EQM[x]=b));
function importRoutes(txt){const L=txt.split(/\r?\n/).filter(Boolean),p=new Map();
  if(/Source Airport/i.test(L[0])){L.slice(1).forEach(l=>{const c=l.split(',');const a=c[2],b=c[4];if(/^[A-Z]{3}$/.test(a)&&/^[A-Z]{3}$/.test(b)&&a!==b){const k=a+','+b;let m=p.get(k)||0;(c[8]||'').split(' ').forEach(e=>m|=EQM[e]||0);p.set(k,m)}})}
  else L.forEach(l=>{const c=l.split(',');if(/^[A-Za-z]{3}$/.test(c[0])&&/^[A-Za-z]{3}$/.test(c[1]))p.set(c[0].toUpperCase()+','+c[1].toUpperCase(),+c[2]||0)});
  if(!p.size)return 0;const out=[...p].map(([k,m])=>k+','+m).join('\n');try{localStorage.setItem('nexora-va-rt',out)}catch(e){return -1}return p.size}
const holds=pid=>S.res.filter(r=>r.pilot===pid&&r.kind==='route'&&['reserved','checkedin','flying'].includes(r.status));
function compat(nm,mask){return Object.keys(TYPES).filter(k=>TYPES[k].r*.9>=nm).sort((a,b)=>((mask&bitOf(b))?1:0)-((mask&bitOf(a))?1:0))}
const bitOf=k=>{const b=BITS.find(x=>x[0]===k);return b?b[1]:0};
function openRoute(a,b,mask,tid){const p=me();if(!p){go('login');return}const e=whyNot(p);if(e){toast(e);return}const nm=dist(a,b);
  const tr=tid?TOURS.find(y=>y.id===tid):null;if(tid&&(!tr||!(S.enroll[p.id]||{})[tid])){toast(t('Ese tour ya no está disponible para ti.','That tour is no longer available to you.'));return}
  if(!nm){toast(t('Faltan las coordenadas de un aeropuerto. Importa airports.dat desde Staff › Aeropuertos.','Airport coordinates are missing. Import airports.dat from Staff › Airports.'));return}
  if(holds(p.id).length>=3){toast(t('Máximo 3 rutas reservadas a la vez.','Maximum 3 held routes at a time.'));return}
  if(holds(p.id).some(r=>sameRt([r.from,r.to],a,b))){toast(t('Ya tienes esta ruta reservada.','You already hold this route.'));return}
  const ty0=compat(nm,mask),ty=tr?ty0.filter(k=>stAcOk(tr,a,b,k)):ty0;if(!ty0.length){toast(t('Ninguna aeronave alcanza esta distancia.','No aircraft can fly this distance.'));return}
  if(!ty.length){toast(t('Ninguna aeronave que cumpla el requisito del tour alcanza esta distancia.','No aircraft meeting the tour requirement can fly this distance.'));return}
  const ac=S.fleet.filter(x=>ty.includes(x.type)).sort((x,y)=>ty.indexOf(x.type)-ty.indexOf(y.type));
  modal(tr?t('Plan de vuelo de la etapa','Leg flight plan'):t('Reservar ruta','Book route'),`<form data-f="${tr?'tsb':'rte'}" data-id="${a}|${b}" data-mask="${mask}"${tr?` data-tour="${esc(tr.id)}"`:''} class="form pad"><div class="full">${rt(a,b)}${tr?`<p class="muted">${t('Etapa del tour ','Tour leg: ')}<b>${esc(tr.n)}</b></p>`:''}<p class="muted">${t('Código de vuelo asignado: ','Assigned flight code: ')}<b class="mono">${me().id}</b></p><p class="muted">${esc(apName(a))} → ${esc(apName(b))} · ${nf(nm)} nm</p><p class="muted">${tr?t('No se crea ninguna reserva: se abre SimBrief con la ruta y el remark del tour (con su LEG) ya puestos. Presenta el plan en IVAO o VATSIM con ese remark y la etapa se marcará sola al terminar el vuelo.','No booking is created: SimBrief opens with the route and the tour remark (with its LEG) already filled in. File the plan on IVAO or VATSIM with that remark and the leg will be marked automatically when the flight ends.'):t('La reserva se mantiene 24 horas. Si no vuelas en ese plazo, caduca.','The booking is held for 24 hours. If you do not fly in that time it expires.')}</p></div>
   ${acSel('rte',ac,ty,nm)}
   <div class="full"><button class="btn pri" type="submit">${tr?t('Abrir SimBrief','Open SimBrief'):t('Reservar 24 horas','Book for 24 hours')}</button></div></form>`)}
/* aeronave de una reserva: de la flota (reg) o propia del piloto («own:TIPO» + matrícula opcional) */
/* dos recuadros independientes: aeronave de la flota (lista) o aeronave propia (se escribe y se autocompleta); solo uno a la vez */
const acSel=(f,ac,ks,nm)=>`<label>${t('Aeronave de la flota','Fleet aircraft')}<select id="${f}-reg" name="reg"><option value="">${t('— Ninguna —','— None —')}</option>${ac.map(x=>`<option value="${esc(x.reg)}">${esc(x.reg+' · '+TYPES[x.type].mf+' '+TYPES[x.type].n+' «'+x.name+'»')}</option>`).join('')}</select></label>
  <label>${t('Aeronave propia','Own aircraft')}<input id="${f}-own" name="own" list="${f}-ownl" autocomplete="off" maxlength="60" placeholder="${t('Escribe el modelo, por ejemplo B789','Type the model, e.g. B789')}"><datalist id="${f}-ownl">${acOwnKeys(nm).map(k=>{const i=acInfo(k);return`<option value="${esc(k+' · '+i.mf+' '+i.n)}"></option>`}).join('')}</datalist></label>${acCodes(nm)}`;
/* ayuda: lista de códigos OACI de las aeronaves, agrupada por fabricante; al pulsar uno se rellena «Aeronave propia» */
function acCodes(nm){const g={};acOwnKeys(nm).forEach(k=>{const i=acInfo(k);(g[i.mf]=g[i.mf]||[]).push(k)});
  return`<details class="full"><summary style="cursor:pointer">${t('¿No sabes el código de tu avión? Ver la lista','Not sure of your aircraft code? See the list')}</summary><div class="stack" style="margin-top:8px"><p class="muted" style="margin:0">${t('El código OACI son 4 caracteres (por ejemplo B738 para el Boeing 737-800) y es el mismo que usa SimBrief al elegir el avión. Pulsa el tuyo para rellenarlo. Si tu modelo no está, pídelo al staff por Ayuda y soporte indicando su código OACI y lo añadimos.','The ICAO code is 4 characters (e.g. B738 for the Boeing 737-800) and is the same one SimBrief uses when you choose the aircraft. Tap yours to fill it in. If your model is not listed, ask the staff through Help and support with its ICAO code and we will add it.')}</p><div style="max-height:240px;overflow:auto;display:grid;gap:8px">${Object.keys(g).sort().map(m=>`<div><b>${esc(m)}</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${g[m].map(k=>{const i=acInfo(k);return`<button type="button" class="btn sm" data-a="acpick" data-id="${esc(k)}" title="${esc(m+' '+i.n)}"><span class="mono">${esc(k)}</span> ${esc(i.n)}</button>`}).join('')}</div></div>`).join('')}</div></div></details>`}
function ownType(v,ks){v=String(v||'').trim();if(!v)return '';const u=v.toUpperCase();let k=ks.find(x=>u===x||u.indexOf(x+' ')===0);if(!k)k=ks.find(x=>{const i=acInfo(x);return i&&[i.n,i.mf+' '+i.n].some(n=>n.toLowerCase()===v.toLowerCase())});return k||null}
/* elige entre flota y propia; devuelve {reg} o {bad:'both'|'none'|'unk'} */
function pickAc(d,ks,nm){const fl=d.get('reg')||'',ow=(d.get('own')||'').trim();if(fl&&ow)return{bad:'both'};if(!fl&&!ow)return{bad:'none'};if(fl)return{reg:fl};const k=ownType(ow,acOwnKeys(nm));if(!k)return{bad:'unk'};ensureType(k);return{reg:'own:'+k}}
/* ventana emergente cuando la elección no vale; en la ruta, «Entendido» reabre la reserva */
function acPopup(bad,back){const T={both:[t('Elige solo una aeronave','Choose only one aircraft'),t('Has indicado a la vez una aeronave de la flota y una aeronave propia, y solo puedes reservar con una de las dos. Si vas a volar con un avión de NEXORA AIR, deja vacío el recuadro «Aeronave propia». Si vas a volar con el tuyo, deja «Ninguna» en «Aeronave de la flota».','You entered a fleet aircraft and your own aircraft at the same time, and you can only book with one of them. If you will fly a NEXORA AIR aircraft, leave the «Own aircraft» box empty. If you will fly your own, leave «None» in «Fleet aircraft».')],
  none:[t('Falta la aeronave','Aircraft missing'),t('Para reservar tienes que indicar con qué avión vas a volar: elige uno en «Aeronave de la flota» o escribe el modelo del tuyo en «Aeronave propia». Solo una de las dos.','To book you must say which aircraft you will fly: pick one in «Fleet aircraft» or type your own model in «Own aircraft». Only one of the two.')],
  unk:[t('No reconocemos esa aeronave','We do not recognise that aircraft'),t('El modelo que has escrito en «Aeronave propia» no está en nuestro catálogo (o no alcanza la distancia). Empieza a escribir el código, por ejemplo B789, y elige una opción de la lista que aparece; o abre «¿No sabes el código de tu avión?» y pulsa el tuyo.','The model you typed in «Own aircraft» is not in our catalogue (or cannot fly that distance). Start typing the code, e.g. B789, and pick an option from the list; or open «Not sure of your aircraft code?» and tap yours.')]}[bad];
  modal(T[0],`<div class="pad stack"><p>${T[1]}</p><div>${back?btn(t('Entendido, volver a la reserva','Got it, back to the booking'),'rte',back,'pri'):`<button class="btn pri" data-a="xm">${t('Entendido','Got it')}</button>`}</div></div>`)}
const regLab=r=>r.reg||(r.own?t('Avión propio','Own aircraft'):'');
function mkRes(p,kind,a,b,reg,plat,hours){const own=String(reg||'').indexOf('own:')===0,ac=own?{type:reg.slice(4)}:S.fleet.find(x=>x.reg===reg),nm=dist(a,b),now=Date.now();
  if(own)reg=''
  const r={id:uid('R'),pilot:p.id,kind,no:p.id,instId:null,from:icaoOf(a),to:icaoOf(b),fromI:icaoOf(a),toI:icaoOf(b),type:ac.type,reg,own:own||undefined,depTs:now,mins:cmins(nm,ac.type),nm,platform:plat,status:'reserved',created:now,expires:hours?now+hours*H:0,simbrief:null,checkin:null,session:'S-'+(hs(a+b+now)%1e6).toString(36).toUpperCase(),log:[{ts:now,text:kind==='route'?t('Ruta reservada durante 24 h; caso operacional abierto','Route held for 24 h; operational case opened'):t('Vuelo charter creado','Charter flight created')}]};
  S.res.push(r);ui.case=r.id;return r}
const CALLSIGN='NEXO';
/* fecha UTC de hoy AAMMDD (campo DOF del plan de vuelo) */
const remDay=()=>{const d=new Date();return String(d.getUTCFullYear()).slice(2)+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0')};
/* resuelve la plantilla del remark: {DOF} con el día de hoy (en el momento de mostrar/copiar); sin matrícula se omite REG/; si el texto no trae DOF/ se añade */
const remD=x=>{if(!x)return x;let o=String(x).replace(/\{DOF\}/g,remDay()),nt=(o.match(/\s*\{NET:(IVAO|VATSIM)\}/)||[])[1];o=o.replace(/\s*\{NET:(IVAO|VATSIM)\}/g,'');if(nt==='IVAO')o=o.replace(/\s*TEAM\/VATSIM-ES/g,'');if(nt==='VATSIM')o=o.replace(/\s*IVAOVA\/NXR/g,'');if(/\{REG\}/.test(o))o=o.replace(/\s*REG\/\{REG\}/g,'').replace(/\{REG\}/g,'');if(!/DOF\//.test(o))o+=' DOF/'+remDay();for(const k of ['IVAOVA/NXR','RADIO/NEXO','TEAM/VATSIM-ES'])if((nt==='IVAO'&&k==='TEAM/VATSIM-ES')||(nt==='VATSIM'&&k==='IVAOVA/NXR'))continue;else if(!new RegExp('(^|[\\s/])'+k+'(?=[\\s/]|$)').test(o)){const i=o.search(/\sRMK\//);o=i<0?o+' '+k:o.slice(0,i)+' '+k+o.slice(i)}return o};
/* evento en el que el piloto está inscrito y cuya ventana incluye la salida de este vuelo */
const evOf=r=>(S.events||[]).find(ev=>ev.part&&ev.part[r.pilot]&&r.depTs>=(ev.rng?ev.s:ev.s-DAY)&&r.depTs<=(ev.rng?ev.e:ev.e+DAY)&&acReqOk(ev.ac,r.type));
const regOf=r=>String((r&&r.reg)||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
/* remark según el tipo de vuelo: charter (libre) > tour > evento > vuelo oficial; devuelve la plantilla con la matrícula ya puesta */
function remOf(r){let x,k;if(r.kind==='free'){x=remTpl('ff');k='CHARTER'}else{const trr=TOURS.find(tr=>(S.enroll[r.pilot]||{})[tr.id]&&tr.stages.some(s=>s.some(q=>sameRt(q,r.from,r.to))));if(trr){x=tourRem(trr);k='TOUR';const g=tourProg(trr,r.pilot);let li=r.leg?r.leg-1:tourLegOf(trr,r.from,r.to,g.done?0:g.st.length);if(li>=0){if(!r.leg&&['reserved','checkedin','flying'].includes(r.status))r.leg=li+1;x=x.replace(/\s*\bLEG\s*\d+\s*$/,'')+' LEG '+(li+1)}}else{const ev=evOf(r);if(ev){x=remFix(ev.remark,'event')+netMark(ev);k='EVENTO'}else{x=remTpl('flight');k='OFICIAL'}}}
  if(!/\sRMK\//.test(x))x+=' RMK/'+k;   /* el remark siempre lleva el tipo de vuelo */
  const g=regOf(r);return g?x.replace(/\{REG\}/g,g):x}
const radioCs=r=>CALLSIGN+String(r.no).replace(/\D/g,'').slice(0,4);
function radioNotice(r){modal(t('Antes de volar: indicativo y remarks','Before you fly: callsign and remarks'),`<div class="pad stack"><p>${t('El indicativo de NEXORA AIR por radio es','NEXORA AIR\'s radio callsign is')} <b class="mono" style="font-size:1.3rem">${CALLSIGN}</b> ${t('(por ejemplo, ','(for example, ')}<span class="mono">${radioCs(r)}</span>${t(').',').')}</p><p>${t('Asegúrate de incluir estos remarks en tu plan de vuelo:','Make sure you include these remarks in your flight plan:')}</p><p class="mono" style="padding:10px;border:1px solid var(--line,#2a3a30);border-radius:8px;word-break:break-word">${esc(remD(remOf(r)))}</p><p class="muted">${t('Al generar el briefing con el botón de SimBrief de tu caso operacional, el indicativo y los remarks ya van rellenos. Antes de enviar el plan a IVAO o VATSIM comprueba el campo 18 (Other Information): si faltan IVAOVA/NXR y RADIO/NEXO, pégalos ahí.','When you generate the briefing with the SimBrief button in your operational case, the callsign and remarks are already filled in.')}</p><div><button class="btn pri" data-a="xm">${t('Entendido','Got it')}</button></div></div>`)}
/* SimBrief: dirección documentada para prerrellenar el despacho (hay que haber iniciado sesión en SimBrief) */
const SB_BASE='https://dispatch.simbrief.com/options/custom';
/* Opciones del briefing elegidas por el piloto (r.sbOpt). Vacío = Auto: no se envía y SimBrief decide */
const sbNum=(v,max)=>{const n=parseInt(String(v==null?'':v).replace(/\D/g,''),10);return isFinite(n)&&n>=0&&n<=max?n:null};
const sbFl=v=>{const d=String(v||'').replace(/\D/g,'');if(!d)return '';const f=d.length<=3?+d:d.length===5?+d/100:NaN;return f>=100&&f<=450?'FL'+f:''};
const sbRoute=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9 \/.\-]/g,'').replace(/\s+/g,' ').trim().slice(0,400);
function sbOptQ(r){const o=r.sbOpt||{},q=['units=KGS'],seats=(TYPES[r.type]||{}).seats||999;
  const pax=sbNum(o.pax,seats);if(pax!==null)q.push('pax='+pax);
  const fl=sbFl(o.fl);if(fl)q.push('fl='+fl);
  const al=String(o.altn||'').toUpperCase().replace(/[^A-Z]/g,'');if(al.length===4)q.push('altn='+al);
  const rt=sbRoute(o.route);if(rt)q.push('route='+encodeURIComponent(rt));
  const ci=String(o.ci||'').toUpperCase().trim();if(ci==='AUTO'||(/^\d{1,3}$/.test(ci)))q.push('civalue='+ci);
  return q.length?'&'+q.join('&'):''}
/* Remark ICAO (campo 18) que SimBrief envía a IVAO/VATSIM: va en acdata.extrarmk. Comprobado con SimBrief real: acepta IVAOVA/NXR y RADIO/NEXO solo si el texto de RMK/ empieza por una palabra
   («RMK/CHARTER IVAOVA/NXR RADIO/NEXO» → SimBrief los coloca como indicadores propios: «… IVAOVA/NXR RADIO/NEXO RMK/CHARTER»); si empieza por la barra («RMK/IVAOVA/NXR RADIO/NEXO CHARTER») descarta todo.
   DOF/, REG/ y OPR/ los genera SimBrief, así que se quitan. Si no hay texto de RMK (vuelos oficiales) se pone NEXORA delante. El texto completo sigue yendo también a «Dispatcher Remarks» (manualrmk) */
const sbRmk=r=>{const x=remD(remOf(r)).replace(/\bDOF\/\S+/g,'').replace(/\bREG\/\S+/g,'').replace(/\bOPR\/NEXORA AIR\b/g,'').replace(/\s+/g,' ').trim(),m=x.match(/\bRMK\/(.*)$/),pre=x.replace(/\bRMK\/.*$/,'').trim();return 'RMK/'+[m&&m[1].trim()||'NEXORA',pre].filter(Boolean).join(' ')};
const sbAcd=r=>'&acdata='+encodeURIComponent(JSON.stringify({extrarmk:sbRmk(r)}));   /* extrarmk: ver sbRmk */
/* perfil de SimBrief de la aeronave (PMDG, Fenix…): si la aeronave lo tiene, SimBrief recibe su ID en lugar del código OACI */
const sbTy=r=>{const a=(S.fleet||[]).find(x=>x.reg===r.reg);return a&&/^\d+_\d+$/.test(a.sbv||'')?a.sbv:r.type};
const sbLink=r=>{const o=r.fromI||icaoOf(r.from),d=r.toI||icaoOf(r.to);return`${SB_BASE}?orig=${o}&dest=${d}&type=${sbTy(r)}&airline=NXR&fltnum=${String(r.no).replace(/\D/g,'').slice(0,4)}${r.reg?'&reg='+r.reg.replace('-',''):''}&callsign=NXR${String(r.no).replace(/\D/g,"").slice(0,4)}&pid=${encodeURIComponent(r.pilot)}&cpt=${encodeURIComponent((((pilot(r.pilot)||{}).name)||'').toUpperCase())}&manualrmk=${encodeURIComponent(remD(remOf(r)))}${sbAcd(r)}${sbOptQ(r)}`};
