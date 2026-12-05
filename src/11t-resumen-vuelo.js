/* ----- Caso operacional: «Tu vuelo» (mapa de la ruta + resumen) ----- */
function routeMap(r){const A=geo(r.from),B=geo(r.to);if(!A||!B)return'';
  const pts=[];for(let i=0;i<=24;i++){const q=gcF(A,B)(i/24);pts.push(px(q[0],q[1]))}
  if(pts.some((p,i)=>i&&Math.abs(p[0]-pts[i-1][0])>180))return'';   /* cruza el antimeridiano: sin mapa */
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  let w=Math.max((x1-x0)*1.5,36),h=w*9/16;if(h<(y1-y0)*1.6){h=(y1-y0)*1.6;w=h*16/9}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,vx=cx-w/2,vy=cy-h/2,P=a=>px(a[0],a[1]),pa=P(A),pb=P(B),rr=w*.013,fs=w*.036,lab=(p,c,side)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${rr}" class="rap"/><text x="${p[0]+side*rr*2.4}" y="${p[1]+fs*.35}" font-size="${fs}" class="ral" text-anchor="${side<0?'end':'start'}">${esc(c)}</text>`,sd=pb[0]>=pa[0]?1:-1;
  return`<div class="rmap"><svg viewBox="${vx.toFixed(2)} ${vy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(icaoOf(r.from)+' → '+icaoOf(r.to))}">${GEO?`<path d="${GEO.fill}" class="cf"/><path d="${GEO.brd}" class="cb"/><path d="${GEO.coast}" class="cc"/>`:(geoLoad(),wxGeoRedraw(),`<path d="${land()}" class="dots"/>`)}${lmTiles({x:vx,y:vy,w},h,455)}<path d="${arc(A,B,0,1)}" class="rrt"/>${lab(pa,icaoOf(r.from),-sd)}${lab(pb,icaoOf(r.to),sd)}</svg><div class="lm-att">Mapa © Esri, HERE, Garmin, © OpenStreetMap</div></div>`}
function vueloCard(r){const ty=TYPES[r.type],hm=m=>Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min',cs='NXR'+String(r.no).replace(/\D/g,'').slice(0,4),
  row=(a,b)=>`<div><span class="muted">${a}</span><b>${b}</b></div>`,off=r.kind==='official';
  return card(t('Tu vuelo','Your flight'),`<div class="pad stack">${routeMap(r)}<div class="vr">${row(t('Ruta','Route'),esc(apName(r.from))+' → '+esc(apName(r.to)))}${off?row(t('Salida (UTC)','Departure (UTC)'),fdt(r.depTs)):''}${row(t('Distancia','Distance'),nf(r.nm)+' nm')}${row(t('Tiempo estimado','Estimated time'),hm(r.mins))}${off?row(t('Llegada estimada (UTC)','Estimated arrival (UTC)'),fdt(r.depTs+r.mins*60000)):''}${row(t('Aeronave','Aircraft'),ty?esc(ty.mf+' '+ty.n):'—')}${row(t('Indicativo','Callsign'),'<span class="mono">'+esc(cs)+'</span>')}${row(t('Plataforma','Platform'),esc(r.platform||'—'))}</div></div>`)}

let _rgd=0;function wxGeoRedraw(){if(_rgd||typeof GEO_P==='undefined'||!GEO_P)return;_rgd=1;GEO_P.then(()=>{if(GEO&&/p-caso/.test(location.hash))render()})}
