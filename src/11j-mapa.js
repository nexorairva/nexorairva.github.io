/* ----- Mapa de vuelos en directo: zoom, desplazamiento y ficha del avión ----- */
/* Zoom: botones +/−/⌂, rueda del ratón (o pellizco del trackpad), pellizco en pantalla táctil y doble toque/clic. Arrastrar mueve el mapa.
   Tocar un avión abre su ficha; tocar el fondo la cierra. Las filas de la tabla también seleccionan el avión. */
let lmD=null,lmHintT=0;
function lmApply(el){const V=lmv(el.dataset.o),s=el.querySelector('svg');if(!s)return;s.setAttribute('viewBox',V.x+' '+V.y+' '+V.w+' '+lmH(V.w));s.style.setProperty('--k',V.w/360);s.classList.toggle('zm',V.w<359);lmTileSync(s,V)}
function lmZoom(el,f,cx,cy){const V=lmv(el.dataset.o),r=el.getBoundingClientRect(),fx=r.width?(cx-r.left)/r.width:.5,fy=r.height?(cy-r.top)/r.height:.5,u=V.x+fx*V.w,v=V.y+fy*lmH(V.w);V.w=Math.max(22,Math.min(360,V.w*f));V.x=u-fx*V.w;V.y=v-fy*lmH(V.w);lmClamp(V);lmApply(el)}
function lmDraw(el){try{el.innerHTML=mapInner(JSON.parse(el.dataset.o))}catch(e){}}
function lmSelect(el,id,center){const V=lmv(el.dataset.o);V.sel=id||null;if(id&&center&&lmGlobe(el.dataset.o)){const f=liveFlights().find(x=>x.id===id);if(f&&f.pos){const G=V.gl||(V.gl={lon:-20,lat:28,k:1,idle:0});glFit(G,f)}}else if(id){const f=liveFlights().find(x=>x.id===id);if(f)lmFit(V,f)}lmDraw(el)}
/* Encuadra origen, destino y avión del vuelo pulsado (con margen); si cruzan medio mundo, solo centra en el avión */
function lmFit(V,f){const A=geo(f.from),B=geo(f.to),P=[f.pos||(A&&B?gcF(A,B)(f.pr):null)].filter(Boolean);if(!P.length)return;const pts=[px(P[0][0],P[0][1])];if(A)pts.push(px(A[0],A[1]));if(B)pts.push(px(B[0],B[1]));const xs=pts.map(z=>z[0]),ys=pts.map(z=>z[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),r=lmH(1);
  if(x1-x0>200){const p=pts[0];V.w=Math.min(V.w,90);V.x=p[0]-V.w/2;V.y=p[1]-lmH(V.w)/2;lmClamp(V);return}
  V.w=Math.max(30,Math.min(360,Math.max((x1-x0)*1.45,(y1-y0)*1.45/r)));V.x=(x0+x1)/2-V.w/2;V.y=(y0+y1)/2-lmH(V.w)/2;lmClamp(V)}
document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest('.lmap');if(!el||el.classList.contains('lmg')||e.target.closest('.lm-leg,.lm-mode,.lm-ctl,.lm-info,.lm-att'))return;
  if(!lmD||lmD.el!==el)lmD={el,pts:new Map(),moved:false,hit:null,sx:e.clientX,sy:e.clientY};
  if(lmD.pts.size===0){lmD.sx=e.clientX;lmD.sy=e.clientY;lmD.moved=false;const pl=e.target.closest('.pl');lmD.hit=pl?pl.dataset.id:null}else lmD.moved=true;
  lmD.pts.set(e.pointerId,{x:e.clientX,y:e.clientY})});
document.addEventListener('pointermove',e=>{if(!lmD||!lmD.pts.has(e.pointerId))return;const el=lmD.el,p=lmD.pts.get(e.pointerId),V=lmv(el.dataset.o),r=el.getBoundingClientRect();
  if(lmD.pts.size===1){if(!lmD.moved&&Math.hypot(e.clientX-lmD.sx,e.clientY-lmD.sy)<5)return;lmD.moved=true;
    V.x-=(e.clientX-p.x)*V.w/r.width;V.y-=(e.clientY-p.y)*lmH(V.w)/r.height;lmClamp(V);lmApply(el);el.classList.add('drag')}
  else if(lmD.pts.size===2){const o=[...lmD.pts.entries()].find(([k])=>k!==e.pointerId)[1],d0=Math.hypot(p.x-o.x,p.y-o.y),d1=Math.hypot(e.clientX-o.x,e.clientY-o.y);if(d0>0&&d1>0)lmZoom(el,d0/d1,(e.clientX+o.x)/2,(e.clientY+o.y)/2)}
  lmD.pts.set(e.pointerId,{x:e.clientX,y:e.clientY})});
const lmEnd=e=>{if(!lmD||!lmD.pts.has(e.pointerId))return;const el=lmD.el;lmD.pts.delete(e.pointerId);
  if(lmD.pts.size===0){const tap=e.type==='pointerup'&&!lmD.moved,hit=lmD.hit;el.classList.remove('drag');lmD=null;if(tap)lmSelect(el,hit)}};
document.addEventListener('pointerup',lmEnd);document.addEventListener('pointercancel',lmEnd);
document.addEventListener('wheel',e=>{const el=e.target.closest&&e.target.closest('.lmap');if(!el||el.classList.contains('lmg')||e.target.closest('.lm-info'))return;
  /* Rueda sobre el mapa = zoom (como en cualquier mapa). Con el mapa entero a la vista y la rueda hacia abajo no se captura, para poder seguir bajando por la página. */
  const V=lmv(el.dataset.o),dy=e.deltaY*(e.deltaMode===1?16:1);if(!dy||(!e.ctrlKey&&!e.metaKey&&dy>0&&V.w>=359.9))return;
  e.preventDefault();lmZoom(el,Math.exp(dy*(e.ctrlKey?.0025:.0016)),e.clientX,e.clientY)},{passive:false});
/* Arrastrar mueve el mapa (ya funcionaba); se avisa una vez para quien no lo sepa */
document.addEventListener('dblclick',e=>{const el=e.target.closest&&e.target.closest('.lmap');if(!el||el.classList.contains('lmg')||e.target.closest('.lm-leg,.lm-mode,.lm-ctl,.lm-info,.lm-att'))return;lmZoom(el,.5,e.clientX,e.clientY)});
document.addEventListener('keydown',e=>{const pl=e.target.closest&&e.target.closest('.lmap .pl');
  if(pl&&(e.key==='Enter'||e.key===' ')){e.preventDefault();lmSelect(pl.closest('.lmap'),pl.dataset.id,true)}
  else if(e.key==='Escape'){document.querySelectorAll('.lmap').forEach(el=>{if(lmv(el.dataset.o).sel)lmSelect(el,null)})}});
Object.assign(A,{
 lmz:(id,el)=>{const m=el.closest('.lmap');if(!m)return;const V=lmv(m.dataset.o);
   if(lmGlobe(m.dataset.o)){const G=V.gl||(V.gl={lon:-20,lat:28,k:1,idle:0});if(id==='reset'){G.lon=-20;G.lat=28;G.k=1}else G.k=Math.max(.6,Math.min(GL_KMAX,G.k*(id==='in'?1.4:.71)));G.idle=0;return}
   if(id==='reset'){V.x=0;V.y=lmY0(360);V.w=360;lmClamp(V);lmApply(m)}else{const r=m.getBoundingClientRect();lmZoom(m,id==='in'?.5:2,r.left+r.width/2,r.top+r.height/2)}},
 lmmode:(id,el)=>{const m=el.closest('.lmap');if(!m)return;const on=id==='g';lmSetGlobe(m.dataset.o,on);m.classList.toggle('lmg',on);lmDraw(m)},
 lmclose:(id,el)=>{const m=el.closest('.lmap');if(m)lmSelect(m,null)},
 lmsel:(id,el)=>{const m=el.closest('.card')&&el.closest('.card').querySelector('.lmap');if(!m)return;lmSelect(m,id,true);m.scrollIntoView({block:'nearest',behavior:'smooth'})}
});
let lmRz=0;addEventListener('resize',()=>{clearTimeout(lmRz);lmRz=setTimeout(()=>document.querySelectorAll('.lmap').forEach(el=>{lmClamp(lmv(el.dataset.o));lmDraw(el)}),150)});

/* ----- Países: fronteras y costas (Natural Earth 110m, formato TopoJSON de «world-atlas») -----
   El archivo lo copia el despliegue a public/geo/countries-110m.json; si no está, se pide a jsDelivr. Mientras no llega (o si falla)
   el mapa usa los puntos de siempre. */
let GEO=null,GEO_P=null;
function geoBuild(T){
  const tr=T.transform,arcs=T.arcs.map(a=>{let x=0,y=0;return a.map(p=>{if(tr){x+=p[0];y+=p[1];return[x*tr.scale[0]+tr.translate[0],y*tr.scale[1]+tr.translate[1]]}return[p[0],p[1]]})});
  const seg=(i,out)=>{const a=i<0?arcs[~i].slice().reverse():arcs[i];a.forEach((p,k)=>{if(out.length&&!k)return;out.push(p)})};
  const pth=pts=>{let s='',pv=null;pts.forEach(p=>{const q=px(p[1],p[0]);s+=(pv===null||Math.abs(q[0]-pv)>180?'M':'L')+q[0]+' '+q[1];pv=q[0]});return s};
  const G=(T.objects.countries||T.objects[Object.keys(T.objects)[0]]).geometries,cnt=new Array(arcs.length).fill(0),rings=[],bl=[],cl=[];let fill='';
  const polys=g=>g.type==='Polygon'?[g.arcs]:g.type==='MultiPolygon'?g.arcs:[];
  G.forEach(g=>polys(g).forEach(P=>P.forEach(R=>{const pts=[];R.forEach(i=>{cnt[i<0?~i:i]++;seg(i,pts)});if(pts.length>2){fill+=pth(pts)+'Z';rings.push(pts)}})));
  let brd='',coast='';arcs.forEach((a,i)=>{if(a.length<2)return;if(cnt[i]>=2){brd+=pth(a);bl.push(a)}else if(cnt[i]===1){coast+=pth(a);cl.push(a)}});
  if(!fill)throw new Error('geo');return{fill,brd,coast,rings,bl,cl}}
function geoLoad(){if(GEO_P)return;GEO_P=(async()=>{for(const u of ['geo/countries-110m.json','https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json']){
  try{const r=await fetch(u);if(!r.ok)continue;GEO=geoBuild(await r.json());document.querySelectorAll('.lmap').forEach(el=>{if(!lmD)lmDraw(el)});return}catch(e){}}})()}

/* ----- Teselas de fondo (Esri «World Dark Gray Base» (el de la captura: Esri, HERE, Garmin, © OpenStreetMap)) teñidas de verde con CSS (.tl) -----
   Se dibujan como <image> dentro del mismo SVG, con la misma proyección que los vuelos, así que hacen zoom y arrastre con el resto.
   Si no cargan (sin conexión, bloqueo), debajo siguen las fronteras vectoriales de siempre. Para cambiar de proveedor: LM_TILE. */
const LM_ESRI=(z,x,y)=>'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/'+z+'/'+y+'/'+x;   /* Esri: orden z/y/x, sin clave */
/* CARTO «Dark Matter» con nombres de países y ciudades (base gris oscura, se tiñe igual de verde). Su clave NO va en el código: viene de la variable CARTO_KEY del repositorio (config.js, window.NX_CFG.cartoKey). Sin clave, o si una tesela falla, se usa Esri */
const lmKey=()=>{const k=String((window.NX_CFG||{}).cartoKey||'').replace(/\s+/g,'');return /^[A-Za-z0-9_.-]{8,}$/.test(k)?k:''};
const LM_TILE=(z,x,y,r)=>{const k=lmKey();return k?'https://basemaps.cartocdn.com/rastertiles/dark_all/'+z+'/'+x+'/'+y+(r?'@2x':'')+'.png?key='+encodeURIComponent(k):LM_ESRI(z,x,y)};
const lmAtt=()=>(lmKey()?'Mapa © <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>':'Mapa © <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a>, HERE, Garmin, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>')+lmWxAtt();
function lmTiles(V,h,cw0){try{
  const m=document.querySelector('.lmap'),cw=cw0||(m&&m.clientWidth)||Math.min(innerWidth,1200),ideal=Math.log2(cw/V.w*360/256),z=Math.max(1,Math.min(8,Math.round(ideal))),n=1<<z,ts=360/n,r=(window.devicePixelRatio||1)>1.4;
  const x0=Math.max(0,Math.floor(V.x/ts)),x1=Math.min(n-1,Math.floor((V.x+V.w)/ts)),y0=Math.max(0,Math.floor(V.y/ts)),y1=Math.min(n-1,Math.floor((V.y+h)/ts));
  if((x1-x0+1)*(y1-y0+1)>80)return'<g class="tl" data-k="-"></g>';
  let o='';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)o+='<image href="'+LM_TILE(z,x,y,r)+'"'+(lmKey()?' onerror="this.onerror=null;this.setAttribute(\'href\',\''+LM_ESRI(z,x,y)+'\')"':'')+' x="'+(x*ts-.02).toFixed(3)+'" y="'+(y*ts-.02).toFixed(3)+'" width="'+(ts+.04).toFixed(3)+'" height="'+(ts+.04).toFixed(3)+'" preserveAspectRatio="none" draggable="false"/>';
  return'<g class="tl" data-k="'+[z,x0,x1,y0,y1,r?2:1].join('.')+'">'+o+'</g>'}catch(e){return'<g class="tl" data-k="-"></g>'}}
/* Al arrastrar o hacer zoom solo cambia el viewBox; aquí se cargan las teselas nuevas si hace falta */
function lmTileSync(s,V){if(typeof lmWxSync==='function')lmWxSync(s,V);const old=s.querySelector('.tl');if(!old)return;const h=lmH(V.w),tmp=document.createElementNS('http://www.w3.org/2000/svg','svg');tmp.innerHTML=lmTiles(V,h);const nw=tmp.firstChild;if(nw&&nw.getAttribute('data-k')!==old.getAttribute('data-k'))old.replaceWith(nw)}
