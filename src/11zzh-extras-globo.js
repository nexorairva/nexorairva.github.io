/* ===== Cohetes y ovnis en el GLOBO =====
   Adorno poco frecuente (solo en el globo; el mapa plano se queda con la noche y las luces): despega un cohete desde una base espacial real y, más raro, un ovni
   aparece sobre un sitio "famoso", enciende su haz de luz y se va. Se dibujan en el propio lienzo del globo (glDraw → fxGlobeDraw) a partir de un evento con su hora, sin estado propio de animación.
   Mientras dura un evento el globo gira muy despacio para que se vea. Se apagan con prefers-reduced-motion o con localStorage nx-fx=0. Consola: nxFx('rocket',true) / nxFx('ufo',true) (gira el globo hasta el sitio). */
const FX_MS={rocket:9000,ufo:13000};let FX=null;
const FX_PORTS=[[28.5,-80.6],[25.99,-97.15],[5.24,-52.77],[45.96,63.3],[40.96,100.3],[34.7,-120.6],[13.72,80.23],[30.4,130.97],[19.6,110.95],[62.9,40.6]];   /* Cabo Cañaveral, Starbase, Kourou, Baikonur, Jiuquan, Vandenberg, Sriharikota, Tanegashima, Wenchang, Plesetsk */
const FX_UFO=[[37.24,-115.81],[33.39,-104.52],[25,-71],[-14.7,-75.1],[51.18,-1.83],[-25.34,131.04],[43.3,-5.8]];   /* Área 51, Roswell, Triángulo de las Bermudas, Nazca, Stonehenge, Uluru, Asturias */
const fxOn=()=>{try{return localStorage.getItem('nx-fx')!=='0'&&!lmReduced()}catch(e){return true}};
const fxRnd=(a,b)=>a+Math.random()*(b-a),fxSm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const fxVis=(c,G)=>{const r=Math.PI/180;return Math.sin(c[0]*r)*Math.sin(G.lat*r)+Math.cos(c[0]*r)*Math.cos(G.lat*r)*Math.cos((c[1]-G.lon)*r)};   /* 1 = justo de frente, 0 = en el borde */
function fxGlobe(){for(const cv of document.querySelectorAll('canvas.glc')){const r=cv.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight){try{const V=lmv(cv.dataset.k);if(V.gl)return V.gl}catch(e){}}}return null}
function fxSpawn(kind,force){const G=fxGlobe();if(!G)return false;const L=kind==='ufo'?FX_UFO:FX_PORTS;let vis=L.filter(c=>fxVis(c,G)>.7);   /* solo desde sitios que se ven de frente */
  if(!vis.length){if(!force)return false;vis=L}
  const c=vis[Math.floor(Math.random()*vis.length)];if(fxVis(c,G)<=.7){G.lon=c[1];G.lat=Math.max(-45,Math.min(55,c[0]*.7));G.idle=0}
  FX={k:kind,t:Date.now(),c:c,a:fxRnd(14,26),la:fxRnd(-6,6),s:[fxRnd(-6,6),fxRnd(-3,3),fxRnd(-10,10),fxRnd(-4,4),fxRnd(-16,16),fxRnd(-6,6)]};return true}
/* llamado desde glDraw tras restaurar el recorte de la esfera: pr(lat,lon,k) proyecta con k = altura relativa */
function fxGlobeDraw(X,pr,R){if(!FX)return;const age=(Date.now()-FX.t)/1000,dur=FX_MS[FX.k]/1000;if(age>dur){FX=null;return}
  const u=Math.max(.8,Math.min(2.2,R/150)),c=FX.c;
  if(FX.k==='rocket'){const fl=6.5,t=Math.min(1,age/fl),out=age>fl?1-fxSm(fl,dur,age):1;
    const pos=s=>{const e=Math.pow(s,1.8);return pr(c[0]+FX.la*e,c[1]+FX.a*e,1+.17*e)};
    const p0=pr(c[0],c[1],1);
    if(age<1.8&&p0[2]>0){const v=age/1.8;X.strokeStyle='rgba(251,146,60,'+(.9*(1-v)).toFixed(2)+')';X.lineWidth=2*(1-v)+.5;X.beginPath();X.arc(p0[0],p0[1],3+20*v*u/1.4,0,7);X.stroke()}
    const N=26,P=[];for(let i=0;i<=N;i++)P.push(pos(t*i/N));
    for(let i=1;i<=N;i++){const a=P[i-1],b=P[i];if(a[2]<=0||b[2]<=0)continue;const f=i/N;X.strokeStyle='rgba(255,244,214,'+(.85*Math.pow(f,1.3)*out).toFixed(3)+')';X.lineWidth=(.7+1.5*f)*u;X.lineCap='butt';X.beginPath();X.moveTo(a[0],a[1]);X.lineTo(b[0],b[1]);X.stroke()}
    if(age<=fl){const h=P[N],g=P[N-1];if(h[2]>0){const an=Math.atan2(h[1]-g[1],h[0]-g[0]);X.save();X.translate(h[0],h[1]);X.rotate(an+Math.PI/2);
      const fl2=(5+Math.random()*4)*u;X.fillStyle='rgba(253,224,71,.95)';X.beginPath();X.moveTo(-1.2*u,3.6*u);X.lineTo(0,3.6*u+fl2);X.lineTo(1.2*u,3.6*u);X.fill();X.fillStyle='rgba(251,146,60,.7)';X.beginPath();X.moveTo(-2.2*u,3.6*u);X.lineTo(0,3.6*u+fl2*1.5);X.lineTo(2.2*u,3.6*u);X.fill();
      X.fillStyle='#94a3b8';X.beginPath();X.moveTo(-1.6*u,1*u);X.lineTo(-3*u,4*u);X.lineTo(-1.6*u,3.6*u);X.fill();X.beginPath();X.moveTo(1.6*u,1*u);X.lineTo(3*u,4*u);X.lineTo(1.6*u,3.6*u);X.fill();
      X.fillStyle='#f8fafc';X.beginPath();X.moveTo(0,-5.5*u);X.quadraticCurveTo(2.2*u,-2.5*u,1.8*u,3.6*u);X.lineTo(-1.8*u,3.6*u);X.quadraticCurveTo(-2.2*u,-2.5*u,0,-5.5*u);X.fill();X.fillStyle='#38bdf8';X.beginPath();X.arc(0,-1.2*u,.8*u,0,7);X.fill();X.restore()}}}
  else{const S=FX.s,uu=age/dur,O=[[0,0],[S[0],S[1]],[S[2],S[3]],[S[4],S[5]]],lerp=(a,b,x)=>[a[0]+(b[0]-a[0])*x,a[1]+(b[1]-a[1])*x];
    let o;if(uu<.3)o=lerp(O[0],O[1],fxSm(0,1,uu/.3));else if(uu<.52)o=O[1];else if(uu<.76)o=lerp(O[1],O[2],fxSm(0,1,(uu-.52)/.24));else o=lerp(O[2],O[3],fxSm(0,1,(uu-.76)/.24));
    const al=Math.min(1,uu/.08,(1-uu)/.08),lat=c[0]+o[1],lon=c[1]+o[0],g=pr(lat,lon,1);if(g[2]<=.02)return;
    const lift=(16+2.5*Math.sin(age*3.2))*u*fxSm(0,.14,uu)+8*u*fxSm(.8,1,uu),q=[g[0],g[1]-lift],bm=fxSm(.26,.34,uu)*(1-fxSm(.5,.58,uu))*al;   /* el platillo flota por encima del punto del suelo; el haz baja hasta él */
    if(bm>.01){const gr=X.createLinearGradient(0,q[1],0,g[1]);gr.addColorStop(0,'rgba(190,255,120,'+(.6*bm).toFixed(2)+')');gr.addColorStop(1,'rgba(190,255,120,'+(.18*bm).toFixed(2)+')');X.fillStyle=gr;X.beginPath();X.moveTo(q[0]-2.6*u,q[1]+2*u);X.lineTo(q[0]+2.6*u,q[1]+2*u);X.lineTo(g[0]+10*u,g[1]);X.lineTo(g[0]-10*u,g[1]);X.closePath();X.fill();X.fillStyle='rgba(190,255,120,'+(.4*bm).toFixed(2)+')';X.beginPath();X.ellipse(g[0],g[1],10*u,3.2*u,0,0,7);X.fill()}
    X.globalAlpha=al;X.fillStyle='#cbd5e1';X.strokeStyle='#64748b';X.lineWidth=.6;X.beginPath();X.ellipse(q[0],q[1],8.5*u,2.5*u,0,0,7);X.fill();X.stroke();
    X.fillStyle='rgba(125,211,252,.95)';X.beginPath();X.ellipse(q[0],q[1]-.9*u,4.2*u,3.4*u,0,Math.PI,0);X.fill();
    for(let i=-1;i<=1;i++){X.fillStyle=((Math.floor(age*3)+i+1)%2)?'#bef264':'#fde047';X.beginPath();X.arc(q[0]+i*4.4*u,q[1]+.5*u,.8*u,0,7);X.fill()}X.globalAlpha=1}}
setInterval(()=>{if(document.hidden||FX||!fxOn())return;const r=Math.random();if(r<.35)fxSpawn('rocket');else if(r<.43)fxSpawn('ufo')},15000);   /* cohete cada ~45 s, ovni cada ~2 min si hay un globo a la vista */
window.nxFx=fxSpawn;
