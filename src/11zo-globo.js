/* ===== Globo para los mapas en vivo (interruptor Mapa / Globo) =====
   Mismo contenedor .lmap del mapa plano: sale en la portada, el portal del piloto y la web pública. La elección se guarda por mapa en localStorage («nx_lmg»);
   la portada arranca en globo, el resto en mapa plano. Se dibuja en un <canvas> propio (sin librerías) con los países de GEO (geo/countries-110m.json),
   proyección ortográfica, y los vuelos con los colores de cada red: VATSIM #38BDF8 e IVAO #FB7185. Estado de vista en LM[clave].gl = {lon,lat,k,idle}. */
const GLBC={VATSIM:'#38BDF8',IVAO:'#FB7185'};
const lmGP=()=>{try{return JSON.parse(localStorage.getItem('nx_lmg')||'{}')||{}}catch(e){return{}}};
const lmGlobe=key=>{const p=lmGP();return Object.prototype.hasOwnProperty.call(p,key)?!!p[key]:key==='{}'};
const lmSetGlobe=(key,on)=>{const p=lmGP();p[key]=on?1:0;try{localStorage.setItem('nx_lmg',JSON.stringify(p))}catch(e){}};
const lmReduced=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
/* Leyenda + interruptor + botones de zoom (los comparten el mapa plano y el globo) */
function lmChrome(F,G){const v=F.filter(f=>f.pl==='VATSIM').length,i=F.filter(f=>f.pl==='IVAO').length;
  return '<div class="lm-leg"><span><i class="VATSIM"></i>VATSIM '+v+'</span><span><i class="IVAO"></i>IVAO '+i+'</span><b>'+F.length+' '+t('en vuelo','airborne')+'</b></div>'+
    '<div class="lm-mode" role="group" aria-label="'+t('Tipo de mapa','Map type')+'"><button data-a="lmmode" data-id="m" class="'+(G?'':'on')+'" aria-pressed="'+(G?'false':'true')+'">'+t('Mapa','Map')+'</button><button data-a="lmmode" data-id="g" class="'+(G?'on':'')+'" aria-pressed="'+(G?'true':'false')+'">'+t('Globo','Globe')+'</button></div>'+
    '<div class="lm-ctl"><button data-a="lmsat" class="lm-sat'+(lmSatOn()?' on':'')+'" aria-pressed="'+(lmSatOn()?'true':'false')+'" aria-label="'+t('Satélite (NASA, imagen del día)','Satellite (NASA, daily image)')+'" title="'+t('Satélite (NASA, imagen del día)','Satellite (NASA, daily image)')+'">◉</button><button data-a="lmwx" class="lm-wx'+(lmWxOn()?' on':'')+'" aria-pressed="'+(lmWxOn()?'true':'false')+'" aria-label="'+t('Meteo real (radar)','Real weather (radar)')+'" title="'+t('Meteo real (radar)','Real weather (radar)')+'">☁</button><button data-a="lmnight" class="lm-nt'+(lmNightOn()?' on':'')+'" aria-pressed="'+(lmNightOn()?'true':'false')+'" aria-label="'+t('Noche y luces','Night and lights')+'" title="'+t('Noche y luces','Night and lights')+'">☾</button><button data-a="lmz" data-id="in" aria-label="Zoom +" title="Zoom +">+</button><button data-a="lmz" data-id="out" aria-label="Zoom −" title="Zoom −">−</button><button data-a="lmz" data-id="reset" aria-label="'+t('Ver todo el mundo','Whole world')+'" title="'+t('Ver todo el mundo','Whole world')+'">⌂</button></div>'}
/* Ficha del avión seleccionado (la misma en mapa y globo) */
function lmInfo(V,F,o){
  const sf=F.find(f=>f.id===V.sel);let info='';
  if(sf){const B=geo(sf.to),rem=B&&sf.pos?kmNm(sf.pos[0],sf.pos[1],B[0],B[1]):null,eta=rem!=null&&sf.gs>=60?Math.round(rem/sf.gs*60):null,pn=o.names&&pilot(sf.pid)?pilot(sf.pid).name:'',row=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';
    info='<div class="lm-info" role="dialog" aria-label="'+esc(sf.cs)+'"><button class="lm-x" data-a="lmclose" aria-label="'+t('Cerrar','Close')+'">×</button><div class="lm-ih"><b class="mono">'+esc(sf.cs)+'</b> <span class="pill net '+sf.pl+'">'+sf.pl+'</span></div>'+(pn?'<div class="lm-pn">'+esc(pn)+'</div>':'')+
      '<div class="lm-rt">'+esc(icaoOf(sf.from))+' → '+esc(icaoOf(sf.to))+'</div><div class="lm-nm">'+esc(apName(sf.from))+' → '+esc(apName(sf.to))+'</div>'+
      row(t('Aeronave','Aircraft'),TYPES[sf.ty]?esc(TYPES[sf.ty].mf+' '+TYPES[sf.ty].n):'—')+row(t('Altitud','Altitude'),sf.alt!=null?nf(Math.round(sf.alt))+' ft':'—')+row(t('Velocidad','Ground speed'),sf.gs!=null?Math.round(sf.gs)+' kt':'—')+
      row(t('Progreso','Progress'),Math.round(sf.pr*100)+'%')+(sf.plan?row(t('Plan: nivel','Plan: level'),esc(sf.plan.fl||'—'))+row(t('Plan: combustible','Plan: fuel'),sf.plan.fuel?esc(sf.plan.fuel+' '+(sf.plan.units||'')):'—')+row(t('Plan: tiempo','Plan: time'),sf.plan.ete?Math.floor(sf.plan.ete/3600)+' h '+String(Math.round(sf.plan.ete%3600/60)).padStart(2,'0')+' min':'—'):'')+row(t('Distancia restante','Distance left'),rem!=null?nf(Math.round(rem))+' nm':'—')+row(t('Llegada en','Arrives in'),eta!=null?Math.floor(eta/60)+' h '+String(eta%60).padStart(2,'0')+' min':'—')+lmMetar(sf)+'</div>'}
  return info}
function lmGlobeHtml(o,key,V,F){return lmChrome(F,true)+'<canvas class="glc" data-k="'+esc(key)+'" role="img" aria-label="'+t('Globo con los vuelos en curso','Globe with live flights')+'"></canvas><div class="lm-att">'+t('Países: Natural Earth','Countries: Natural Earth')+lmWxAtt()+'</div>'+lmInfo(V,F,o)}
const glAng=(A,B)=>{const r=Math.PI/180,a=A[0]*r,b=B[0]*r;return 2*Math.asin(Math.sqrt(Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin((B[1]-A[1])*r/2)**2))};
/* Cielo del globo: satélites en órbita (pasan por detrás y por delante de la Tierra) y alguna estrella fugaz. Con «reducir animaciones» los satélites quedan quietos y no hay estrellas fugaces. */
const GL_SATS=[{rho:1.30,inc:.95,tilt:.55,sp:.05,ph:0,sz:1.6},{rho:1.52,inc:1.3,tilt:-.8,sp:-.032,ph:2.1,sz:1.1},{rho:1.19,inc:.45,tilt:2.4,sp:.068,ph:4.2,sz:1.1}];
function glSat(s,tm,CX,CY,R,th){const x0=Math.cos(th),y0=Math.sin(th)*Math.cos(s.inc),z=Math.sin(th)*Math.sin(s.inc),c=Math.cos(s.tilt),sn=Math.sin(s.tilt);return[CX+R*s.rho*(x0*c-y0*sn),CY-R*s.rho*(x0*sn+y0*c),z]}
function glSky(X,cv,tm,dt,w,h,CX,CY,R,front){const red=lmReduced();
  GL_SATS.forEach(s=>{const th=s.ph+(red?0:tm*s.sp),P=glSat(s,tm,CX,CY,R,th);if((P[2]>0)!==front)return;
    const Q=glSat(s,tm,CX,CY,R,th+.02*Math.sign(s.sp||1)),ang=Math.atan2(Q[1]-P[1],Q[0]-P[0]),k=s.sz*(.85+.25*Math.max(0,P[2])),blink=red?0:Math.max(0,Math.sin(tm*3+s.ph*5));
    X.save();X.translate(P[0],P[1]);X.rotate(ang);X.scale(k,k);
    const gl=X.createRadialGradient(0,0,0,0,0,9);gl.addColorStop(0,'rgba(210,240,255,.45)');gl.addColorStop(1,'rgba(210,240,255,0)');X.fillStyle=gl;X.beginPath();X.arc(0,0,9,0,7);X.fill();
    X.fillStyle='#e8f1f5';X.fillRect(-2.2,-1.1,4.4,2.2);          /* cuerpo */
    X.fillStyle='#7fc3ff';X.fillRect(-1.6,-7,3.2,4.4);X.fillRect(-1.6,2.6,3.2,4.4);   /* paneles solares */
    X.strokeStyle='rgba(255,255,255,.5)';X.lineWidth=.4;X.beginPath();X.moveTo(0,-7);X.lineTo(0,-2.6);X.moveTo(0,2.6);X.lineTo(0,7);X.stroke();
    if(blink>.6){X.fillStyle='rgba(255,90,90,'+blink+')';X.beginPath();X.arc(2.6,0,.9,0,7);X.fill()}
    X.restore()});
  if(front||red)return;
  /* estrella fugaz: aparece cada 6-14 s en la parte alta del cielo; el globo la tapa si pasa por detrás */
  if(!cv._nx)cv._nx=tm+3+Math.random()*3;
  if(!cv._ss&&tm>cv._nx){const dir=Math.random()<.5?1:-1,sp=420+Math.random()*220,an=(.35+Math.random()*.35);cv._ss={x:w*(.12+Math.random()*.76),y:h*Math.random()*.38,vx:dir*Math.cos(an)*sp,vy:Math.sin(an)*sp,t:0,L:.7+Math.random()*.4};cv._nx=tm+6+Math.random()*8}
  const m=cv._ss;if(m){m.t+=dt;m.x+=m.vx*dt;m.y+=m.vy*dt;const u=m.t/m.L;if(u>=1){cv._ss=null}else{const a=Math.sin(Math.PI*u),len=.16,gr=X.createLinearGradient(m.x-m.vx*len,m.y-m.vy*len,m.x,m.y);gr.addColorStop(0,'rgba(220,255,230,0)');gr.addColorStop(1,'rgba(235,255,240,'+(.9*a)+')');
    X.save();X.strokeStyle=gr;X.lineWidth=1.8;X.lineCap='round';X.beginPath();X.moveTo(m.x-m.vx*len,m.y-m.vy*len);X.lineTo(m.x,m.y);X.stroke();X.fillStyle='rgba(255,255,255,'+a+')';X.beginPath();X.arc(m.x,m.y,1.3,0,7);X.fill();X.restore()}}}
/* Día y noche reales: el Sol está en el punto subsolar de la hora UTC actual; la sombra se calcula por píxel en un lienzo pequeño (con crepúsculo cálido) y las ciudades se iluminan en el lado oscuro. */
const GL_CITIES=[[51.5,-.1,5],[48.9,2.3,5],[40.4,-3.7,4],[41.4,2.2,4],[41.9,12.5,3],[45.5,9.2,3],[52.5,13.4,4],[50.1,8.7,3],[52.4,4.9,3],[50.8,4.4,3],[48.2,16.4,3],[47.4,8.5,2],[38.7,-9.1,3],[53.3,-6.3,2],[59.3,18.1,2],[55.7,12.6,2],[60.2,24.9,2],[59.9,10.7,2],[52.2,21,3],[50.1,14.4,2],[47.5,19.1,2],[44.4,26.1,3],[37.98,23.7,3],[41,28.97,5],[39.9,32.9,3],[38.4,27.1,2],[55.75,37.6,5],[59.9,30.3,3],[50.4,30.5,3],[53.5,-2.2,3],[43.3,5.4,2],[45.76,4.84,2],[39.5,-.4,2],[37.4,-6,2],[41.2,-8.6,2],[45.4,12.3,1],[40.85,14.3,3],[35.7,139.7,6],[34.7,135.5,4],[35.2,129,3],[37.6,127,5],[39.9,116.4,5],[31.2,121.5,6],[23.1,113.3,5],[22.3,114.2,4],[25,121.5,3],[14.6,121,4],[1.35,103.8,4],[13.75,100.5,4],[-6.2,106.8,5],[3.1,101.7,3],[10.8,106.7,4],[21,105.8,3],[28.6,77.2,6],[19.1,72.9,6],[12.97,77.6,4],[13.1,80.3,3],[22.6,88.4,4],[17.4,78.5,3],[24.9,67,4],[31.5,74.3,3],[33.7,73,2],[23.8,90.4,4],[6.9,79.9,2],[35.7,51.4,4],[33.3,44.4,3],[24.7,46.7,3],[25.3,55.3,3],[24.5,54.4,2],[25.3,51.5,2],[31.8,35.2,2],[32.1,34.8,3],[30,31.2,5],[33.9,35.5,2],[36.8,10.2,2],[36.75,3,2],[33.6,-7.6,3],[6.5,3.4,5],[9.1,7.5,2],[5.6,-.2,3],[-1.3,36.8,3],[9,38.7,3],[-4.3,15.3,4],[-26.2,28,4],[-33.9,18.4,3],[-29.9,31,2],[-25.9,32.6,2],[-18.9,47.5,2],[40.7,-74,7],[34,-118.2,6],[41.9,-87.6,5],[29.8,-95.4,4],[33.7,-84.4,4],[25.8,-80.2,4],[38.9,-77,4],[42.4,-71.1,4],[37.8,-122.4,4],[47.6,-122.3,3],[39.7,-105,3],[33.4,-112,3],[32.8,-96.8,4],[44,-79.4,4],[45.5,-73.6,3],[49.3,-123.1,3],[19.4,-99.1,6],[20.7,-103.4,3],[25.7,-100.3,3],[23.1,-82.4,2],[9,-79.5,2],[4.7,-74.1,4],[-12,-77,4],[-33.4,-70.7,4],[-34.6,-58.4,5],[-23.5,-46.6,6],[-22.9,-43.2,5],[-15.8,-47.9,3],[-3.1,-60,2],[10.5,-66.9,3],[-0.2,-78.5,2],[-34.9,-56.2,2],[-33.9,151.2,4],[-37.8,145,3],[-31.95,115.9,2],[-27.5,153,2],[-36.85,174.8,2],[64.1,-21.9,1],[21.3,-157.9,1],[61.2,-149.9,1],[43.2,76.9,2],[41.3,69.3,3],[40.4,49.9,2],[41.7,44.8,2],[56,92.9,1],[55,82.9,2],[56.8,60.6,2],
  /* zonas muy pobladas: más ciudades (India, China, Japón, Java, Nigeria, Nilo, Europa, este de EE. UU., Brasil) */
  [26.8,80.9,4],[26.9,75.8,3],[23,72.6,4],[18.5,73.9,4],[25.6,85.1,3],[21.15,79.1,3],[21.2,72.8,4],[22.7,75.9,3],[9.9,78.1,3],[11,76.96,3],[10,76.3,3],[30.7,76.8,3],[28.4,77.3,4],[30.7,104,5],[29.6,106.5,5],[30.6,114.3,5],[34.3,108.9,4],[30.3,120.2,5],[32,118.8,4],[41.8,123.4,4],[39.1,117.2,5],[34.7,113.6,4],[22.5,114,5],[36.7,117,3],[36.1,120.4,3],[28.2,113,3],[26.1,119.3,3],[38,114.5,3],[31.8,117.3,3],[35.2,136.9,4],[33.6,130.4,3],[43.1,141.3,2],[34.4,132.5,2],[-7.25,112.75,4],[-6.9,107.6,4],[-7.8,110.4,3],[3.6,98.7,3],[-5.1,119.4,2],[12,8.5,4],[7.4,3.9,4],[6.3,5.6,2],[4.8,7,2],[31.2,29.9,3],[30.1,31.3,4],[53.55,10,3],[48.1,11.6,3],[50.9,7,3],[51.9,4.5,3],[52.5,-1.9,3],[50.3,19,3],[45.1,7.7,3],[43.3,-2.9,2],[41.65,-.9,2],[51.5,7.5,3],[51.2,6.8,3],[48.7,9.2,3],[49.4,8.7,2],[53.8,-1.5,2],[55.9,-4.2,2],[50.9,-1.4,2],[51.45,-2.6,2],[44.8,20.5,2],[42.7,23.3,2],[40,-75.2,4],[40.4,-80,2],[42.3,-83,3],[41.5,-81.7,3],[39.3,-76.6,3],[35.2,-80.8,3],[28.5,-81.4,3],[38.6,-90.2,3],[45,-93.3,3],[39.1,-94.6,2],[39.8,-86.2,2],[27.9,-82.5,2],[36.2,-86.8,2],[-19.9,-43.9,4],[-30,-51.2,3],[-13,-38.5,3],[-8,-34.9,3],[-3.7,-38.5,3],[-25.4,-49.3,3],[-16.7,-49.3,2],[-12.97,-38.5,2],[6.2,-75.6,3],[3.4,-76.5,3],[-2.2,-79.9,2],[-16.5,-68.1,2],[14.6,-90.5,2],[19.0,-98.2,3],[24.1,-110.3,1],[14.7,-17.4,2],[15.6,32.5,3],[36.2,43,2],[35,38,2],[33.5,36.3,3],[33,73,2],[24.9,67.1,3],[27.7,85.3,2]];
/* Cada ciudad se rodea de luces más pequeñas (área metropolitana), tantas como su tamaño: así las zonas muy pobladas brillan en mancha y el resto en puntos sueltos. */
let _lights=null,_lightsK='';
function glLights(){const ok=(typeof RT!=='undefined'&&RT&&RT.length)?RT.length+':'+Object.keys(APX).length:'base';if(_lights&&_lightsK===ok)return _lights;let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,L=[];
  const metro=(la,lo,w,m,rad,id)=>{for(let i=0;i<m;i++){const a=rn()*6.283,d=Math.pow(rn(),.7)*rad;L.push([la+Math.sin(a)*d,lo+Math.cos(a)*d/Math.max(.35,Math.cos(la*Math.PI/180)),w*.45,.4+rn()*.35,id*7+i])}};
  GL_CITIES.forEach((c,n)=>{L.push([c[0],c[1],c[2],1,n]);metro(c[0],c[1],c[2],Math.round(c[2]*3),.3+c[2]*.22,n)});
  /* Distribución real de la actividad humana: un punto por cada aeropuerto del catálogo con rutas, tan grande como lo conectado que esté (grado en routes.csv). Cubre todos los países según su actividad y no solo las grandes ciudades. */
  if(ok!=='base'){const dg={};RT.forEach(r=>{dg[r[0]]=(dg[r[0]]||0)+1;dg[r[1]]=(dg[r[1]]||0)+1});
    Object.keys(dg).forEach((k,n)=>{const a=APX[k];if(!a||!isFinite(a[0])||!isFinite(a[1]))return;const w=Math.min(5,.5+Math.log2(1+dg[k])*.42);L.push([a[0],a[1],w,.8,1000+n]);if(w>2.3)metro(a[0],a[1],w,Math.round(w),.25+w*.1,2000+n)})}
  _lightsK=ok;return _lights=L}
let _spr=null;
function glSpr(){if(_spr)return _spr;const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d'),g=x.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,'rgba(255,236,170,1)');g.addColorStop(.18,'rgba(255,205,110,.65)');g.addColorStop(.5,'rgba(255,170,70,.16)');g.addColorStop(1,'rgba(255,170,70,0)');x.fillStyle=g;x.fillRect(0,0,48,48);return _spr=c}
function glNight(X,cv,pr,R,CX,CY,G){
  const d=new Date(),hU=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600,N=Math.floor((d-Date.UTC(d.getUTCFullYear(),0,0))/864e5),Bq=2*Math.PI*(N-81)/365,eot=9.87*Math.sin(2*Bq)-7.53*Math.cos(Bq)-1.5*Math.sin(Bq),
    sLat=23.44*Math.sin(2*Math.PI*(284+N)/365),sLon=-15*(hU-12)-eot/4,S0=pr(sLat,sLon),sx=S0[3],sy=S0[4],sz=S0[2],M=112;
  if(!cv._nc){cv._nc=document.createElement('canvas');cv._nc.width=cv._nc.height=M;cv._ni=cv._nc.getContext('2d').createImageData(M,M)}
  const im=cv._ni,D=im.data;let k=0;
  for(let j=0;j<M;j++){const y=-((j+.5)/M*2-1);for(let i=0;i<M;i++,k+=4){const x=(i+.5)/M*2-1,r2=x*x+y*y;if(r2>1){D[k+3]=0;continue}
    const z=Math.sqrt(1-r2),c=x*sx+y*sy+z*sz;                       /* c>0 día, c<0 noche */
    const t=Math.max(0,Math.min(1,(.12-c)/.3)),an=.74*Math.pow(t,1.15),w=Math.max(0,1-Math.abs(c-.02)/.11)*.2,m=t>0?Math.min(1,t*1.6):0;
    D[k]=Math.round(255*(1-m)+3*m);D[k+1]=Math.round(140*(1-m)+10*m);D[k+2]=Math.round(60*(1-m)+30*m);D[k+3]=Math.round(255*Math.max(an,w))}}
  cv._nc.getContext('2d').putImageData(im,0,0);
  X.save();X.imageSmoothingEnabled=true;X.imageSmoothingQuality='high';X.drawImage(cv._nc,CX-R,CY-R,2*R,2*R);X.restore();
  /* luces de ciudades y áreas metropolitanas */
  const tm=Date.now()/1000,red=lmReduced(),spr=glSpr();
  X.save();X.globalCompositeOperation='lighter';
  glLights().forEach(c=>{const q=pr(c[0],c[1]);if(q[2]<.08)return;const cc=q[3]*sx+q[4]*sy+q[2]*sz,f=Math.max(0,Math.min(1,(-cc-.02)/.2));if(f<=0)return;
    const rr=(.8+c[2]*.4)*Math.min(1.7,Math.max(.6,R/230))*(.9+.1*q[2]),tw=red?1:.86+.14*Math.sin(tm*1.7+c[4]*2.3),a=Math.min(1,f*tw*c[3]*(.27+.04*c[2]))*(G.k>2.5?Math.max(.22,2.5/G.k):1),ds=rr*3.9;X.globalAlpha=a;X.drawImage(spr,q[0]-ds/2,q[1]-ds/2,ds,ds)});
  X.restore()}
/* ----- Zoom del globo (hasta ×16, hacia donde apuntas; costas más detalladas al acercar) ----- */
const GL_KMAX=16;let GEO50=null,GEO50_P=null;
function geo50Load(){if(GEO50_P)return;GEO50_P=(async()=>{for(const u of ['geo/countries-50m.json','https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json']){
  try{const r=await fetch(u);if(!r.ok)continue;GEO50=geoBuild(await r.json());return}catch(e){}}})()}
const glBBM=new WeakMap(),glDist=(la1,lo1,la2,lo2)=>{const r=Math.PI/180,c=Math.sin(la1*r)*Math.sin(la2*r)+Math.cos(la1*r)*Math.cos(la2*r)*Math.cos((lo2-lo1)*r);return Math.acos(Math.max(-1,Math.min(1,c)))/r};
/* centro y radio aproximados (grados) de un anillo/arco [[lon,lat]…]: para no dibujar lo que queda fuera de la vista al acercar */
function glBB(a){let b=glBBM.get(a);if(b)return b;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<a.length;i++){const p=a[i];if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}
  const cl=(y0+y1)/2;b=[cl,(x0+x1)/2,Math.max((y1-y0)/2,(x1-x0)/2*Math.max(.2,Math.cos(cl*Math.PI/180)))*1.15+.3];glBBM.set(a,b);return b}
/* lat/lon bajo un punto de la pantalla (null si cae fuera del globo) */
function glUnproj(cv,G,cx,cy){const r=cv.getBoundingClientRect(),R=cv._R||200,x=(cx-r.left-r.width/2)/R,y=-(cy-r.top-r.height/2)/R,d=x*x+y*y;if(d>=1)return null;const z=Math.sqrt(1-d),rad=Math.PI/180,sp=Math.sin(G.lat*rad),cp=Math.cos(G.lat*rad);
  return[Math.asin(Math.max(-1,Math.min(1,y*cp+z*sp)))/rad,G.lon+Math.atan2(x,z*cp-y*sp)/rad]}
/* cambia el zoom por el factor f; si es acercar, el centro se desplaza hacia el punto señalado (como el zoom del mapa plano) */
function glZoomAt(cv,G,f,cx,cy){const k0=G.k,k1=Math.max(.6,Math.min(GL_KMAX,k0*f));if(k1===k0)return;
  if(f>1&&cx!=null){const P=glUnproj(cv,G,cx,cy);if(P){const t=1-k0/k1;let dl=((P[1]-G.lon+540)%360)-180;G.lon=((G.lon+dl*t+540)%360)-180;G.lat=Math.max(-80,Math.min(80,G.lat+(P[0]-G.lat)*t))}}
  G.k=k1;G.idle=0}
/* encuadre del vuelo pulsado: centro entre origen, destino y avión y zoom para que quepan los tres */
function glFit(G,f){const A=geo(f.from),B=geo(f.to),pts=[f.pos,A,B].filter(Boolean);if(!pts.length)return;const rad=Math.PI/180,v=pts.map(p=>[Math.cos(p[0]*rad)*Math.cos(p[1]*rad),Math.cos(p[0]*rad)*Math.sin(p[1]*rad),Math.sin(p[0]*rad)]);
  let c=[0,0,0];v.forEach(u=>{c[0]+=u[0];c[1]+=u[1];c[2]+=u[2]});const m=Math.hypot(...c);const P=f.pos||pts[0];
  if(m<.2){G.lat=Math.max(-60,Math.min(60,P[0]));G.lon=P[1];G.k=1;G.idle=0;return}   /* se reparten por todo el globo: se centra en el avión */
  c=c.map(x=>x/m);const lat=Math.asin(c[2])/rad,lon=Math.atan2(c[1],c[0])/rad;let th=0;v.forEach(u=>{th=Math.max(th,Math.acos(Math.max(-1,Math.min(1,u[0]*c[0]+u[1]*c[1]+u[2]*c[2]))))});
  G.lat=Math.max(-75,Math.min(75,lat));G.lon=lon;G.k=th>1.2?1:Math.max(1,Math.min(GL_KMAX,.72/Math.max(.05,Math.sin(th))));G.idle=0}
function glDraw(cv,dt){
  const key=cv.dataset.k,V=lmv(key),G=V.gl||(V.gl={lon:-20,lat:28,k:1,idle:99}),o=JSON.parse(key),F=o.pass?[]:liveFlights().filter(f=>!o.only||f.pid===o.only);
  const dpr=Math.min(2,window.devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
  const X=cv.getContext('2d');X.setTransform(dpr,0,0,dpr,0,0);X.clearRect(0,0,w,h);
  G.idle+=dt;if(!V.sel&&!cv._drag&&G.idle>4&&G.k<1.6&&!lmReduced())G.lon=((G.lon+dt*(FX?.8:6)+540)%360)-180;
  const R=Math.min(h*.47,w*.47)*G.k,CX=w/2,CY=h/2,rad=Math.PI/180,sp=Math.sin(G.lat*rad),cp0=Math.cos(G.lat*rad);cv._R=R;
  const pr=(lat,lon,k)=>{k=k||1;const l=(lon-G.lon)*rad,p=lat*rad,cp=Math.cos(p),x=cp*Math.sin(l),y=cp0*Math.sin(p)-sp*cp*Math.cos(l),z=sp*Math.sin(p)+cp0*cp*Math.cos(l);return[CX+R*k*x,CY-R*k*y,z,x,y]};
  const lim=(q)=>{const d=Math.hypot(q[3],q[4])||1;return[CX+R*q[3]/d,CY-R*q[4]/d]};
  /* estrellas fijas (solo si el lienzo es ancho) */
  if(!cv._st||cv._st.w!==w){let s=11;const rn=()=>(s=(s*16807)%2147483647)/2147483647,a=[];for(let i=0;i<Math.round(w*h/5200);i++)a.push([rn()*w,rn()*h,.15+rn()*.5,rn()<.12?2:1]);cv._st={w,a}}
  cv._st.a.forEach(q=>{if(Math.hypot(q[0]-CX,q[1]-CY)<R*1.04)return;X.fillStyle='rgba(200,255,220,'+q[2]+')';X.fillRect(q[0],q[1],q[3],q[3])});
  const tmS=Date.now()/1000;glSky(X,cv,tmS,dt,w,h,CX,CY,R,false);   /* satélites por detrás de la Tierra y estrella fugaz */
  /* atmósfera y océano */
  let g=X.createRadialGradient(CX,CY,R*.96,CX,CY,R*1.2);g.addColorStop(0,'rgba(126,211,33,.34)');g.addColorStop(.4,'rgba(60,170,90,.13)');g.addColorStop(1,'rgba(0,0,0,0)');X.fillStyle=g;X.beginPath();X.arc(CX,CY,R*1.2,0,7);X.fill();
  g=X.createRadialGradient(CX-R*.35,CY-R*.35,R*.1,CX,CY,R);g.addColorStop(0,'#13744a');g.addColorStop(.55,'#0a4a30');g.addColorStop(1,'#04170f');X.fillStyle=g;X.beginPath();X.arc(CX,CY,R,0,7);X.fill();
  X.save();X.beginPath();X.arc(CX,CY,R,0,7);X.clip();
  /* retícula */
  X.strokeStyle='rgba(126,211,33,.12)';X.lineWidth=1;
  for(let lo=-180;lo<180;lo+=30){X.beginPath();let on=false;for(let la=-90;la<=90;la+=4){const q=pr(la,lo);if(q[2]<0){on=false;continue}on?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]);on=true}X.stroke()}
  for(let la=-60;la<=60;la+=30){X.beginPath();let on=false;for(let lo=-180;lo<=180;lo+=4){const q=pr(la,lo);if(q[2]<0){on=false;continue}on?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]);on=true}X.stroke()}
  /* países */
  if(G.k>2.4&&!GEO50_P)geo50Load();
  const GE=(G.k>2.4&&GEO50)||GEO,alp=Math.asin(Math.min(1,Math.hypot(w,h)/2/R))/rad*1.05+3,far=r=>{if(alp>=90)return false;const b=glBB(r);return glDist(G.lat,G.lon,b[0],b[1])-b[2]>alp};
  if(GE&&GE.rings){X.fillStyle='#2b8f4c';X.strokeStyle='#9be34a';X.lineWidth=1;
    GE.rings.forEach(r=>{if(far(r))return;X.beginPath();let any=false;for(let i=0;i<r.length;i++){const q=pr(r[i][1],r[i][0]);let x=q[0],y=q[1];if(q[2]<0){const l=lim(q);x=l[0];y=l[1]}else any=true;i?X.lineTo(x,y):X.moveTo(x,y)}if(!any)return;X.closePath();X.fill();X.stroke()});
    if(R>140){X.strokeStyle='rgba(215,255,170,.28)';X.lineWidth=.6;GE.bl.forEach(a=>{if(far(a))return;X.beginPath();let on=false;for(let i=0;i<a.length;i+=1){const q=pr(a[i][1],a[i][0]);if(q[2]<0){on=false;continue}on?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]);on=true}X.stroke()})}}
  else if(typeof geoLoad==='function')geoLoad();
  /* luz y sombra */
  g=X.createRadialGradient(CX-R*.4,CY-R*.45,R*.05,CX,CY,R*1.05);g.addColorStop(0,'rgba(255,255,230,.28)');g.addColorStop(.35,'rgba(255,255,255,0)');g.addColorStop(.7,'rgba(0,10,5,.22)');g.addColorStop(1,'rgba(0,8,4,.72)');X.fillStyle=g;X.fillRect(CX-R,CY-R,2*R,2*R);
  if(lmSatOn())glSatImg(X,cv,pr,R,CX,CY,G,w,h);   /* satélite NASA (imagen del día) */
  if(lmNightOn())glNight(X,cv,pr,R,CX,CY,G);   /* día y noche reales + luces de ciudades */
  if(lmWxOn())glWx(X,cv,pr,R,CX,CY,G,w,h);   /* radar de lluvia (RainViewer) */
  const trace=pts=>{X.beginPath();let on=false;pts.forEach(q=>{if(q[2]<.02){on=false;return}on?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]);on=true});X.stroke()};
  const arc3=(A,B,f0,f1,n)=>{const gg=gcF(A,B),hh=.03+.11*glAng(A,B)/Math.PI,pts=[];for(let i=0;i<=n;i++){const u=f0+(f1-f0)*i/n,q=gg(u);pts.push(pr(q[0],q[1],1+hh*Math.sin(Math.PI*u)))}return pts};
  X.lineCap='round';
  /* reservas del piloto (mapa del portal) */
  const ap={};
  if(o.trail)S.res.filter(r=>r.pilot===o.trail&&['reserved','checkedin','flying'].includes(r.status)).forEach(r=>{const A=geo(r.from),B=geo(r.to);if(A&&B){X.strokeStyle='rgba(190,240,120,.5)';X.lineWidth=1.4;X.setLineDash([4,5]);trace(arc3(A,B,0,1,48));X.setLineDash([]);ap[r.from]=A;ap[r.to]=B}});
  /* pasaporte: tramos volados por el piloto y aeropuertos visitados */
  if(o.pass&&typeof ppData==='function'){const D=ppData(o.pass);X.strokeStyle='rgba(255,210,63,.75)';X.lineWidth=1.6;X.shadowColor='rgba(255,210,63,.6)';X.shadowBlur=6;
    D.seg.forEach(r=>{const A=geo(r[0]),B=geo(r[1]);if(A&&B){trace(arc3(A,B,0,1,56));ap[r[0]]=A;ap[r[1]]=B}});X.shadowBlur=0}
  /* vuelos */
  const hits=[],plane=new Path2D(PLANE_M);
  F.forEach(f=>{const A=geo(f.from),B=geo(f.to);if(!A||!B)return;const c=GLBC[f.pl]||'#fff',sel=V.sel===f.id,q=f.pos||gcF(A,B)(f.pr);ap[f.from]=A;ap[f.to]=B;
    const hh=.03+.11*glAng(A,B)/Math.PI;
    const pk=1+hh*Math.sin(Math.PI*f.pr),P=pr(q[0],q[1],pk);
    if(sel){X.strokeStyle='rgba(255,255,255,.75)';X.lineWidth=1.4;X.setLineDash([4,5]);trace(arc3(A,B,f.trk&&f.trk.length>1?Math.min(.98,f.pr):0,1,64));X.setLineDash([])}   /* ruta del avión pulsado: lo que falta en punteado (lo volado va en la estela) */
    {const nT=f.trk&&f.trk.length>1?f.trk.length:0,tp=nT?f.trk.map((z,i)=>pr(z[0],z[1],1+hh*Math.sin(Math.PI*f.pr*(i+1)/(nT+1)))).concat([P]):arc3(A,B,0,Math.max(.02,f.pr),48),n=tp.length-1;   /* estela con forma de cometa: más ancha y opaca hacia el avión */
      X.save();X.lineCap='round';for(let i=1;i<=n;i++){const a=tp[i-1],b2=tp[i];if(a[2]<.02||b2[2]<.02)continue;const u=i/n;X.strokeStyle=c+Math.round(25+215*u).toString(16).padStart(2,'0');X.lineWidth=(sel?.7:.5)+(sel?3.4:2.6)*Math.pow(u,1.4);X.beginPath();X.moveTo(a[0],a[1]);X.lineTo(b2[0],b2[1]);X.stroke()}X.restore()}
    if(P[2]<.04)return;
    const q2=gcF(q,B)(.02),P2=pr(q2[0],q2[1],1+hh*Math.sin(Math.PI*Math.min(1,f.pr+.01))),ang=Math.atan2(P2[0]-P[0],-(P2[1]-P[1]));
    const gl=X.createRadialGradient(P[0],P[1],0,P[0],P[1],sel?22:15);gl.addColorStop(0,c+'cc');gl.addColorStop(1,c+'00');X.fillStyle=gl;X.beginPath();X.arc(P[0],P[1],sel?22:15,0,7);X.fill();
    X.save();X.translate(P[0],P[1]);X.rotate(ang);X.scale(sel?2.1:1.7,sel?2.1:1.7);X.fillStyle='#fff';X.shadowColor=c;X.shadowBlur=6;X.fill(plane);X.restore();
    if(sel){X.strokeStyle='#fff';X.lineWidth=1.5;X.beginPath();X.arc(P[0],P[1],12,0,7);X.stroke()}
    if(sel||F.length<=6){X.font='600 11px ui-monospace,Menlo,monospace';X.fillStyle='#fff';X.shadowColor='rgba(0,0,0,.8)';X.shadowBlur=4;X.fillText(String(f.cs),P[0]+13,P[1]-9);X.shadowBlur=0}
    hits.push({id:f.id,x:P[0],y:P[1]})});
  /* aeropuertos */
  const ks=Object.keys(ap);ks.forEach(k=>{const q=pr(ap[k][0],ap[k][1]);if(q[2]<.04)return;X.fillStyle='rgba(126,211,33,.28)';X.beginPath();X.arc(q[0],q[1],7,0,7);X.fill();X.fillStyle='#e9ffc9';X.beginPath();X.arc(q[0],q[1],2.6,0,7);X.fill();
    if(ks.length<=10){X.font='600 10px ui-monospace,Menlo,monospace';X.fillStyle='rgba(231,240,235,.9)';X.shadowColor='rgba(0,0,0,.8)';X.shadowBlur=3;X.fillText(typeof iata==='function'?iata(k):k,q[0]+7,q[1]+13);X.shadowBlur=0}});
  if(!lmReduced())lfActive().forEach(z=>{const A=geo(z.ap);if(!A)return;const q=pr(A[0],A[1]);if(q[2]<.04)return;const age=(Date.now()-z.t)/1000;
    for(let i=0;i<3;i++){const d=age-i*.7;if(d<0||d>2.4)continue;const u=d/2.4;X.strokeStyle=(z.k==='arr'?'rgba(125,211,252,':'rgba(190,255,120,')+(.85*(1-u)).toFixed(2)+')';X.lineWidth=2*(1-u)+.5;X.beginPath();X.arc(q[0],q[1],4+34*u,0,7);X.stroke()}});   /* ondas de despegue/llegada */
  X.restore();
  fxGlobeDraw(X,pr,R,CX,CY);   /* cohetes y ovnis ocasionales */
  if(typeof xmGlobeDraw==='function')xmGlobeDraw(X,pr,R,o.pass);   /* Papá Noel y Reyes Magos (Navidad) */
  X.strokeStyle='rgba(160,255,120,.42)';X.lineWidth=1.4;X.beginPath();X.arc(CX,CY,R,0,7);X.stroke();
  glSky(X,cv,tmS,dt,w,h,CX,CY,R,true);   /* satélites por delante de la Tierra */
  cv._hits=hits}
/* Un solo bucle de animación para todos los globos visibles (~30 fps) */
let GL_T=0;function glFrame(now){requestAnimationFrame(glFrame);if(document.hidden)return;const dt=Math.min(.1,(now-GL_T)/1000||0);
  document.querySelectorAll('canvas.glc').forEach(cv=>{const r=cv.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;if(cv._t&&now-cv._t<30)return;const d=Math.min(.1,(now-(cv._t||now))/1000);cv._t=now;try{glDraw(cv,d)}catch(e){}});GL_T=now}
requestAnimationFrame(glFrame);
/* Gestos: arrastrar gira, rueda/pellizco/doble clic zoom, tocar un avión abre su ficha */
let GLD=null;
document.addEventListener('pointerdown',e=>{const cv=e.target.closest&&e.target.closest('canvas.glc');if(!cv||(e.button&&e.button>0))return;try{cv.setPointerCapture(e.pointerId)}catch(x){}
  if(!GLD||GLD.cv!==cv)GLD={cv,pts:new Map(),moved:false,sx:e.clientX,sy:e.clientY};if(GLD.pts.size===0){GLD.sx=e.clientX;GLD.sy=e.clientY;GLD.moved=false}else GLD.moved=true;GLD.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});cv._drag=1;const G=lmv(cv.dataset.k).gl;if(G)G.idle=0});
document.addEventListener('pointermove',e=>{if(!GLD||!GLD.pts.has(e.pointerId))return;const cv=GLD.cv,V=lmv(cv.dataset.k),G=V.gl||(V.gl={lon:-20,lat:28,k:1,idle:0}),p=GLD.pts.get(e.pointerId),R=cv._R||200;
  if(GLD.pts.size===1){if(!GLD.moved&&Math.hypot(e.clientX-GLD.sx,e.clientY-GLD.sy)<5)return;GLD.moved=true;const dg=180/Math.PI/R;G.lon=((G.lon-(e.clientX-p.x)*dg+540)%360)-180;G.lat=Math.max(-80,Math.min(80,G.lat+(e.clientY-p.y)*dg));G.idle=0;cv.classList.add('drag')}
  else if(GLD.pts.size===2){const o=[...GLD.pts.entries()].find(([k])=>k!==e.pointerId)[1],d0=Math.hypot(p.x-o.x,p.y-o.y),d1=Math.hypot(e.clientX-o.x,e.clientY-o.y);if(d0>0&&d1>0)glZoomAt(cv,G,d1/d0,(e.clientX+o.x)/2,(e.clientY+o.y)/2)}
  GLD.pts.set(e.pointerId,{x:e.clientX,y:e.clientY})});
const glEnd=e=>{if(!GLD||!GLD.pts.has(e.pointerId))return;const cv=GLD.cv;GLD.pts.delete(e.pointerId);
  if(GLD.pts.size===0){const tap=e.type==='pointerup'&&!GLD.moved;cv._drag=0;cv.classList.remove('drag');const m=cv.closest('.lmap');GLD=null;
    if(tap&&m){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null,bd=22;(cv._hits||[]).forEach(q=>{const d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;b=q}});
      if(b)lmSelect(m,b.id,true);else if(lmv(m.dataset.o).sel)lmSelect(m,null)}}};
document.addEventListener('pointerup',glEnd);document.addEventListener('pointercancel',glEnd);
/* Rueda del ratón = zoom (como el mapa plano). Con el globo ya alejado al mínimo y la rueda hacia abajo no se captura, para poder seguir bajando por la página. Doble clic acerca. */
document.addEventListener('wheel',e=>{const cv=e.target.closest&&e.target.closest('canvas.glc');if(!cv)return;const G=lmv(cv.dataset.k).gl;if(!G)return;const dy=e.deltaY*(e.deltaMode===1?16:1);if(!dy)return;
  if(!e.ctrlKey&&!e.metaKey&&dy>0&&G.k<=.601)return;e.preventDefault();glZoomAt(cv,G,Math.exp(-dy*(e.ctrlKey?.0025:.0016)),e.clientX,e.clientY)},{passive:false});
document.addEventListener('dblclick',e=>{const cv=e.target.closest&&e.target.closest('canvas.glc');if(!cv)return;const G=lmv(cv.dataset.k).gl;if(G)glZoomAt(cv,G,1.6,e.clientX,e.clientY)});
