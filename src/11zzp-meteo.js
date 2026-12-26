/* ===== Meteo real en el mapa y en el globo =====
   Tres cosas, todas sin claves nuevas ni cambios de base de datos:
   1) ☁ Radar de lluvia (RainViewer, https://www.rainviewer.com/api.html): último fotograma disponible, se renueva cada ~5 min. Solo hay que mostrar su crédito.
   2) ◉ Satélite (NASA GIBS, VIIRS «True Color»): imagen real de la Tierra con sus nubes. OJO: GIBS publica UNA imagen por día, no es en directo. Se usa un día completo ya procesado
      (hace 27 h → siempre hay mosaico global entero; ver satDay) y la web lo dice en el crédito.
   3) METAR de salida y llegada en la ficha del avión seleccionado, con la función Edge «wx» que ya usa el caso operacional (11s-metar.js: wxFetch/WXC/wxSum).
   Los interruptores ☁ y ◉ se recuerdan en este navegador (nx-wx, nx-sat), valen para todos los mapas y arrancan apagados.
   · Mapa plano: <g class="wx|sat"> con teselas <image> en la misma rejilla Mercator que el fondo (lmTiles); lmTileSync (arrastre y zoom) las actualiza con lmWxSync.
   · Globo: se monta un lienzo Mercator de 2048 px con las teselas y se pega sobre la esfera troceado en celdas (transformación afín por celda). Así no hace falta leer píxeles
     de las teselas y funciona aunque el servidor no permita CORS. Se rehace como mucho cada ~110 ms y solo si cambia la vista. Si algo no carga, simplemente no se ve. */
const WX={host:'https://tilecache.rainviewer.com',path:'',t:0,ts:0,tr:0,busy:false};
const lmWxOn=()=>{try{return localStorage.getItem('nx-wx')==='1'}catch(e){return false}};
const lmSatOn=()=>{try{return localStorage.getItem('nx-sat')==='1'}catch(e){return false}};
const WX_URL=(sz,z,x,y)=>WX.host+WX.path+'/'+sz+'/'+z+'/'+x+'/'+y+'/2/1_1.png';   /* color 2 (Universal Blue), suavizado y nieve diferenciada */
const satDay=()=>new Date(Date.now()-27*36e5).toISOString().slice(0,10);            /* día UTC ya completo en GIBS (latencia ~3 h) */
const SAT_URL=(z,x,y)=>'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/'+satDay()+'/GoogleMapsCompatible_Level9/'+z+'/'+y+'/'+x+'.jpg';   /* orden z/fila(y)/columna(x) */
function wxLoad(){if(WX.busy||(WX.path&&Date.now()-WX.ts<300000)||Date.now()-WX.tr<60000)return;WX.busy=true;WX.tr=Date.now();
  fetch('https://api.rainviewer.com/public/weather-maps.json').then(r=>r.ok?r.json():Promise.reject()).then(j=>{const p=j&&j.radar&&j.radar.past;if(!p||!p.length)return;const f=p[p.length-1];
    if(/^https:\/\/[a-z0-9.-]+$/i.test(j.host||''))WX.host=j.host;if(!/^\/[A-Za-z0-9\/_-]+$/.test(f.path||''))return;
    const nw=f.path!==WX.path;WX.path=f.path;WX.t=f.time||0;WX.ts=Date.now();if(nw)lmWxRedraw()
  }).catch(()=>{}).then(()=>{WX.busy=false})}
const lmWxRedraw=()=>document.querySelectorAll('.lmap:not(.lmg)').forEach(e=>{try{lmDraw(e)}catch(x){}});
/* Créditos obligatorios (RainViewer y NASA GIBS) */
function lmWxAtt(){let s='';
  if(lmSatOn()){const d=satDay().split('-');s+=' · '+t('Satélite','Satellite')+' <a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noopener noreferrer">NASA GIBS</a> VIIRS ('+t('imagen del ','image of ')+d[2]+'/'+d[1]+')'}
  if(lmWxOn()){const h=WX.t?new Date(WX.t*1000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
    s+=' · '+t('Radar','Radar')+' <a href="https://www.rainviewer.com/" target="_blank" rel="noopener noreferrer">RainViewer</a>'+(h?' '+h:'')}
  return s}
/* ----- Mapa plano: capa de teselas en la rejilla del fondo ----- */
function wxTiles(V,h,cls,url,zmax,ready){
  try{const m=document.querySelector('.lmap'),cw=(m&&m.clientWidth)||Math.min(innerWidth,1200);let z=Math.max(1,Math.min(zmax,Math.round(Math.log2(cw/V.w*360/256)))),n,ts,x0,x1,y0,y1;
    for(;;){n=1<<z;ts=360/n;x0=Math.max(0,Math.floor(V.x/ts));x1=Math.min(n-1,Math.floor((V.x+V.w)/ts));y0=Math.max(0,Math.floor(V.y/ts));y1=Math.min(n-1,Math.floor((V.y+h)/ts));if((x1-x0+1)*(y1-y0+1)<=48||z<=1)break;z--}
    let o='';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)o+='<image href="'+url(z,x,y)+'" x="'+(x*ts-.02).toFixed(3)+'" y="'+(y*ts-.02).toFixed(3)+'" width="'+(ts+.04).toFixed(3)+'" height="'+(ts+.04).toFixed(3)+'" preserveAspectRatio="none" draggable="false"/>';
    return '<g class="'+cls+'" data-k="'+[ready,z,x0,x1,y0,y1].join('.')+'" style="pointer-events:none">'+o+'</g>'}catch(e){return '<g class="'+cls+'" data-k="-"></g>'}}
function lmWxLayer(V,h){if(!lmWxOn())return '';wxLoad();if(!WX.path)return '<g class="wx" data-k="-"></g>';return wxTiles(V,h,'wx',(z,x,y)=>WX_URL(256,z,x,y),7,WX.path)}
function lmSatLayer(V,h){return lmSatOn()?wxTiles(V,h,'sat',SAT_URL,8,satDay()):''}
function lmWxSync(s,V){[['wx',lmWxOn,lmWxLayer],['sat',lmSatOn,lmSatLayer]].forEach(a=>{if(!a[1]())return;const old=s.querySelector('.'+a[0]);if(!old)return;const tmp=document.createElementNS('http://www.w3.org/2000/svg','svg');tmp.innerHTML=a[2](V,lmH(V.w));const nw=tmp.firstChild;
  if(nw&&nw.getAttribute('data-k')!==old.getAttribute('data-k'))old.replaceWith(nw)})}
/* ----- Globo: textura Mercator pegada sobre la esfera ----- */
const WXTX={};   /* id → {c: lienzo listo, l: clave en carga, v: versión} */
function wxTex(id,key,n,px,url){const T=WXTX[id]||(WXTX[id]={c:null,l:'',v:0});
  if(T.l!==key){T.l=key;const c=document.createElement('canvas');c.width=c.height=n*px;const x=c.getContext('2d');let k=0,ok=0;
    for(let ty=0;ty<n;ty++)for(let tx=0;tx<n;tx++){const im=new Image(),fin=g=>{if(g){x.drawImage(im,tx*px,ty*px,px,px);ok++}if(++k===n*n&&ok&&T.l===key){T.c=c;T.v++}};im.onload=()=>fin(1);im.onerror=()=>fin(0);im.src=url(tx,ty)}}
  return T}
function glTex(X,cv,pr,R,CX,CY,G,w,h,id,T,alpha){const src=T.c;if(!src)return;
  const st=(cv._tx||(cv._tx={}))[id]||(cv._tx[id]={}),now=performance.now(),same=st.c&&st.v===T.v&&st.w===w&&st.h===h&&Math.abs(st.R-R)<.5&&Math.abs(st.la-G.lat)<.04&&Math.abs(st.lo-G.lon)<.04;
  if(!same&&(!st.c||now-st.t>110)){
    const dpr=cv.width/Math.max(1,w),q=Math.min(dpr,1300/Math.max(w,h)),o=st.c||(st.c=document.createElement('canvas')),rad=Math.PI/180,SW=src.width;
    o.width=Math.round(w*q);o.height=Math.round(h*q);const Y=o.getContext('2d');Y.imageSmoothingEnabled=true;Y.imageSmoothingQuality='high';
    const st2=G.k>3?2:G.k>1.4?3:4,U=lo=>(lo+180)/360*SW,Vm=la=>(1-Math.log(Math.tan(Math.PI/4+la*rad/2))/Math.PI)/2*SW;
    for(let la=-80;la<80;la+=st2){const vB=Vm(la),vT=Vm(la+st2),dv=vB-vT;
      for(let lo=-180;lo<180;lo+=st2){const a=pr(la,lo),b=pr(la,lo+st2),c=pr(la+st2,lo),d=pr(la+st2,lo+st2);
        if(a[2]<.06||b[2]<.06||c[2]<.06||d[2]<.06)continue;
        const mx=Math.min(a[0],b[0],c[0],d[0]),Mx=Math.max(a[0],b[0],c[0],d[0]),my=Math.min(a[1],b[1],c[1],d[1]),My=Math.max(a[1],b[1],c[1],d[1]);if(Mx<0||mx>w||My<0||my>h)continue;
        const u0=U(lo),du=U(lo+st2)-u0,m11=(b[0]-a[0])/du,m12=(b[1]-a[1])/du,m21=(c[0]-a[0])/(vT-vB),m22=(c[1]-a[1])/(vT-vB);
        const cx=(a[0]+b[0]+c[0]+d[0])/4,cy=(a[1]+b[1]+c[1]+d[1])/4,ex=P=>{const dx=P[0]-cx,dy=P[1]-cy,l=Math.hypot(dx,dy)||1;return[P[0]+dx/l*.45,P[1]+dy/l*.45]};
        Y.save();Y.setTransform(q,0,0,q,0,0);const A=ex(a),B=ex(b),D=ex(d),C=ex(c);Y.beginPath();Y.moveTo(A[0],A[1]);Y.lineTo(B[0],B[1]);Y.lineTo(D[0],D[1]);Y.lineTo(C[0],C[1]);Y.closePath();Y.clip();
        Y.setTransform(q*m11,q*m12,q*m21,q*m22,q*(a[0]-m11*u0-m21*vB),q*(a[1]-m12*u0-m22*vB));Y.drawImage(src,u0-.5,vT-.5,du+1,dv+1,u0-.5,vT-.5,du+1,dv+1);Y.restore()}}
    st.t=now;st.v=T.v;st.w=w;st.h=h;st.R=R;st.la=G.lat;st.lo=G.lon}
  if(st.c){X.save();X.globalAlpha=alpha;X.drawImage(st.c,0,0,w,h);X.restore()}}
/* radar: 16 teselas de 512 px a zoom 2; satélite: 64 teselas de 256 px a zoom 3 */
function glWx(X,cv,pr,R,CX,CY,G,w,h){wxLoad();if(!WX.path)return;glTex(X,cv,pr,R,CX,CY,G,w,h,'wx',wxTex('wx',WX.path,4,512,(x,y)=>WX_URL(512,2,x,y)),.82)}
function glSatImg(X,cv,pr,R,CX,CY,G,w,h){glTex(X,cv,pr,R,CX,CY,G,w,h,'sat',wxTex('sat',satDay(),8,256,(x,y)=>SAT_URL(3,x,y)),.92)}
/* ----- METAR de salida y llegada en la ficha del avión (mapa y globo) ----- */
function lmMetar(sf){try{const ids=wxIds(sf);if(!ids.length)return '';wxFetch(ids);
  const o=ids.map(i=>{const c=WXC[i];if(!c||c.err)return '';
    if(!c.m)return '<p class="lm-wxb"><b class="mono">'+esc(i)+'</b> <span style="opacity:.7">'+(c.busy?t('Cargando…','Loading…'):t('Sin METAR reciente','No recent METAR'))+'</span></p>';
    const m=c.m,fc=m.fltCat;
    return '<p class="lm-wxb"><b class="mono">'+esc(i)+'</b> '+(fc?'<i class="lm-fc '+esc(fc)+'">'+esc(fc)+'</i> ':'')+wxSum(m).map(x=>esc(x)).join(' · ')+(m.rawOb?'<code class="mono">'+esc(m.rawOb)+'</code>':'')+'</p>'}).join('');
  return o?'<p class="lm-wxh">'+t('Meteo (METAR)','Weather (METAR)')+'</p>'+o:''}catch(e){return ''}}
/* al llegar los METAR se repinta solo la ficha abierta (wxFetch lo llama al terminar) */
function lmMetarDone(){document.querySelectorAll('.lmap').forEach(e=>{try{if(lmv(e.dataset.o).sel)lmDraw(e)}catch(x){}})}
Object.assign(A,{
  lmwx:()=>{try{localStorage.setItem('nx-wx',lmWxOn()?'0':'1')}catch(e){}if(lmWxOn())wxLoad();document.querySelectorAll('.lmap').forEach(e=>{try{lmDraw(e)}catch(x){}})},
  lmsat:()=>{try{localStorage.setItem('nx-sat',lmSatOn()?'0':'1')}catch(e){}document.querySelectorAll('.lmap').forEach(e=>{try{lmDraw(e)}catch(x){}})}});
