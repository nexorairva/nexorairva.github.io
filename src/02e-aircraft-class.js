/* ===== Categorías de aeronave para exigir en tours y eventos =====
   Una exigencia («ac») es un modelo concreto (A20N…) o una categoría («cat:L», «cat:TP»…). Cada modelo pertenece a una o varias categorías:
   peso (ligero L, medio M, heavy H, superheavy J), motor (turbohélice TP, pistón PI) y ultraligero UL. */
const AC_PI=new Set('C172 SR22 SR2T BE58 B58T BE36 B36T BE24 PA24 PA34 PA44 DA40 DA4N DA42 DA62 C182 R182 C414 C310 C337 C404 BE60 B60T BE6G AEST P06T P212 PA31 DC3 DC6 CONS CONI AC11 AC1T DHC2'.split(' '));
const AC_TP=new Set('KODI PC12 C208 TBM8 TBM9 M600 P46T P180 P18E B350 BE20 BE9L AT43 AT45 AT46 AT72 AT73 AT75 AT76 DH8A DH8B DH8C DH8D DHC6 DHC7 SF34 SH33 SH36 JS41 B190 SW4 MU2 F406 F50 C160 C30J PAY3 STAR IL18 YS11'.split(' '));
const AC_LJ=new Set('KODI PC12 C208 TBM8 TBM9 M600 P46T P180 P18E BE20 BE9L B350 DHC6 MU2 F406 PAY3 STAR SF50 HDJT E50P C510 C525 C25A EA50 LJ25'.split(' '));
const AC_HV=new Set('B77W B772 B77L B77F B748 B744 B742 B74F B48F B78X B789 B788 A359 A35K A339 A338 A333 A332 A343 A342 A345 A346 A306 A30B A310 A30F A3ST B762 B763 B764 B76F MD11 MD1F DC10 L101 B703 C17 DC85 DC86'.split(' '));
const AC_SH=new Set(['A388','A225']);
const ACLS=[['UL','Ultraligeros','Ultralight','menos de 2 plazas, vuelo lento','2 seats or fewer, slow'],['L','Ligeros','Light','hasta 7 t','up to 7 t'],['M','Medios','Medium','7 a 136 t','7 to 136 t'],['H','Heavy','Heavy','más de 136 t','over 136 t'],['J','Superheavy','Super heavy','A380 y An-225','A380 and An-225'],['TP','Turbohélice','Turboprop','',''],['PI','Pistón','Piston','','']];
function acTags(k){const T=TYPES[k];if(!T)return[];const tg=[],pi=AC_PI.has(k),tp=AC_TP.has(k),seats=+T.seats||0;
  if(!pi&&!tp&&!AC_LJ.has(k)&&seats>0&&seats<=2&&(+T.v||999)<=120){tg.push('UL');return tg}   /* modelos creados por el staff: 1-2 plazas y crucero bajo */
  if(AC_SH.has(k))tg.push('J');else if(AC_HV.has(k)||(!pi&&!tp&&!AC_LJ.has(k)&&seats>=250))tg.push('H');else if(pi||AC_LJ.has(k)||(seats>0&&seats<=9&&!tp))tg.push('L');else tg.push('M');
  if(pi)tg.push('PI');if(tp)tg.push('TP');return tg}
const acReqOk=(req,k)=>!req||(String(req).indexOf('cat:')===0?acTags(k).indexOf(req.slice(4))>=0:k===req);
const acReqLab=req=>{if(!req)return '';if(String(req).indexOf('cat:')===0){const c=ACLS.find(x=>x[0]===req.slice(4));return c?t(c[1],c[2]):req}const T=TYPES[req];return T?T.mf+' '+T.n:req};
const acReqSel=(f,v)=>`<label>${t('Aeronave obligatoria','Required aircraft')}<select id="${f}-ac" name="ac"><option value="">${t('Ninguna','None')}</option><optgroup label="${t('Por categoría','By category')}">${ACLS.map(c=>`<option value="cat:${c[0]}" ${('cat:'+c[0])===v?'selected':''}>${esc(t(c[1],c[2])+(c[3]?' ('+t(c[3],c[4])+')':''))}</option>`).join('')}</optgroup><optgroup label="${t('Modelo concreto','Specific model')}">${Object.keys(TYPES).map(k=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(TYPES[k].mf+' '+TYPES[k].n)}</option>`).join('')}</optgroup></select></label>`;

/* exigencias por etapa de un tour: tr.sx[j]={ac:'cat:M',fr:'IFR'}. Sin dato en la etapa vale la aeronave del tour y cualquier tipo de plan.
   La aeronave es la del plan de vuelo (puede no ser de la flota); el tipo de plan (IFR/VFR) se compara solo si el vuelo lo trae guardado. */
const stReq=(tr,j)=>(tr.sx&&tr.sx[j]&&tr.sx[j].ac)||tr.ac||'';
const stFr=(tr,j)=>(tr.sx&&tr.sx[j]&&tr.sx[j].fr)||'';
const stAcOk=(tr,a,b,k)=>{const L=tr.stages.map((s,j)=>s.some(r=>sameRt(r,a,b))?j:-1).filter(j=>j>=0);return L.length?L.some(j=>acReqOk(stReq(tr,j),k)):acReqOk(tr.ac,k)};
const stLab=(tr,j)=>[stReq(tr,j)?acReqLab(stReq(tr,j)):'',stFr(tr,j)].filter(Boolean).join(' · ');
const flAc=e=>e.acr&&TYPES[e.acr]?e.acr:e.type;
/* Aeronave realmente volada. Los vuelos que cierra el servidor guardan como type el de la RESERVA enlazada y dejan en acr el del plan de vuelo en la red.
   Al cargar los vuelos (cloudPull) type pasa a ser el real si el catálogo lo conoce (aunque no esté en la flota) y la reserva queda en rsv como referencia.
   Se hace antes de la instantánea de cambios, así que no reescribe nada en la base: puntos, horas, retos, estadísticas y pantallas usan ya el avión que se voló. */
function nxRealAc(){(S.log||[]).forEach(e=>{if(e&&e.src==='net'&&e.acr&&e.acr!==e.type&&acInfo(e.acr)){e.rsv=e.type;e.type=e.acr;ensureType(e.acr)}})}
const flAcN=e=>(TYPES[e.type]&&TYPES[e.type].n)||(acInfo(e.type)&&acInfo(e.type).n)||e.type||'';
const flAcCell=e=>e.rsv&&e.rsv!==e.type?'<span title="'+esc(t('Reserva: ','Booking: ')+((TYPES[e.rsv]||{}).n||e.rsv))+'">'+esc(flAcN(e))+'</span>':esc(flAcN(e));
const flAcRev=(e,ty)=>esc(((ty.mf||'')+' '+(ty.n||flAcN(e))).trim())+(e.rsv&&e.rsv!==e.type?' <span class="muted">· '+esc(t('reserva: ','booking: ')+(((TYPES[e.rsv]||{}).mf||'')+' '+((TYPES[e.rsv]||{}).n||e.rsv)).trim())+'</span>':'');
const stFrOk=(tr,e,j)=>!stFr(tr,j)||!e.fr||e.fr===stFr(tr,j);
