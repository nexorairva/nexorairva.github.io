/* Inocentada del Día de los Santos Inocentes (28 de diciembre). Se controla desde Staff › Configuración de la página (solo admin):
   S.brand.fools = {mode:'auto'|'on'|'off', day, flip, plane, text}. En «auto» solo se ve el día indicado. Sin cambios de esquema (S.brand ya se sincroniza).
   Dos bromas visuales sin ninguna consecuencia: la web aparece del revés y un avión persigue el ratón. En cuanto el visitante hace clic (o pulsa una tecla)
   la broma se acaba y sale un aviso de que era una inocentada. Ese primer clic NO llega a la web (no se pulsa nada por error) y cada visitante la ve
   una sola vez ese día (localStorage). Respeta «reducir movimiento» (sin avión animado) y se corta sola a los 30 s. */
const INO0={mode:'auto',day:'2026-12-28',flip:1,plane:1,text:''};
const inoCfg=()=>Object.assign({},INO0,(S.brand&&S.brand.fools)||{});
const inoKey=c=>'nx-fools-'+c.day;
const inoDone=c=>{try{return !!localStorage.getItem(inoKey(c))}catch(e){return false}};
const inoActive=()=>{const c=inoCfg();if(window.__inoPrev&&Date.now()<window.__inoPrev)return true;if(c.mode==='off')return false;if(!S.session||!me())return false;   /* solo pilotos con sesión iniciada: la web pública y los visitantes no la ven */if(inoDone(c))return false;return c.mode==='on'||nwDay()===c.day};
const inoText=()=>inoCfg().text||t('Era una broma del Día de los Santos Inocentes. Todo funciona con normalidad. ¡Felices fiestas, de parte de NEXORA AIR!','It was a Holy Innocents’ Day prank. Everything works as normal. Happy holidays from NEXORA AIR!');
let inoN=0,inoOn=0,inoRaf=0,inoTimer=0,inoPl=null,inoX=0,inoY=0,inoPX=0,inoPY=0,inoAng=0,inoPrevMode=0;
function inoCss(){if(document.getElementById('ino-css'))return;const s=document.createElement('style');s.id='ino-css';s.textContent=
'html.ino-flip{transform:rotate(180deg);transform-origin:50% 50vh;overflow:hidden!important;height:100vh}html.ino-back{transition:transform .7s ease}'+
'#ino-plane{position:fixed;left:0;top:0;z-index:100000;pointer-events:none;font-size:34px;line-height:1;filter:drop-shadow(0 3px 4px rgba(0,0,0,.5));will-change:transform}'+
'#ino-tag{position:fixed;left:50%;bottom:14px;z-index:100000;pointer-events:none;background:rgba(244,246,248,.96);color:#0b1f14;border-radius:999px;padding:7px 16px;font-size:13px;font-weight:700;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.45);transform:translateX(-50%)}html.ino-flip #ino-tag{transform:translateX(-50%) rotate(180deg)}'+
'#ino-bub{position:fixed;z-index:100000;pointer-events:none;max-width:240px;background:#F4F6F8;color:#0b1f14;border-radius:14px;padding:9px 13px;font-size:14px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.45)}html.ino-flip #ino-bub{transform:rotate(180deg)}'+
'#ino-msg{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:16px}'+
'#ino-msg>div{background:#0b1f14;border:1px solid #7ED321;color:#F4F6F8;border-radius:18px;max-width:420px;padding:26px 24px;text-align:center;box-shadow:0 18px 60px rgba(0,0,0,.6)}'+
'#ino-msg h2{margin:0 0 10px;font-size:26px}#ino-msg p{margin:0 0 18px;line-height:1.5}#ino-msg button{border:0;background:#7ED321;color:#0b1f14;font-weight:700;border-radius:999px;padding:10px 22px;cursor:pointer;font-size:15px}';document.head.appendChild(s)}
function inoStop(){inoOn=0;inoN=0;{['ino-bub','ino-tag'].forEach(i=>{const b=document.getElementById(i);if(b)b.remove()})}if(inoRaf)cancelAnimationFrame(inoRaf);inoRaf=0;clearTimeout(inoTimer);inoTimer=0;
  document.removeEventListener('click',inoClick,true);document.removeEventListener('keydown',inoKeyEnd,true);document.removeEventListener('pointermove',inoMove,true);
  if(inoPl){inoPl.remove();inoPl=null}
  const h=document.documentElement;if(h.classList.contains('ino-flip')){h.classList.add('ino-back');h.classList.remove('ino-flip');setTimeout(()=>h.classList.remove('ino-back'),800)}}
function inoReveal(){inoStop();if(document.getElementById('ino-msg'))return;inoCss();
  const m=document.createElement('div');m.id='ino-msg';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
  m.innerHTML='<div><h2>'+t('¡Inocente, inocente! 🎭','Gotcha! 🎭')+'</h2><p>'+esc(inoText())+'</p><button type="button">'+t('Entendido','Got it')+'</button></div>';
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('button'))m.remove()});document.body.appendChild(m);setTimeout(()=>{try{m.querySelector('button').focus()}catch(e){}},50)}
function inoEnd(){const c=inoCfg();if(!window.__inoPrev||Date.now()>=window.__inoPrev){try{localStorage.setItem(inoKey(c),'1')}catch(e){}}window.__inoPrev=0;inoReveal()}
/* Hacen falta DOS clics (o teclas): el primero solo saca un globo de aviso y no llega a la web; el segundo termina la broma. */
function inoHit(){inoN++;if(inoN>=2)return inoEnd();
  let b=document.getElementById('ino-bub');if(!b){b=document.createElement('div');b.id='ino-bub';b.setAttribute('aria-hidden','true');document.body.appendChild(b)}
  b.textContent=t('¡Santos Inocentes! 😏 ¿Seguro que quieres pulsar ahí? Prueba otra vez…','Holy Innocents’ Day! 😏 Sure you want to click there? Try again…');b.style.left=Math.max(8,Math.min(innerWidth-250,inoX+20))+'px';b.style.top=Math.max(8,Math.min(innerHeight-70,inoY+40))+'px';
  clearTimeout(b._t);b._t=setTimeout(()=>b.remove(),2600)}
function inoClick(e){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();inoHit()}
function inoKeyEnd(e){if(e&&e.preventDefault)e.preventDefault();inoHit()}
/* con la web girada 180° (sobre el centro de la pantalla) las coordenadas del ratón se espejan: así el avión queda justo en el puntero */
function inoMove(e){const f=document.documentElement.classList.contains('ino-flip');inoX=f?innerWidth-e.clientX:e.clientX;inoY=f?innerHeight-e.clientY:e.clientY}
function inoLoop(){if(!inoOn)return;inoRaf=requestAnimationFrame(inoLoop);if(!inoPl)return;
  inoPX+=(inoX-inoPX)*.12;inoPY+=(inoY-inoPY)*.12;const dx=inoX-inoPX,dy=inoY-inoPY;if(Math.abs(dx)+Math.abs(dy)>3)inoAng=Math.atan2(dy,dx)*180/Math.PI+45;
  inoPl.style.transform='translate('+(inoPX+14)+'px,'+(inoPY+14)+'px) rotate('+inoAng+'deg)'}
function inoApply(){
  try{
    if(document.getElementById('ino-msg'))return;
    const want=inoOn||inoActive();
    if(!want){if(inoOn)inoStop();return}
    if(inoOn)return;
    const c=inoCfg(),red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    inoCss();inoOn=1;if(!window.__inoPrev||Date.now()>=window.__inoPrev){try{localStorage.setItem(inoKey(c),'1')}catch(e){}}   /* se marca como vista al empezar: si recarga, no se repite */
    inoX=inoPX=innerWidth/2;inoY=inoPY=innerHeight/2;
    if(c.flip)document.documentElement.classList.add('ino-flip');
    if(c.plane){inoPl=document.createElement('div');inoPl.id='ino-plane';inoPl.setAttribute('aria-hidden','true');inoPl.textContent='✈️';document.body.appendChild(inoPl);document.addEventListener('pointermove',inoMove,true);if(!red)inoLoop();else{inoPl.style.transform='translate(20px,20px)'}}
    {const g=document.createElement('div');g.id='ino-tag';g.setAttribute('aria-hidden','true');g.textContent=t('🎭 28 de diciembre · Día de los Santos Inocentes','🎭 December 28 · Holy Innocents’ Day');document.body.appendChild(g)}
    document.addEventListener('click',inoClick,true);document.addEventListener('keydown',inoKeyEnd,true);
    clearTimeout(inoTimer);inoTimer=setTimeout(inoEnd,30000);
  }catch(e){}
}
/* Tarjeta en Staff › Configuración de la página (solo admin) */
const inoCard=()=>{const c=inoCfg(),on=inoActive(),o=(v,l)=>`<option value="${v}"${c.mode===v?' selected':''}>${l}</option>`,ck=(k,l)=>`<label class="full" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${k}" ${c[k]?'checked':''}> ${l}</label>`;
  return card(t('Inocentada (Santos Inocentes)','Prank (Holy Innocents’ Day)'),`<form data-f="fools" class="form pad"><p class="full muted">${t('Ahora mismo está','Right now it is')} <b>${on?t('ACTIVA','ON'):t('apagada','off')}</b>. ${t('En «Automática» solo se ve el día indicado. Cada visitante la ve una vez: el primer clic o tecla solo saca un globo («¿Seguro?») y el segundo la termina con un aviso de que era una broma. Esos clics no pulsan nada en la web.','In “Automatic” it only shows on the chosen day. Each visitor sees it once: the first click or key press only shows a bubble (“Sure?”) and the second ends it with a notice that it was a prank. Those clicks do not press anything on the site.')}</p>
  <label>${t('Estado','Status')}<select name="mode">${o('auto',t('Automática (solo ese día)','Automatic (that day only)'))}${o('on',t('Encendida siempre','Always on'))}${o('off',t('Apagada','Off'))}</select></label>
  <label>${t('Día','Day')}<input type="date" name="day" value="${esc(c.day)}"></label>
  ${ck('flip',t('La web aparece del revés','The site appears upside down'))}${ck('plane',t('Un avión persigue el ratón','A plane chases the mouse'))}
  <label class="full">${t('Texto del aviso final (opcional)','Final notice text (optional)')}<input name="text" maxlength="160" value="${esc(c.text)}" placeholder="${esc(t('Era una broma del Día de los Santos Inocentes. Todo funciona con normalidad.','It was a Holy Innocents’ Day prank. Everything works as normal.'))}"></label>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Guardar','Save')}</button>${btn(t('Vista previa (2 clics para terminar)','Preview (2 clicks to end)'),'inoprev','','sm')}${btn(t('Reiniciar en este navegador','Reset on this browser'),'inoreset','','sm')}</div></form>`)};
for(const k of ['s-marca','s-config']){const v=STF[k];if(v)STF[k]=()=>v()+(isAdmin(me())?inoCard():'')}
F.fools=d=>{if(!isAdmin(me()))return;
  const o={mode:['auto','on','off'].includes(d.get('mode'))?d.get('mode'):'auto',day:d.get('day')||INO0.day,flip:d.get('flip')?1:0,plane:d.get('plane')?1:0,text:String(d.get('text')||'').trim().slice(0,160)};
  if(!o.flip&&!o.plane){toast(t('Marca al menos una broma.','Select at least one prank.'));return}
  S.brand=Object.assign({},S.brand,{fools:o});aud('Cambió la inocentada',o.mode+' · '+o.day);done(t('Inocentada guardada','Prank saved'))};
Object.assign(A,{
  inoprev:()=>{window.__inoPrev=Date.now()+60000;inoStop();inoApply();toast(t('Vista previa: haz clic dos veces para terminar','Preview: click twice to end'))},
  inoreset:()=>{const c=inoCfg();try{localStorage.removeItem(inoKey(c))}catch(e){}toast(t('Listo en este navegador. Los demás visitantes que ya la vieron no la repiten, salvo que cambies el día.','Done on this browser. Visitors who already saw it will not see it again unless you change the day.'))}});
{const r0=render;render=function(){const r=r0.apply(this,arguments);try{inoApply()}catch(e){}return r}}
setInterval(inoApply,30000);setTimeout(inoApply,1500);
