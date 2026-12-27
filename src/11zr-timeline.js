/* ===== Línea de tiempo del piloto =====
   Hitos calculados solo con los vuelos completados (sin datos nuevos): primer vuelo, primera ruta larga (≥3000 NM), cada ascenso de rango
   (fecha del vuelo en que se alcanzan las horas del rango), múltiplos de horas/vuelos/millas y el siguiente rango (bloqueado). */
function tlEvents(pid){const s=stats(pid),L=s.L.slice().sort((a,b)=>a.depTs-b.depTs),ev=[],fm=n=>nd(n),ad=s.ad>0?s.ad:0;let h=ad,nm=0,rk=0,lg=false,ap=new Set(),fN=0;
  const ST=[100,250,500,1000],NM=[10000,50000,100000],FL=[10,50,100,250];const hd=new Set(),nd2=new Set(),fd=new Set();
  L.forEach((e,k)=>{h+=e.mins/60;nm+=e.nm;fN++;const d=e.depTs,r=`${icaoOf(e.from)}→${icaoOf(e.to)}`;
    if(k===0)ev.push({ts:d,ic:'✈',t:t('Primer vuelo','First flight'),d:r+' · '+fm(e.nm)+' NM'});
    if(!lg&&e.nm>=3000){lg=true;ev.push({ts:d,ic:'🌍',t:t('Primera ruta larga','First long-haul route'),d:r+' · '+fm(e.nm)+' NM'})}
    for(let i=rk+1;i<RANKS.length;i++)if(h>=rkMin(i)){rk=i;ev.push({ts:d,ic:'⭐',t:t('Ascenso a ','Promoted to ')+t(RANKS[i][0],RANKS[i][1]),d:fm(rkMin(i))+' h',rk:i})}
    ST.forEach(x=>{if(h>=x&&!hd.has(x)){hd.add(x);ev.push({ts:d,ic:'⏱',t:fm(x)+t(' horas de vuelo',' flight hours'),d:''})}});
    NM.forEach(x=>{if(nm>=x&&!nd2.has(x)){nd2.add(x);ev.push({ts:d,ic:'📏',t:fm(x)+t(' millas náuticas',' nautical miles'),d:''})}});
    FL.forEach(x=>{if(fN>=x&&!fd.has(x)){fd.add(x);ev.push({ts:d,ic:'🛬',t:fm(x)+t(' vuelos completados',' completed flights'),d:''})}})});
  return{ev:ev.sort((a,b)=>a.ts-b.ts),s}}
function vapTimeline(pid){const {ev,s}=tlEvents(pid),nx=s.rank.next;if(!ev.length&&!nx)return'';
  const it=ev.map(e=>`<li class="tl-i${e.rk!=null?' rk':''}"><span class="tl-d" aria-hidden="true">${e.ic}</span><div><b>${esc(e.t)}</b>${e.d?`<small>${esc(e.d)}</small>`:''}<time>${fd(e.ts)}</time></div></li>`).join(''),
    lock=nx?`<li class="tl-i lock"><span class="tl-d" aria-hidden="true">🔒</span><div><b>${t('Siguiente: ','Next: ')+esc(nx.n)}</b><small>${t('Te faltan ','You need ')+nd(Math.max(0,nx.min-s.h))} h</small></div></li>`:'';
  return `<section class="card pad tl" aria-label="${t('Mi trayectoria','My journey')}"><h2>${t('Mi trayectoria','My journey')}</h2><ol class="tl-l">${it}${lock}</ol></section>`}
/* en pantallas estrechas, al pintarse la fila se desplaza hasta el último hito (el candado queda a la vista); en anchas empieza por el primero */
{const _r=render;render=function(){const r=_r.apply(this,arguments);try{document.querySelectorAll('.tl-l').forEach(l=>{if(l.dataset.sc)return;l.dataset.sc=1;if(l.clientWidth<700)l.scrollLeft=l.scrollWidth})}catch(e){}return r}}
