/* ===== Cohetes y ovnis en el mapa plano =====
   Adorno poco frecuente: de vez en cuando despega un cohete desde una base espacial real y, mucho más raro, un ovni aparece sobre un sitio "famoso" y se va.
   Mismo patrón que las ondas de aeropuerto: el evento se guarda con su hora y el SVG se regenera en cada redibujado con un desfase negativo, así la animación no se reinicia.
   Solo en el mapa plano; no se pueden pulsar; se apagan con prefers-reduced-motion o con localStorage nx-fx=0. */
const FX_MS={rocket:7000,ufo:11000};let FX=null;
const FX_PORTS=[[28.5,-80.6],[25.99,-97.15],[5.24,-52.77],[45.96,63.3],[40.96,100.3],[34.7,-120.6],[13.72,80.23],[30.4,130.97],[19.6,110.95],[62.9,40.6]];   /* Cabo Cañaveral, Starbase, Kourou, Baikonur, Jiuquan, Vandenberg, Sriharikota, Tanegashima, Wenchang, Plesetsk */
const FX_UFO=[[37.24,-115.81],[33.39,-104.52],[25,-71],[-14.7,-75.1],[51.18,-1.83],[-25.34,131.04],[43.3,-5.8]];   /* Área 51, Roswell, Triángulo de las Bermudas, Nazca, Stonehenge, Uluru, Asturias */
const fxOn=()=>{try{return localStorage.getItem('nx-fx')!=='0'&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}catch(e){return true}};
const fxRnd=(a,b)=>a+Math.random()*(b-a);
function fxRedraw(){document.querySelectorAll('.lmap:not(.lmg)').forEach(lmDraw)}
function fxSpawn(kind,force){const m=document.querySelector('.lmap:not(.lmg)');if(!m)return false;let V;try{V=lmv(m.dataset.o)}catch(e){return false}
  const h=lmH(V.w),L=kind==='ufo'?FX_UFO:FX_PORTS,vis=force?L:L.filter(c=>{const p=px(c[0],c[1]);return p[0]>V.x+V.w*.06&&p[0]<V.x+V.w*.94&&p[1]>V.y+h*.25&&p[1]<V.y+h*.95});   /* solo desde sitios que se ven en pantalla */
  if(!vis.length)return false;const c=vis[Math.floor(Math.random()*vis.length)];
  FX={k:kind,t:Date.now(),c:c,a:fxRnd(8,28)*(Math.random()<.8?1:-1),s:[fxRnd(-26,26),fxRnd(-14,-4),fxRnd(-40,40),fxRnd(-18,6),fxRnd(-70,70),fxRnd(-30,-8)]};
  fxRedraw();setTimeout(fxRedraw,FX_MS[kind]+400);return true}
function fxSvg(){if(!FX)return '';const age=(Date.now()-FX.t)/1000,dur=FX_MS[FX.k]/1000;if(age>dur+.2){FX=null;return ''}
  const p=px(FX.c[0],FX.c[1]),dl='animation-delay:-'+age.toFixed(2)+'s';let o='';
  if(FX.k==='rocket'){const a=FX.a*Math.PI/180,D=34,dx=(Math.sin(a)*D).toFixed(2),dy=(-Math.cos(a)*D).toFixed(2);
    o='<g class="fxr" style="--dx:'+dx+';--dy:'+dy+';'+dl+'"><defs><linearGradient id="fxg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="'+dx+'" y2="'+dy+'"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".25" stop-color="#fde68a" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient></defs>'
     +'<circle r="2.2" class="fxp" style="'+dl+'"/>'
     +'<path d="M0 0L'+dx+' '+dy+'" pathLength="1" class="fxt" style="'+dl+'"/>'
     +'<g class="fxb" style="'+dl+'"><g transform="rotate('+FX.a.toFixed(1)+')"><path d="M0 2.6L-.8 5.6L.8 5.6Z" class="fxf"/><path d="M0-3.4C.9-2 1 0 1 2.6L-1 2.6C-1 0-.9-2 0-3.4Z" fill="#f8fafc"/><path d="M-1 1.2L-2 3.2L-1 2.6ZM1 1.2L2 3.2L1 2.6Z" fill="#94a3b8"/><circle cy="-.6" r=".38" fill="#38bdf8"/></g></g></g>'}
  else{const s=FX.s,v='--x1:'+s[0]+';--y1:'+s[1]+';--x2:'+s[2]+';--y2:'+s[3]+';--x3:'+s[4]+';--y3:'+s[5]+';';
    o='<g class="fxu" style="'+v+dl+'"><g class="fxbob"><path d="M-1.9 1L-7 13L7 13L1.9 1Z" class="fxbm" style="'+dl+'"/><ellipse rx="4.4" ry="1.25" fill="#cbd5e1" stroke="#64748b" stroke-width=".3"/><path d="M-2.1-.7A2.1 2.1 0 0 1 2.1-.7Z" fill="#7dd3fc" fill-opacity=".92"/><circle cx="-2.4" cy=".2" r=".38" class="fxl"/><circle cy=".45" r=".38" class="fxl l2"/><circle cx="2.4" cy=".2" r=".38" class="fxl l3"/></g></g>'}
  return '<g transform="translate('+p[0]+' '+p[1]+')" class="fx"><g class="ks">'+o+'</g></g>'}
setInterval(()=>{if(document.hidden||FX||!fxOn())return;const r=Math.random();if(r<.15)fxSpawn('rocket');else if(r<.2)fxSpawn('ufo')},20000);   /* cohete cada ~2 min, ovni cada ~7 min si hay mapa a la vista */
window.nxFx=fxSpawn;
