/* ===== Pasaporte: mis destinos =====
   Globo (el mismo módulo del mapa en vivo, clave {"pass":"<ID>"}) con los aeropuertos visitados y los tramos volados, más cifras y «sellos» por país.
   Solo usa vuelos completados: sin datos nuevos. */
const ppFlag=c=>/^[A-Za-z]{2}$/.test(c||'')?String.fromCodePoint(...[...c.toUpperCase()].map(x=>127397+x.charCodeAt(0))):'🏳';
function ppData(pid){const L=stats(pid).L,seg=new Map(),aps=new Map();
  L.forEach(e=>{const k=[e.from,e.to].sort().join('-');seg.set(k,(seg.get(k)||0)+1);[e.from,e.to].forEach(c=>aps.set(c,(aps.get(c)||0)+1))});
  const cs=new Map();aps.forEach((n,c)=>{const a=S.ap[c],cc=a&&a[2];if(cc)cs.set(cc,(cs.get(cc)||0)+n)});
  return{L,seg:[...seg.keys()].map(k=>k.split('-')),aps,cs}}
function vapPasaporte(pid){const d=ppData(pid),s=stats(pid);if(!d.L.length)return'';
  const key=JSON.stringify({pass:pid}),top=[...d.cs.entries()].sort((a,b)=>b[1]-a[1]),
    st=top.map(([c,n])=>`<li class="pp-s" title="${esc(c)} · ${n} ${t('escalas','calls')}"><span aria-hidden="true">${ppFlag(c)}</span><b>${esc(c)}</b><small>${n}</small></li>`).join('');
  return `<section class="card pad pp" aria-label="${t('Mi pasaporte','My passport')}"><h2>${t('Mi pasaporte','My passport')}</h2>
    <div class="pp-k"><div><b>${d.aps.size}</b><span>${t('aeropuertos','airports')}</span></div><div><b>${d.cs.size}</b><span>${t('países','countries')}</span></div><div><b>${nf(s.nm)}</b><span>${t('millas náuticas','nautical miles')}</span></div><div><b>${s.fl}</b><span>${t('vuelos','flights')}</span></div></div>
    <div class="pp-g"><canvas class="glc" data-k='${esc(key)}' role="img" aria-label="${t('Globo con mis destinos y rutas volados','Globe with my visited destinations and routes')}"></canvas></div>
    <ul class="pp-l">${st}</ul></section>`}
