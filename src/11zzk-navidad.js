/* Decoración de Navidad (nieve, luces y mensaje). Se controla desde Staff › Configuración de la página (solo admin):
   S.brand.xmas = {mode:'auto'|'on'|'off', from, to, snow, lights, msg, text}. En «auto» se ve entre las dos fechas y desaparece sola.
   Sin cambios de esquema (S.brand ya se sincroniza). Respeta «reducir movimiento» (sin nieve) y se detiene con la pestaña oculta. */
const XM0={mode:'auto',from:'2026-12-24',to:'2027-01-06',snow:1,lights:1,msg:1,text:''};
const xmCfg=()=>Object.assign({},XM0,(S.brand&&S.brand.xmas)||{});
const xmActive=()=>{const c=xmCfg();if(window.__xmPrev&&Date.now()<window.__xmPrev)return true;if(c.mode==='on')return true;if(c.mode==='off')return false;const h=nwDay();return c.from<=h&&h<=c.to};
const xmText=()=>xmCfg().text||t('Felices fiestas, de parte de NEXORA AIR','Happy holidays from NEXORA AIR');
let xmRaf=0,xmFl=[],xmCv=null,xmHide=0;
function xmCss(){if(document.getElementById('xm-css'))return;const s=document.createElement('style');s.id='xm-css';s.textContent=
'#xm-lights{position:fixed;top:0;left:0;right:0;height:18px;pointer-events:none;z-index:70;background:radial-gradient(circle at 14px 8px,#ff5a4d 0 3.5px,transparent 4.5px),radial-gradient(circle at 42px 11px,#7ED321 0 3.5px,transparent 4.5px),radial-gradient(circle at 70px 8px,#ffd36b 0 3.5px,transparent 4.5px),radial-gradient(circle at 98px 11px,#6fc3ff 0 3.5px,transparent 4.5px);background-size:112px 18px;background-repeat:repeat-x;filter:drop-shadow(0 0 4px rgba(255,255,255,.4));animation:xmtw 1.5s ease-in-out infinite alternate}'+
'@keyframes xmtw{0%{opacity:1}100%{opacity:.4}}'+
'#xm-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:65}'+
'#xm-msg{position:fixed;bottom:16px;left:16px;z-index:60;display:flex;align-items:center;gap:10px;background:rgba(8,32,15,.94);border:1px solid #7ED321;color:#F4F6F8;border-radius:999px;padding:7px 8px 7px 16px;font-size:13px;box-shadow:0 6px 24px rgba(0,0,0,.45);max-width:calc(100vw - 24px);transition:opacity .6s}'+
'#xm-msg button{border:0;background:rgba(255,255,255,.14);color:inherit;width:22px;height:22px;border-radius:50%;cursor:pointer;font-size:14px;line-height:1;flex:none}'+
'@media(prefers-reduced-motion:reduce){#xm-lights{animation:none}}';document.head.appendChild(s)}
function xmSnow(on){
  if(!on){if(xmRaf)cancelAnimationFrame(xmRaf);xmRaf=0;if(xmCv){xmCv.remove();xmCv=null}return}
  if(xmCv)return;
  const cv=xmCv=document.createElement('canvas');cv.id='xm-snow';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);const cx=cv.getContext('2d');
  const fit=()=>{const d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);cx.setTransform(d,0,0,d,0,0)};fit();addEventListener('resize',fit);
  const n=Math.max(25,Math.min(70,Math.round(innerWidth/20)));xmFl=[];
  for(let i=0;i<n;i++)xmFl.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:1+Math.random()*2.6,v:.35+Math.random()*.9,p:Math.random()*6.3,s:.3+Math.random()*.6});
  const loop=()=>{if(!xmCv)return;xmRaf=requestAnimationFrame(loop);if(document.hidden)return;cx.clearRect(0,0,innerWidth,innerHeight);cx.fillStyle='rgba(255,255,255,.85)';
    xmFl.forEach(f=>{f.y+=f.v;f.p+=.02;f.x+=Math.sin(f.p)*f.s;if(f.y>innerHeight+4){f.y=-4;f.x=Math.random()*innerWidth}if(f.x>innerWidth+4)f.x=-4;if(f.x<-4)f.x=innerWidth+4;cx.beginPath();cx.arc(f.x,f.y,f.r,0,6.283);cx.fill()})};
  loop();
}
function xmApply(){
  try{
    const on=xmActive(),c=xmCfg(),still=document.getElementById('xm-lights'),
      red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!on){['xm-lights','xm-msg'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});xmSnow(false);return}
    xmCss();
    if(c.lights&&!still){const l=document.createElement('div');l.id='xm-lights';l.setAttribute('aria-hidden','true');document.body.appendChild(l)}
    if(!c.lights&&still)still.remove();
    xmSnow(!!c.snow&&!red);
    let m=document.getElementById('xm-msg');
    if(c.msg&&!sessionStorage.getItem('nx-xm-x')){
      if(!m){m=document.createElement('div');m.id='xm-msg';m.setAttribute('role','status');document.body.appendChild(m);
        m.addEventListener('click',e=>{if(e.target.closest('button')){try{sessionStorage.setItem('nx-xm-x','1')}catch(x){}m.remove()}});
        clearTimeout(xmHide);xmHide=setTimeout(()=>{const q=document.getElementById('xm-msg');if(q){q.style.opacity='0';setTimeout(()=>q.remove(),700)}},20000)}
      const h='🎄 <span>'+esc(xmText())+'</span><button type="button" aria-label="'+t('Cerrar','Close')+'">×</button>';if(m.innerHTML!==h)m.innerHTML=h;
    }else if(m)m.remove();
  }catch(e){}
}
/* Tarjeta en Staff › Configuración de la página (solo admin) */
const xmCard=()=>{const c=xmCfg(),on=xmActive(),o=(v,l)=>`<option value="${v}"${c.mode===v?' selected':''}>${l}</option>`,ck=(k,l)=>`<label class="full" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${k}" ${c[k]?'checked':''}> ${l}</label>`;
  return `<h2 class="rt-h">${t('Decoración de Navidad','Christmas decoration')}</h2><form data-f="xmas" class="card form pad"><p class="full muted">${t('Ahora mismo está','Right now it is')} <b>${on?t('ACTIVA','ON'):t('apagada','off')}</b>. ${t('En «Automática» se ve entre las dos fechas (inclusive) y desaparece sola.','In “Automatic” it shows between the two dates (inclusive) and turns itself off.')}</p>
  <label>${t('Estado','Status')}<select name="mode">${o('auto',t('Automática por fechas','Automatic by dates'))}${o('on',t('Encendida siempre','Always on'))}${o('off',t('Apagada','Off'))}</select></label>
  <label>${t('Desde','From')}<input type="date" name="from" value="${esc(c.from)}"></label><label>${t('Hasta (inclusive)','Until (inclusive)')}<input type="date" name="to" value="${esc(c.to)}"></label>
  ${ck('snow',t('Nieve','Snow'))}${ck('lights',t('Luces en la parte superior','Lights at the top'))}${ck('msg',t('Mensaje de felicitación','Greeting message'))}
  <label class="full">${t('Texto del mensaje (opcional)','Message text (optional)')}<input name="text" maxlength="90" value="${esc(c.text)}" placeholder="${esc(t('Felices fiestas, de parte de NEXORA AIR','Happy holidays from NEXORA AIR'))}"></label>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Guardar','Save')}</button>${btn(t('Vista previa (15 s)','Preview (15 s)'),'xmprev','','sm')}</div></form>`};
{const v=STF['s-marca'];if(v){const w=()=>v()+(isAdmin(me())?xmCard():'');STF['s-marca']=w;STF['s-config']=w}}
F.xmas=d=>{if(!isAdmin(me()))return;
  const o={mode:['auto','on','off'].includes(d.get('mode'))?d.get('mode'):'auto',from:d.get('from')||XM0.from,to:d.get('to')||XM0.to,snow:d.get('snow')?1:0,lights:d.get('lights')?1:0,msg:d.get('msg')?1:0,text:String(d.get('text')||'').trim().slice(0,90)};
  if(o.to<o.from){toast(t('La fecha final no puede ser anterior a la inicial.','The end date cannot be before the start date.'));return}
  S.brand=Object.assign({},S.brand,{xmas:o});try{sessionStorage.removeItem('nx-xm-x')}catch(e){}
  aud('Cambió la decoración de Navidad',o.mode+' · '+o.from+' → '+o.to);done(t('Decoración guardada','Decoration saved'))};
A.xmprev=()=>{window.__xmPrev=Date.now()+15000;try{sessionStorage.removeItem('nx-xm-x')}catch(e){}xmApply();setTimeout(xmApply,15300);toast(t('Vista previa durante 15 segundos','Preview for 15 seconds'))};
{const r0=render;render=function(){const r=r0.apply(this,arguments);try{xmApply()}catch(e){}return r}}
setInterval(xmApply,30000);setTimeout(xmApply,1500);
