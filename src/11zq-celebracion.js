/* ===== Celebración al subir de rango =====
   Se recuerda en este navegador el último rango visto de cada piloto (localStorage «nx_rk_<ID>»). Al detectar uno mayor se abre una ventana con confeti
   y las dos hombreras (antes → ahora). La primera vez en un navegador solo se guarda (no se felicita por un rango antiguo) y no se evalúa hasta que
   los datos de la nube están cargados. Con «reducir animaciones» no hay confeti. */
const RKC=id=>'nx_rk_'+String(id).replace(/[^A-Za-z0-9_-]/g,'');
function rkCheck(){try{const p=S.session&&typeof me==='function'?me():null;if(!p||p.status!=='Active'||(CL.on&&!CL.loaded)||document.getElementById('rkcel'))return;
  const i=stats(p.id).rank.i;let o=null;try{o=localStorage.getItem(RKC(p.id))}catch(e){}const set=v=>{try{localStorage.setItem(RKC(p.id),String(v))}catch(e){}};
  if(o===null||!isFinite(+o)){set(i);return}const prev=+o;if(i>prev){set(i);rkShow(prev,i,p)}else if(i<prev)set(i)}catch(e){}}
function rkShow(prev,i,p){const s=stats(p.id),nx=s.rank.next,red=(()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}})(),
  C=['#7ED321','#FFD23F','#38BDF8','#FB7185','#FFFFFF','#FF9F1C'],cf=red?'':[...Array(70)].map((_,k)=>`<i style="--x:${(k*37)%100}%;--dx:${((k*53)%160)-80}px;--d:${((k*29)%24)/10}s;--t:${3+(k%5)*.5}s;--c:${C[k%6]};--r:${(k*47)%360}deg"></i>`).join(''),
  el=document.createElement('div');el.id='rkcel';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',t('Has subido de rango','You ranked up'));
  const nm=t(RANKS[i][0],RANKS[i][1]),pc=nx?Math.min(100,(s.h-s.rank.min)/(nx.min-s.rank.min)*100):100;
  el.innerHTML=`<div class="rkc-cf" aria-hidden="true">${cf}</div><div class="rkc-card"><span class="eyebrow">${t('¡ENHORABUENA!','CONGRATULATIONS!')}</span><h2>${t('Has subido a ','You are now ')}<span class="lime">${esc(nm)}</span></h2><p class="muted">${nd(s.h)} ${t('horas de vuelo','flight hours')}</p>
    <div class="rkc-rk"><span class="rkc-old">${epau(prev,96)}</span><b aria-hidden="true">→</b><span>${epau(i,96)}</span></div>
    <div class="bar"><i style="width:${pc}%"></i></div><p class="muted" style="font-size:.85rem">${nx?t('Siguiente: ','Next: ')+esc(nx.n)+' · '+t('te faltan ','you need ')+nd(Math.max(0,nx.min-s.h))+' h':t('Has alcanzado el rango máximo','You reached the top rank')}</p>
    <div class="rkc-b">${typeof A.cdl==='function'?`<button class="btn pri" data-a="cdl" type="button">${t('Descargar carné','Download card')}</button>`:''}<button class="btn" data-a="rkcx" type="button">${t('Cerrar','Close')}</button></div></div>`;
  document.body.appendChild(el);if(typeof sndPlay==='function')sndPlay('rank');const b=el.querySelector('[data-a=rkcx]');if(b)b.focus()}
Object.assign(A,{rkcx:()=>{const e=document.getElementById('rkcel');if(e)e.remove()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')A.rkcx()});
document.addEventListener('click',e=>{if(e.target&&e.target.id==='rkcel')A.rkcx()});
{const _r=render;render=function(){const r=_r.apply(this,arguments);try{rkCheck()}catch(e){}return r}}
