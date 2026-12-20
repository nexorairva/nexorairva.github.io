/* ===== Cohetes y ovnis en el GLOBO =====
   Adorno poco frecuente (solo en el globo; el mapa plano se queda con la noche y las luces): despega un cohete desde una base espacial real y, más raro, un ovni
   cruza el cielo de lado a lado. Se dibujan en el propio lienzo del globo (glDraw → fxGlobeDraw) a partir de un evento con su hora, sin estado propio de animación.
   Mientras dura un evento el globo gira muy despacio para que se vea. Se apagan con prefers-reduced-motion o con localStorage nx-fx=0. Consola: nxFx('rocket',true) / nxFx('ufo',true) (gira el globo hasta el sitio). */
const FX_MS={rocket:10500,ufo:9000};let FX=null;
const FX_PORTS=[[28.5,-80.6],[25.99,-97.15],[5.24,-52.77],[45.96,63.3],[40.96,100.3],[34.7,-120.6],[13.72,80.23],[30.4,130.97],[19.6,110.95],[62.9,40.6]];   /* Cabo Cañaveral, Starbase, Kourou, Baikonur, Jiuquan, Vandenberg, Sriharikota, Tanegashima, Wenchang, Plesetsk */
const fxOn=()=>{try{return localStorage.getItem('nx-fx')!=='0'&&!lmReduced()}catch(e){return true}};
const fxRnd=(a,b)=>a+Math.random()*(b-a),fxSm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const fxVis=(c,G)=>{const r=Math.PI/180;return Math.sin(c[0]*r)*Math.sin(G.lat*r)+Math.cos(c[0]*r)*Math.cos(G.lat*r)*Math.cos((c[1]-G.lon)*r)};   /* 1 = justo de frente, 0 = en el borde */
function fxGlobe(){for(const cv of document.querySelectorAll('canvas.glc')){const r=cv.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight){try{const V=lmv(cv.dataset.k);if(V.gl)return V.gl}catch(e){}}}return null}
function fxSpawn(kind,force){const G=fxGlobe();if(!G)return false;
  if(kind==='ufo'){FX={k:'ufo',t:Date.now(),c:[Math.max(-50,Math.min(60,G.lat+fxRnd(-20,20))),G.lon],d:Math.random()<.5?1:-1,w:fxRnd(2,6),ph:fxRnd(0,6.3)};return true}   /* cruza el hemisferio visible de lado a lado, sin posarse */
  let vis=FX_PORTS.filter(c=>fxVis(c,G)>.7);   /* el cohete sale solo de bases que se ven de frente */
  if(!vis.length){if(!force)return false;vis=FX_PORTS}
  const c=vis[Math.floor(Math.random()*vis.length)];if(fxVis(c,G)<=.7){G.lon=c[1];G.lat=Math.max(-45,Math.min(55,c[0]*.7));G.idle=0}
  FX={k:'rocket',t:Date.now(),c:c,a:fxRnd(14,26),la:fxRnd(-6,6)};return true}
/* llamado desde glDraw tras restaurar el recorte de la esfera: pr(lat,lon,k) proyecta con k = altura relativa */
function fxGlobeDraw(X,pr,R,CX,CY){if(!FX)return;const age=(Date.now()-FX.t)/1000,dur=FX_MS[FX.k]/1000;if(age>dur){FX=null;return}
  const u=Math.max(.8,Math.min(2.2,R/150)),c=FX.c;
  if(FX.k==='rocket'){const fl=8,t=Math.min(1,age/fl),out=age>fl?1-fxSm(fl,dur,age):1;
    /* trayectoria en pantalla: sale de la base, se curva y abandona el globo hacia el espacio (acelerando, cada vez más pequeño) */
    const p0=pr(c[0],c[1],1);let dx=p0[0]-CX,dy=p0[1]-CY;const dl=Math.hypot(dx,dy);dx=dl>.02*R?dx/dl:.5;dy=dl>.02*R?dy/dl:-.85;
    const mx=dx*.55+.45*(FX.a>20?.6:-.6),my=dy*.55-.45*.8,ml=Math.hypot(mx,my),ux=mx/ml,uy=my/ml;   /* hacia fuera del globo, con algo de arriba */
    const b2=(p0[0]-CX)*ux+(p0[1]-CY)*uy,disc=b2*b2-(dl*dl-R*R),tx=disc>0?-b2+Math.sqrt(disc):R*.3,L=tx+R*.7;   /* distancia hasta salir del globo, más un margen de espacio */
    const nx=-uy,ny=ux,bow=FX.la*.03*L,ex=p0[0]+ux*L,ey=p0[1]+uy*L,cx1=p0[0]+ux*L*.45+nx*bow,cy1=p0[1]+uy*L*.45+ny*bow;
    const pos=s=>{const e=Math.pow(s,1.9),m=1-e;return[m*m*p0[0]+2*m*e*cx1+e*e*ex,m*m*p0[1]+2*m*e*cy1+e*e*ey,1-.6*e]};
    if(age<1.8&&p0[2]>0){const v=age/1.8;X.strokeStyle='rgba(251,146,60,'+(.9*(1-v)).toFixed(2)+')';X.lineWidth=2*(1-v)+.5;X.beginPath();X.arc(p0[0],p0[1],3+20*v*u/1.4,0,7);X.stroke()}
    const N=34,P=[];for(let i=0;i<=N;i++)P.push(pos(t*i/N));
    X.lineCap='butt';for(let i=1;i<=N;i++){const a=P[i-1],b=P[i],f=i/N;X.strokeStyle='rgba(255,244,214,'+(.85*Math.pow(f,1.2)*out).toFixed(3)+')';X.lineWidth=(.6+1.6*f)*u*b[2];X.beginPath();X.moveTo(a[0],a[1]);X.lineTo(b[0],b[1]);X.stroke()}
    if(age<=fl){const h=P[N],g=P[N-1],k=u*h[2],fade=1-fxSm(.86,1,t);X.save();X.globalAlpha=fade;X.translate(h[0],h[1]);X.rotate(Math.atan2(h[1]-g[1],h[0]-g[0])+Math.PI/2);
      const fl2=(5+Math.random()*4)*k;X.fillStyle='rgba(253,224,71,.95)';X.beginPath();X.moveTo(-1.2*k,3.6*k);X.lineTo(0,3.6*k+fl2);X.lineTo(1.2*k,3.6*k);X.fill();X.fillStyle='rgba(251,146,60,.7)';X.beginPath();X.moveTo(-2.2*k,3.6*k);X.lineTo(0,3.6*k+fl2*1.5);X.lineTo(2.2*k,3.6*k);X.fill();
      X.fillStyle='#94a3b8';X.beginPath();X.moveTo(-1.6*k,1*k);X.lineTo(-3*k,4*k);X.lineTo(-1.6*k,3.6*k);X.fill();X.beginPath();X.moveTo(1.6*k,1*k);X.lineTo(3*k,4*k);X.lineTo(1.6*k,3.6*k);X.fill();
      X.fillStyle='#f8fafc';X.beginPath();X.moveTo(0,-5.5*k);X.quadraticCurveTo(2.2*k,-2.5*k,1.8*k,3.6*k);X.lineTo(-1.8*k,3.6*k);X.quadraticCurveTo(-2.2*k,-2.5*k,0,-5.5*k);X.fill();X.fillStyle='#38bdf8';X.beginPath();X.arc(0,-1.2*k,.8*k,0,7);X.fill();X.restore();
      if(t>.8){X.fillStyle='rgba(255,255,255,'+(.9*fade).toFixed(2)+')';X.beginPath();X.arc(h[0],h[1],1.2,0,7);X.fill()}}}   /* al final queda un puntito que se apaga entre las estrellas */
  else{const uu=age/dur,al=Math.min(1,uu/.1,(1-uu)/.1),lon=FX.c[1]+FX.d*(-40+80*uu),lat=FX.c[0]+FX.w*Math.sin(uu*9.4+FX.ph),g=pr(lat,lon,1);if(g[2]<=.05)return;
    const q=[g[0],g[1]-(18+2.5*Math.sin(age*3.2))*u];   /* vuela por encima de la superficie, sin tocarla */
    X.globalAlpha=al;X.fillStyle='rgba(190,255,120,.16)';X.beginPath();X.ellipse(q[0],q[1],15*u,6*u,0,0,7);X.fill();
    X.fillStyle='#cbd5e1';X.strokeStyle='#64748b';X.lineWidth=.6;X.beginPath();X.ellipse(q[0],q[1],8.5*u,2.5*u,0,0,7);X.fill();X.stroke();
    X.fillStyle='rgba(125,211,252,.95)';X.beginPath();X.ellipse(q[0],q[1]-.9*u,4.2*u,3.4*u,0,Math.PI,0);X.fill();
    for(let i=-1;i<=1;i++){X.fillStyle=((Math.floor(age*3)+i+1)%2)?'#bef264':'#fde047';X.beginPath();X.arc(q[0]+i*4.4*u,q[1]+.5*u,.8*u,0,7);X.fill()}X.globalAlpha=1}}
setInterval(()=>{if(document.hidden||FX||!fxOn())return;const r=Math.random();if(r<.35)fxSpawn('rocket');else if(r<.43)fxSpawn('ufo')},15000);   /* cohete cada ~45 s, ovni cada ~2 min si hay un globo a la vista */
window.nxFx=fxSpawn;
