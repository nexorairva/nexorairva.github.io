/* ===== Noche y luces en el mapa plano =====
   Sombra de la noche con crepúsculo suave (según la hora UTC real, la misma posición del Sol que el globo) y luces de ciudades y aeropuertos (glLights) solo en la zona oscura.
   Se pintan en dos imágenes (sombra y luces) generadas en un canvas cada 3 min y enseñadas como <image> bajo los aviones, así el mapa no se vuelve pesado.
   Las luces se atenúan al acercar el zoom (--k) para no tapar los vuelos. Interruptor ☾ en los controles del mapa (se recuerda en este navegador; vale también para el globo). */
const lmNightOn=()=>{try{return localStorage.getItem('nx-night')!=='0'}catch(e){return true}};
function lmSun(){const d=new Date(),hU=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600,N=Math.floor((d-Date.UTC(d.getUTCFullYear(),0,0))/864e5),Bq=2*Math.PI*(N-81)/365,eot=9.87*Math.sin(2*Bq)-7.53*Math.cos(Bq)-1.5*Math.sin(Bq);
  return{lat:23.44*Math.sin(2*Math.PI*(284+N)/365),lon:-15*(hU-12)-eot/4}}
const LMN={sh:'',li:'',ts:0,busy:false,rt:-1};const lmRtN=()=>(typeof RT!=='undefined'&&RT&&RT.length)||0;   /* nº de rutas cargadas: las luces de aeropuertos salen de ahí */
function lmNightBuild(){if(LMN.busy)return;LMN.busy=true;setTimeout(()=>{try{
  LMN.rt=lmRtN();const S0=lmSun(),rad=Math.PI/180,sd=Math.sin(S0.lat*rad),cd=Math.cos(S0.lat*rad),alt=(la,lo)=>Math.asin(Math.max(-1,Math.min(1,Math.sin(la*rad)*sd+Math.cos(la*rad)*cd*Math.cos((lo-S0.lon)*rad))))/rad;
  /* sombra: el mapa es Mercator cuadrado (x 0..360 = lon -180..180; y 0..360 = lat ±85,05) */
  const N=360,c=document.createElement('canvas');c.width=c.height=N;const X=c.getContext('2d'),im=X.createImageData(N,N);
  for(let y=0;y<N;y++){const la=Math.atan(Math.sinh((180-(y+.5))*rad))/rad;for(let x=0;x<N;x++){const a=alt(la,x+.5-180),t=Math.max(0,Math.min(1,(4-a)/22)),k=t*t*(3-2*t),i=(y*N+x)*4;im.data[i]=2;im.data[i+1]=9;im.data[i+2]=24;im.data[i+3]=Math.round(k*175)}}
  X.putImageData(im,0,0);
  /* luces: un punto suave por cada luz de glLights, solo si allí es de noche */
  const M=1024,c2=document.createElement('canvas');c2.width=c2.height=M;const Y=c2.getContext('2d'),sp=document.createElement('canvas');sp.width=sp.height=32;const sx=sp.getContext('2d'),gr=sx.createRadialGradient(16,16,0,16,16,16);
  gr.addColorStop(0,'rgba(255,236,170,.95)');gr.addColorStop(.3,'rgba(255,205,110,.4)');gr.addColorStop(1,'rgba(255,170,60,0)');sx.fillStyle=gr;sx.fillRect(0,0,32,32);
  Y.globalCompositeOperation='lighter';
  glLights().forEach(L=>{const a=alt(L[0],L[1]);if(a>3)return;const f=Math.max(0,Math.min(1,(3-a)/12));if(f<.03)return;const p=px(L[0],L[1]),r=(.3+L[2]*.17)*M/360*1.25;Y.globalAlpha=f*Math.min(1,L[3]*.75)*.8;Y.drawImage(sp,p[0]*M/360-r,p[1]*M/360-r,2*r,2*r)});
  let n=0;const done=(k,b)=>{if(b){const old=LMN[k];LMN[k]=URL.createObjectURL(b);if(old)setTimeout(()=>URL.revokeObjectURL(old),4000)}if(++n===2){LMN.ts=Date.now();LMN.busy=false;document.querySelectorAll('.lmap:not(.lmg)').forEach(e=>{try{lmDraw(e)}catch(x){}})}};
  c.toBlob(b=>done('sh',b));c2.toBlob(b=>done('li',b))}catch(e){LMN.busy=false;LMN.ts=Date.now()}},0)}
/* capa que mapInner coloca bajo las rutas y los aviones */
function lmNightLayer(){if(!lmNightOn())return '';if(!LMN.busy&&(Date.now()-LMN.ts>180000||LMN.rt!==lmRtN()))lmNightBuild();   /* también si acaban de cargar las rutas (aeropuertos) */if(!LMN.sh)return '';
  return '<image href="'+LMN.sh+'" x="0" y="0" width="360" height="360" preserveAspectRatio="none" class="nt-s" style="pointer-events:none"/><image href="'+LMN.li+'" x="0" y="0" width="360" height="360" preserveAspectRatio="none" class="nt-l" style="pointer-events:none"/>'}
Object.assign(A,{lmnight:(id,el)=>{try{localStorage.setItem('nx-night',lmNightOn()?'0':'1')}catch(e){}document.querySelectorAll('.lmap').forEach(e=>{try{lmDraw(e)}catch(x){}})}});
