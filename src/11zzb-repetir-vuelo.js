/* ===== Repetir un vuelo + tarjeta para compartir =====
   Desde el Logbook: «Repetir» abre una animación del vuelo sobre el mapa (camino real recorrido si el vuelo lo guardó, migración 057;
   si no, la ruta aproximada origen→destino) y permite descargar una tarjeta PNG con la ruta, la distancia y el tiempo para compartir en redes. */
let FP=null;
const fpNum=v=>isFinite(+v)?+v:0;
/* puntos [lat,lon] del vuelo; exact=false cuando solo se conoce origen y destino */
function fpPts(e){const A=geo(e.from),B=geo(e.to);
  if(Array.isArray(e.trk)&&e.trk.length>=2){const P=e.trk.map(z=>[+z[0],+z[1]]).filter(z=>isFinite(z[0])&&isFinite(z[1]));
    if(P.length>=2){if(A&&kmNm(A[0],A[1],P[0][0],P[0][1])<40)P.unshift(A);if(B&&kmNm(B[0],B[1],P[P.length-1][0],P[P.length-1][1])<40)P.push(B);return{P,exact:true,A,B}}}
  if(A&&B){const g=gcF(A,B),P=[];for(let i=0;i<=64;i++)P.push(g(i/64));return{P,exact:false,A,B}}
  return null}
/* proyección sin saltos al cruzar el antimeridiano */
function fpXY(P){const out=[];let off=0,pv=null;P.forEach(z=>{let p=px(z[0],z[1]);if(pv!==null){const d=p[0]+off-pv;if(d>180)off-=360;else if(d<-180)off+=360}p=[p[0]+off,p[1]];pv=p[0];out.push(p)});return out}
const fpBox=xy=>{const xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);return{x0,x1,y0,y1,cx:(x0+x1)/2,cy:(y0+y1)/2,w:Math.max(x1-x0,6),h:Math.max(y1-y0,3.5)}};
function fpOpen(id){const e=S.log.find(x=>x.id===id);if(!e)return;const T=fpPts(e);if(!T)return toast(t('No se puede dibujar este vuelo: faltan los aeropuertos.','This flight cannot be drawn: airports are missing.'));
  const xy=fpXY(T.P),cum=[0];for(let i=1;i<xy.length;i++)cum.push(cum[i-1]+Math.hypot(xy[i][0]-xy[i-1][0],xy[i][1]-xy[i-1][1]));
  const bx=fpBox(xy),r=.56,W=Math.max(bx.w*1.6,bx.h*1.6/r,16),H=W*r;
  FP={e,T,xy,cum,tot:cum[cum.length-1]||1,bx,W,H,prog:lmReducedFp()?1:0,playing:!lmReducedFp(),last:0,dur:Math.max(9000,Math.min(18000,xy.length*120))};
  const gid=GEO?'':'';
  modal(t('Repetir vuelo','Replay flight')+' · '+esc(e.cs||e.no||''),
    '<div class="pad stack"><div class="fpm" id="fpm"></div>'+
    '<div class="fpst" id="fpst"></div>'+
    '<div class="fpct"><button class="btn sm" id="fpbp" data-a="fpplay" type="button">'+(FP.playing?'⏸ ':'▶ ')+(FP.playing?t('Pausa','Pause'):t('Reproducir','Play'))+'</button>'+
    '<input type="range" id="fpsc" min="0" max="1000" value="'+Math.round(FP.prog*1000)+'" aria-label="'+t('Avance del vuelo','Flight progress')+'">'+
    '<button class="btn sm" data-a="fprestart" type="button">↺ '+t('Repetir','Restart')+'</button></div>'+
    '<div class="fpct"><button class="btn pri sm" data-a="fpcard" type="button">⬇ '+t('Descargar tarjeta para compartir (PNG)','Download share card (PNG)')+'</button>'+
    (T.exact?'':'<small class="muted">'+t('Este vuelo no guardó su camino real: se dibuja la ruta aproximada.','This flight did not store its real path: the approximate route is drawn.')+'</small>')+'</div></div>',true);
  fpPaint();if(!GEO){geoLoad();if(GEO_P)GEO_P.then(()=>{if(FP&&FP.e===e)fpPaint()})}
  requestAnimationFrame(fpTick)}
const lmReducedFp=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(x){return false}};
/* dibuja el mapa de la animación (una vez) y fija la posición inicial */
function fpPaint(){if(!FP)return;const host=$('#fpm');if(!host)return;const{xy,bx,W,H}=FP,vx=bx.cx-W/2,vy=bx.cy-H/2,u=W/800,
  d=xy.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(''),A=xy[0],B=xy[xy.length-1],ia=esc(icaoOf(FP.e.from)),ib=esc(icaoOf(FP.e.to)),fs=11*u;
  const geoG=GEO?[-360,0,360].map(o=>'<g transform="translate('+o+' 0)"><path d="'+GEO.fill+'" fill="rgba(126,211,33,.17)" fill-rule="evenodd"/><path d="'+GEO.brd+'" fill="none" stroke="rgba(190,240,140,.22)" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="'+GEO.coast+'" fill="none" stroke="rgba(190,240,140,.55)" stroke-width="1" vector-effect="non-scaling-stroke"/></g>').join(''):'';
  host.innerHTML='<svg id="fpsvg" viewBox="'+vx+' '+vy+' '+W+' '+H+'" preserveAspectRatio="xMidYMid slice" role="img" aria-label="'+t('Repetición del vuelo','Flight replay')+'">'+geoG+
   '<path d="'+d+'" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.4" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/>'+
   '<path id="fpf" d="'+d+'" fill="none" stroke="#9be34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="1000" vector-effect="non-scaling-stroke" style="filter:drop-shadow(0 0 4px rgba(155,227,74,.8))"/>'+
   [[A,ia],[B,ib]].map(z=>'<circle cx="'+z[0][0]+'" cy="'+z[0][1]+'" r="'+4*u+'" fill="#fff"/><circle cx="'+z[0][0]+'" cy="'+z[0][1]+'" r="'+9*u+'" fill="rgba(155,227,74,.25)"/><text x="'+(z[0][0]+12*u)+'" y="'+(z[0][1]+4*u)+'" font-size="'+fs+'" font-weight="600" fill="#fff" stroke="rgba(0,0,0,.6)" stroke-width="'+2.4*u+'" paint-order="stroke" font-family="ui-monospace,Menlo,monospace">'+z[1]+'</text>').join('')+
   '<g id="fpp"><circle r="'+13*u+'" fill="rgba(155,227,74,.28)"/><g id="fpr" transform="scale('+(2.6*u)+')"><path d="'+PLANE_M+'" fill="#fff"/></g></g></svg>';
  fpSet(FP.prog)}
/* posición del avión al avance p (0..1) según la longitud recorrida sobre el camino */
function fpAt(p){const{xy,cum,tot}=FP,L=p*tot;let i=1;while(i<cum.length-1&&cum[i]<L)i++;const a=xy[i-1],b=xy[i],s=cum[i]-cum[i-1],k=s?Math.min(1,Math.max(0,(L-cum[i-1])/s)):0;
  return{x:a[0]+(b[0]-a[0])*k,y:a[1]+(b[1]-a[1])*k,ang:Math.atan2(b[0]-a[0],-(b[1]-a[1]))*180/Math.PI}}
function fpSet(p){if(!FP)return;FP.prog=p;const f=$('#fpf'),pl=$('#fpp'),rr=$('#fpr');if(!f||!pl)return;const q=fpAt(p);f.setAttribute('stroke-dashoffset',String(1000*(1-p)));pl.setAttribute('transform','translate('+q.x+' '+q.y+')');
  const s=FP.W/800*2.6;rr.setAttribute('transform','rotate('+q.ang+') scale('+s+')');
  const e=FP.e,mins=Math.round(fpNum(e.mins)*p),nm=Math.round(fpNum(e.nm)*p),st=$('#fpst');
  if(st)st.innerHTML='<div><small>'+t('Vuelo','Flight')+'</small><b>'+esc(e.cs||e.no||'')+'</b></div><div><small>'+t('Ruta','Route')+'</small><b>'+esc(icaoOf(e.from))+' → '+esc(icaoOf(e.to))+'</b></div><div><small>'+t('Tiempo','Time')+'</small><b>'+fh(mins)+'</b></div><div><small>'+t('Distancia','Distance')+'</small><b>'+nf(nm)+' nm</b></div>';
  const sc=$('#fpsc');if(sc&&document.activeElement!==sc)sc.value=String(Math.round(p*1000))}
function fpTick(now){if(!FP||!$('#fpsvg')){FP=null;return}
  if(FP.playing){if(FP.last)FP.prog=Math.min(1,FP.prog+(now-FP.last)/FP.dur);if(FP.prog>=1){FP.playing=false;fpBtn()}}
  FP.last=now;fpSet(FP.prog);requestAnimationFrame(fpTick)}
function fpBtn(){const b=$('#fpbp');if(b&&FP)b.textContent=(FP.playing?'⏸ ':'▶ ')+(FP.playing?t('Pausa','Pause'):t('Reproducir','Play'))}
Object.assign(A,{
  fpshare:async()=>{if(!FP)return;const e=FP.e;try{const b=await fpCard(e),f=new File([b],'NEXORA-AIR-'+String(e.cs||e.no||'vuelo').replace(/[^\w-]+/g,'')+'.png',{type:'image/png'}),tx=t('Mi vuelo ','My flight ')+(e.cs||e.no||'')+' · '+icaoOf(e.from)+' → '+icaoOf(e.to)+' · NEXORA AIR';
    if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],text:tx,title:'NEXORA AIR'});else await navigator.share({text:tx,url:'https://nexoraair.com'})}catch(x){if(x&&x.name!=='AbortError')toast(t('No se pudo compartir; descarga la tarjeta.','Could not share; download the card instead.'))}},
  fpl:id=>fpOpen(id),
  fpplay:()=>{if(!FP)return;if(FP.prog>=1)FP.prog=0;FP.playing=!FP.playing;FP.last=0;fpBtn()},
  fprestart:()=>{if(!FP)return;FP.prog=0;FP.playing=true;FP.last=0;fpBtn()},
  fpcard:async()=>{if(!FP)return;const e=FP.e;try{const b=await fpCard(e);saveBlob(b,'NEXORA-AIR-'+String(e.cs||e.no||'vuelo').replace(/[^\w-]+/g,'')+'.png');toast(t('Tarjeta descargada','Card downloaded'))}catch(x){toast(t('No se pudo crear la tarjeta.','The card could not be created.'))}}
});
document.addEventListener('input',ev=>{const x=ev.target;if(!x||x.id!=='fpsc'||!FP)return;FP.playing=false;FP.last=0;fpBtn();fpSet(+x.value/1000)});

/* ---------- tarjeta PNG 1080×1350 ---------- */
const fpImg=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src});
async function fpCard(e){const T=fpPts(e);if(!T)throw new Error('pts');
  try{await Promise.all([document.fonts.load('700 80px "Space Grotesk"'),document.fonts.load('500 30px Inter'),document.fonts.load('600 30px "JetBrains Mono"')])}catch(x){}
  if(!GEO&&GEO_P)try{await GEO_P}catch(x){}
  const Wc=1080,Hc=1350,c=document.createElement('canvas');c.width=Wc;c.height=Hc;const X=c.getContext('2d'),HF='"Space Grotesk",Inter,system-ui,sans-serif',BF='Inter,system-ui,sans-serif',MF='"JetBrains Mono",ui-monospace,monospace';
  let g=X.createLinearGradient(0,0,0,Hc);g.addColorStop(0,'#06140d');g.addColorStop(.55,'#0a2418');g.addColorStop(1,'#04100a');X.fillStyle=g;X.fillRect(0,0,Wc,Hc);
  g=X.createRadialGradient(Wc*.75,260,40,Wc*.75,260,700);g.addColorStop(0,'rgba(126,211,33,.20)');g.addColorStop(1,'rgba(126,211,33,0)');X.fillStyle=g;X.fillRect(0,0,Wc,Hc);
  /* cabecera */
  const logo=await fpImg(brandLogo(true));if(logo){const h=64,w=logo.width*h/logo.height;X.drawImage(logo,60,56,Math.min(w,420),h)}else{X.fillStyle='#fff';X.font='700 44px '+HF;X.textBaseline='alphabetic';X.fillText('NEXORA AIR',60,104)}
  X.textAlign='right';X.fillStyle='#9be34a';X.font='600 24px '+MF;X.fillText(t('VUELO COMPLETADO','FLIGHT COMPLETED'),Wc-60,100);X.textAlign='left';
  /* mapa */
  const mx=60,my=180,mw=960,mh=700,xy=fpXY(T.P),bx=fpBox(xy),s=Math.min(mw/(bx.w*1.5),mh/(bx.h*1.5)),Xp=p=>[mx+mw/2+(p[0]-bx.cx)*s,my+mh/2+(p[1]-bx.cy)*s];
  X.save();X.beginPath();X.roundRect?X.roundRect(mx,my,mw,mh,30):X.rect(mx,my,mw,mh);X.clip();X.fillStyle='#071d13';X.fillRect(mx,my,mw,mh);
  if(GEO&&GEO.rings){[-360,0,360].forEach(o=>{X.beginPath();GEO.rings.forEach(r=>{let pv=null;r.forEach((z,i)=>{const p=px(z[1],z[0]),q=Xp([p[0]+o,p[1]]);if(i===0||(pv!==null&&Math.abs(p[0]-pv)>180))X.moveTo(q[0],q[1]);else X.lineTo(q[0],q[1]);pv=p[0]});X.closePath()});X.fillStyle='rgba(43,143,76,.55)';X.fill('evenodd');X.strokeStyle='rgba(155,227,74,.55)';X.lineWidth=1.2;X.stroke()})}
  const pts=xy.map(Xp),line=()=>{X.beginPath();pts.forEach((q,i)=>i?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]))};
  X.lineJoin='round';X.lineCap='round';
  if(!T.exact)X.setLineDash([14,12]);X.shadowColor='#9be34a';X.shadowBlur=26;X.strokeStyle='rgba(155,227,74,.95)';X.lineWidth=8;line();X.stroke();X.shadowBlur=0;X.strokeStyle='#fff';X.lineWidth=3;line();X.stroke();X.setLineDash([]);
  const a=pts[0],b=pts[pts.length-1],pa=pts[Math.max(0,pts.length-2)],ang=Math.atan2(b[0]-pa[0],-(b[1]-pa[1]));
  [a,b].forEach((q,k)=>{X.fillStyle='rgba(155,227,74,.3)';X.beginPath();X.arc(q[0],q[1],20,0,7);X.fill();X.fillStyle='#fff';X.beginPath();X.arc(q[0],q[1],8,0,7);X.fill();
    X.font='600 30px '+MF;X.textAlign=q[0]>mx+mw*.7?'right':'left';X.fillStyle='#fff';X.strokeStyle='rgba(0,0,0,.65)';X.lineWidth=6;const tx=q[0]+(X.textAlign==='right'?-26:26),ty=q[1]+(k?52:10),txt=icaoOf(k?e.to:e.from);X.strokeText(txt,tx,ty);X.fillText(txt,tx,ty)});
  X.textAlign='left';X.save();X.translate(b[0],b[1]);X.rotate(ang);X.scale(5.2,5.2);X.fillStyle='#fff';X.shadowColor='#9be34a';X.shadowBlur=12;X.fill(new Path2D(PLANE_M));X.restore();
  X.restore();
  X.strokeStyle='rgba(155,227,74,.4)';X.lineWidth=2;X.beginPath();X.roundRect?X.roundRect(mx,my,mw,mh,30):X.rect(mx,my,mw,mh);X.stroke();
  /* textos */
  const cs=String(e.cs||e.no||'').toUpperCase();X.fillStyle='#fff';X.font='700 86px '+HF;X.fillText(cs,60,990);
  X.fillStyle='#9be34a';X.font='700 60px '+HF;X.fillText(icaoOf(e.from)+'  →  '+icaoOf(e.to),60,1060);
  X.fillStyle='rgba(231,240,235,.75)';X.font='500 30px '+BF;const cn=String(apName(e.from)).split(/[\/,(-]/)[0].trim()+'  →  '+String(apName(e.to)).split(/[\/,(-]/)[0].trim();X.fillText(cn.length>46?cn.slice(0,45)+'…':cn,60,1106);
  const st=[[t('DISTANCIA','DISTANCE'),nf(fpNum(e.nm))+' nm'],[t('DURACIÓN','DURATION'),fh(fpNum(e.mins))],[t('AERONAVE','AIRCRAFT'),(TYPES[e.type]&&TYPES[e.type].n||e.type||'—').toString().slice(0,16)],[t('RED','NETWORK'),String(e.platform||'—')]],cw=(Wc-120)/4;
  st.forEach((z,i)=>{const x=60+i*cw;X.fillStyle='rgba(155,227,74,.85)';X.font='600 20px '+MF;X.fillText(z[0],x,1168);X.fillStyle='#fff';X.font='700 36px '+HF;X.fillText(z[1],x,1214)});
  X.strokeStyle='rgba(155,227,74,.25)';X.lineWidth=2;X.beginPath();X.moveTo(60,1248);X.lineTo(Wc-60,1248);X.stroke();
  const pl=pilot(e.pilot);X.fillStyle='rgba(231,240,235,.85)';X.font='500 28px '+BF;X.fillText((pl&&pl.name?pl.name+' · ':'')+e.pilot,60,1300);
  X.textAlign='right';X.fillStyle='#9be34a';X.font='600 28px '+MF;X.fillText('nexoraair.com',Wc-60,1300);X.textAlign='left';
  return await new Promise((res,rej)=>c.toBlob(bl=>bl?res(bl):rej(new Error('blob')),'image/png'))}
