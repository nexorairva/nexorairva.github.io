/* Decoración de Navidad (nieve, luces y mensaje). Se controla desde Staff › Configuración de la página (solo admin):
   S.brand.xmas = {mode:'auto'|'on'|'off', from, to, snow, lights, msg, text}. En «auto» se ve entre las dos fechas y desaparece sola.
   Sin cambios de esquema (S.brand ya se sincroniza). Respeta «reducir movimiento» (sin nieve) y se detiene con la pestaña oculta. */
const XM0={mode:'auto',from:'2026-12-24',to:'2027-01-06',snow:1,lights:1,msg:1,text:'',snowT:'mix',santa:1,sf:'2026-12-24',st:'2026-12-25',kings:1,kf:'2027-01-05',kt:'2027-01-06',deco:1,man:1,carol:0,vol:40};
const xmCfg=()=>Object.assign({},XM0,(S.brand&&S.brand.xmas)||{});
const xmActive=()=>{const c=xmCfg();if(window.__xmPrev&&Date.now()<window.__xmPrev)return true;if(c.mode==='on')return true;if(c.mode==='off')return false;const h=nwDay();return c.from<=h&&h<=c.to};
const xmText=()=>xmCfg().text||t('Felices fiestas, de parte de NEXORA AIR','Happy holidays from NEXORA AIR');
let xmRaf=0,xmFl=[],xmCv=null,xmHide=0;
const xmBulb=(x,y,c,n)=>'<radialGradient id="g'+n+'"><stop offset="0" stop-color="'+c+'" stop-opacity=".6"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient><circle cx="'+x+'" cy="'+(y+9)+'" r="13" fill="url(#g'+n+')"/><rect x="'+(x-2.4)+'" y="'+(y-1)+'" width="4.8" height="4.4" rx="1" fill="#2b2b2b"/><ellipse cx="'+x+'" cy="'+(y+9)+'" rx="4.6" ry="6.4" fill="'+c+'"/><ellipse cx="'+(x-1.5)+'" cy="'+(y+6.4)+'" rx="1.3" ry="2.2" fill="#fff" fill-opacity=".6"/>';
const xmSvg=b=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="32" viewBox="0 0 128 32">'+b+'</svg>')+'")';
function xmLightsSet(el){
  const W='<path d="M-2,4 Q64,17 130,4" fill="none" stroke="#0f4a26" stroke-width="3.6"/><path d="M-2,4 Q64,17 130,4" fill="none" stroke="#49b86a" stroke-width="1.5" stroke-dasharray="2 2.6"/><circle cx="64" cy="10.6" r="2.3" fill="#ff4d3d"/><circle cx="62" cy="10.3" r="1.6" fill="#ff7a6e"/><circle cx="66" cy="10.3" r="1.6" fill="#ff7a6e"/>';
  el.style.setProperty('--xw',xmSvg(W));
  el.style.setProperty('--xa',xmSvg(xmBulb(18,6,'#ff4d3d',1)+xmBulb(82,10,'#ffd36b',2)));
  el.style.setProperty('--xb',xmSvg(xmBulb(46,9,'#7ED321',3)+xmBulb(110,6,'#5ec8ff',4)));
  el.innerHTML='<i class="w"></i><i class="a"></i><i class="b"></i>';
}
function xmCss(){if(document.getElementById('xm-css'))return;const s=document.createElement('style');s.id='xm-css';s.textContent=
'#xm-lights{position:fixed;top:0;left:0;right:0;height:32px;pointer-events:none;z-index:70;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}#xm-lights i{position:absolute;inset:0;background-repeat:repeat-x;background-size:128px 32px}#xm-lights .w{background-image:var(--xw)}#xm-lights .a{background-image:var(--xa);animation:xmtw 1.3s steps(1,end) infinite}#xm-lights .b{background-image:var(--xb);animation:xmtw 1.3s steps(1,end) infinite;animation-delay:-.65s}'+
'@keyframes xmtw{0%{opacity:1}50%{opacity:.25}100%{opacity:1}}'+
'#xm-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:65}'+
'#xm-msg{position:fixed;bottom:16px;left:16px;z-index:60;display:flex;align-items:center;gap:10px;background:rgba(8,32,15,.94);border:1px solid #7ED321;color:#F4F6F8;border-radius:999px;padding:7px 8px 7px 16px;font-size:13px;box-shadow:0 6px 24px rgba(0,0,0,.45);max-width:calc(100vw - 24px);transition:opacity .6s}'+
'#xm-msg button{border:0;background:rgba(255,255,255,.14);color:inherit;width:22px;height:22px;border-radius:50%;cursor:pointer;font-size:14px;line-height:1;flex:none}'+
'@media(prefers-reduced-motion:reduce){#xm-lights .a,#xm-lights .b{animation:none}}';document.head.appendChild(s)}
let xmST='';
function xmSnow(on,ty){
  if(!on){if(xmRaf)cancelAnimationFrame(xmRaf);xmRaf=0;if(xmCv){xmCv.remove();xmCv=null}xmST='';return}
  ty=ty==='simple'?'simple':'mix';
  if(xmCv&&xmST===ty)return;
  if(xmCv){if(xmRaf)cancelAnimationFrame(xmRaf);xmRaf=0;xmCv.remove();xmCv=null}
  xmST=ty;
  const cv=xmCv=document.createElement('canvas');cv.id='xm-snow';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);const cx=cv.getContext('2d');
  const fit=()=>{const d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);cx.setTransform(d,0,0,d,0,0)};fit();addEventListener('resize',fit);
  const n=Math.max(25,Math.min(70,Math.round(innerWidth/20)));xmFl=[];
  for(let i=0;i<n;i++){const q=Math.random(),k=ty==='simple'||q<.6?0:q<.9?1:2;xmFl.push({k,x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:k?(k===1?5+Math.random()*6:5+Math.random()*4):1+Math.random()*2.6,v:(k?.3:.35)+Math.random()*.8,p:Math.random()*6.3,s:.3+Math.random()*.6,a:Math.random()*6.3,w:(Math.random()-.5)*.02})}
  const loop=()=>{if(!xmCv)return;xmRaf=requestAnimationFrame(loop);if(document.hidden)return;cx.clearRect(0,0,innerWidth,innerHeight);cx.fillStyle='rgba(255,255,255,.85)';
    xmFl.forEach(f=>{f.y+=f.v;f.p+=.02;f.x+=Math.sin(f.p)*f.s;if(f.y>innerHeight+4){f.y=-4;f.x=Math.random()*innerWidth}if(f.x>innerWidth+4)f.x=-4;if(f.x<-4)f.x=innerWidth+4;if(!f.k){cx.fillStyle='rgba(255,255,255,.85)';cx.beginPath();cx.arc(f.x,f.y,f.r,0,6.283);cx.fill();return}f.a+=f.w;cx.save();cx.translate(f.x,f.y);cx.rotate(f.a);if(f.k===1){cx.strokeStyle='rgba(235,247,255,.92)';cx.lineWidth=Math.max(1,f.r/6);cx.lineCap='round';cx.scale(f.r/10,f.r/10);cx.beginPath();for(let i=0;i<6;i++){cx.rotate(1.0472);cx.moveTo(0,-2);cx.lineTo(0,-10);cx.moveTo(0,-6);cx.lineTo(-3.2,-9);cx.moveTo(0,-6);cx.lineTo(3.2,-9)}cx.stroke()}else{cx.fillStyle='rgba(255,214,110,.95)';cx.shadowColor='rgba(255,214,110,.8)';cx.shadowBlur=6;const R=f.r;cx.beginPath();cx.moveTo(0,-R);cx.lineTo(R*.25,-R*.25);cx.lineTo(R,0);cx.lineTo(R*.25,R*.25);cx.lineTo(0,R);cx.lineTo(-R*.25,R*.25);cx.lineTo(-R,0);cx.lineTo(-R*.25,-R*.25);cx.closePath();cx.fill()}cx.restore()})};
  loop();
}
function xmApply(){
  try{
    const on=xmActive(),c=xmCfg(),still=document.getElementById('xm-lights'),
      red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!on){['xm-lights','xm-msg'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});xmSnow(false);return}
    xmCss();
    if(c.lights&&!still){const l=document.createElement('div');l.id='xm-lights';l.setAttribute('aria-hidden','true');xmLightsSet(l);document.body.appendChild(l)}
    if(!c.lights&&still)still.remove();
    xmSnow(!!c.snow&&!red,c.snowT);
    let m=document.getElementById('xm-msg');
    if(c.msg&&!sessionStorage.getItem('nx-xm-x')){
      if(!m){m=document.createElement('div');m.id='xm-msg';m.setAttribute('role','status');document.body.appendChild(m);
        m.addEventListener('click',e=>{if(e.target.closest('button')){try{sessionStorage.setItem('nx-xm-x','1')}catch(x){}m.remove()}});
        clearTimeout(xmHide);xmHide=setTimeout(()=>{const q=document.getElementById('xm-msg');if(q){try{sessionStorage.setItem('nx-xm-x','1')}catch(x){}q.style.opacity='0';setTimeout(()=>q.remove(),700)}},30000)}
      const h='<b class="xmi">🎄</b><span>'+esc(xmText())+'</span><b class="xmi">✨</b><button type="button" aria-label="'+t('Cerrar','Close')+'">×</button>';if(m.innerHTML!==h)m.innerHTML=h;
    }else if(m)m.remove();
  }catch(e){}
}
/* Tarjeta en Staff › Configuración de la página (solo admin) */
const xmCard=()=>{const c=xmCfg(),on=xmActive(),o=(v,l)=>`<option value="${v}"${c.mode===v?' selected':''}>${l}</option>`,ck=(k,l)=>`<label class="full" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${k}" ${c[k]?'checked':''}> ${l}</label>`;
  return `<h2 class="rt-h">${t('Decoración de Navidad','Christmas decoration')}</h2><form data-f="xmas" class="card form pad"><p class="full muted">${t('Ahora mismo está','Right now it is')} <b>${on?t('ACTIVA','ON'):t('apagada','off')}</b>. ${t('En «Automática» se ve entre las dos fechas (inclusive) y desaparece sola.','In “Automatic” it shows between the two dates (inclusive) and turns itself off.')}</p>
  <label>${t('Estado','Status')}<select name="mode">${o('auto',t('Automática por fechas','Automatic by dates'))}${o('on',t('Encendida siempre','Always on'))}${o('off',t('Apagada','Off'))}</select></label>
  <label>${t('Desde','From')}<input type="date" name="from" value="${esc(c.from)}"></label><label>${t('Hasta (inclusive)','Until (inclusive)')}<input type="date" name="to" value="${esc(c.to)}"></label>
  ${ck('snow',t('Nieve','Snow'))}${ck('lights',t('Luces arriba y guirnaldas laterales','Lights on top and side garlands'))}${ck('msg',t('Mensaje de felicitación','Greeting message'))}
  <label>${t('Tipo de nieve','Snow type')}<select name="snowT"><option value="mix" ${c.snowT!=='simple'?'selected':''}>${t('Mixta: redondos, cristales y estrellas doradas','Mixed: dots, crystals and gold stars')}</option><option value="simple" ${c.snowT==='simple'?'selected':''}>${t('Sencilla: solo redondos','Simple: dots only')}</option></select></label>
  ${ck('deco',t('Adornos y nieve en las pestañas','Ornaments and snow on the tabs'))}${ck('man',t('Muñeco de nieve','Snowman'))}
  ${ck('carol',t('Villancicos (suenan tras el primer clic del visitante)','Carols (play after the visitor\'s first click)'))}<label>${t('Volumen','Volume')} <input type="range" name="vol" min="5" max="100" value="${+c.vol||40}"></label>
  ${ck('santa',t('Papá Noel volando por el mapa','Santa flying over the map'))}<label>${t('Papá Noel desde','Santa from')}<input type="date" name="sf" value="${esc(c.sf)}"></label><label>${t('hasta (inclusive)','until (inclusive)')}<input type="date" name="st" value="${esc(c.st)}"></label>
  ${ck('kings',t('Reyes Magos cruzando el mapa','Three Kings crossing the map'))}<label>${t('Reyes desde','Kings from')}<input type="date" name="kf" value="${esc(c.kf)}"></label><label>${t('hasta (inclusive)','until (inclusive)')}<input type="date" name="kt" value="${esc(c.kt)}"></label>
  <label class="full">${t('Texto del mensaje (opcional)','Message text (optional)')}<input name="text" maxlength="90" value="${esc(c.text)}" placeholder="${esc(t('Felices fiestas, de parte de NEXORA AIR','Happy holidays from NEXORA AIR'))}"></label>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Guardar','Save')}</button>${btn(t('Vista previa (15 s)','Preview (15 s)'),'xmprev','','sm')}</div></form>`};
{const v=STF['s-marca'];if(v){const w=()=>v()+(isAdmin(me())?xmCard():'');STF['s-marca']=w;STF['s-config']=w}}
F.xmas=d=>{if(!isAdmin(me()))return;
  const o={mode:['auto','on','off'].includes(d.get('mode'))?d.get('mode'):'auto',from:d.get('from')||XM0.from,to:d.get('to')||XM0.to,snow:d.get('snow')?1:0,snowT:d.get('snowT')==='simple'?'simple':'mix',lights:d.get('lights')?1:0,msg:d.get('msg')?1:0,text:String(d.get('text')||'').trim().slice(0,90),deco:d.get('deco')?1:0,man:d.get('man')?1:0,carol:d.get('carol')?1:0,vol:Math.max(5,Math.min(100,+d.get('vol')||40)),santa:d.get('santa')?1:0,sf:d.get('sf')||XM0.sf,st:d.get('st')||XM0.st,kings:d.get('kings')?1:0,kf:d.get('kf')||XM0.kf,kt:d.get('kt')||XM0.kt};
  if(o.to<o.from||o.st<o.sf||o.kt<o.kf){toast(t('La fecha final no puede ser anterior a la inicial.','The end date cannot be before the start date.'));return}
  S.brand=Object.assign({},S.brand,{xmas:o});try{sessionStorage.removeItem('nx-xm-x')}catch(e){}
  aud('Cambió la decoración de Navidad',o.mode+' · '+o.from+' → '+o.to);done(t('Decoración guardada','Decoration saved'))};
A.xmprev=()=>{window.__xmPrev=Date.now()+15000;try{sessionStorage.removeItem('nx-xm-x')}catch(e){}xmApply();setTimeout(xmApply,15300);toast(t('Vista previa durante 15 segundos','Preview for 15 seconds'))};
{const r0=render;render=function(){const r=r0.apply(this,arguments);try{xmApply()}catch(e){}return r}}
setInterval(xmApply,30000);setTimeout(xmApply,1500);
