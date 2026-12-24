/* Navidad (extra): adornos y nieve sobre las pestañas, muñeco de nieve y villancicos sintetizados (Web Audio, sin archivos).
   Se activan/desactivan en la misma tarjeta de Staff (S.brand.xmas: deco, man, carol, vol). Los villancicos son melodías tradicionales
   de dominio público (Jingle Bells, We Wish You a Merry Christmas, Noche de paz) y solo suenan tras el primer clic/toque/tecla del visitante,
   porque los navegadores no permiten audio automático. Icono 🔊/🔇 para silenciar (se recuerda en este navegador). */
const XMD_CSS='.xm-d .nav a,.xm-d .tabs a,.xm-d .seg>*{position:relative}'+
'.xm-d .nav a::before,.xm-d .tabs a::before,.xm-d .seg>*::before{content:"";position:absolute;left:12%;right:12%;top:0;height:7px;pointer-events:none;border-radius:0 0 9px 9px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4));background:radial-gradient(circle at 10% 0,#fff 0 3.2px,transparent 3.7px),radial-gradient(circle at 38% 0,#fff 0 4.4px,transparent 4.9px),radial-gradient(circle at 66% 0,#fff 0 3.4px,transparent 3.9px),radial-gradient(circle at 92% 0,#fff 0 3.8px,transparent 4.3px),linear-gradient(#fff,#fff) top/100% 2.5px no-repeat}'+
'.xm-d .nav a::after,.xm-d .tabs a::after,.xm-d .seg>*::after{content:"";position:absolute;top:5px;right:4px;width:7px;height:7px;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 35% 30%,#fff9 0 1.2px,transparent 1.6px),#e8372c;box-shadow:0 0 5px #e8372c99}'+
'.xm-d .nav a:nth-child(3n+2)::after,.xm-d .tabs a:nth-child(3n+2)::after,.xm-d .seg>:nth-child(3n+2)::after{background:radial-gradient(circle at 35% 30%,#fff9 0 1.2px,transparent 1.6px),#f2c14e;box-shadow:0 0 5px #f2c14e99}'+
'.xm-d .nav a:nth-child(3n)::after,.xm-d .tabs a:nth-child(3n)::after,.xm-d .seg>:nth-child(3n)::after{background:radial-gradient(circle at 35% 30%,#fff9 0 1.2px,transparent 1.6px),#3fb5ff;box-shadow:0 0 5px #3fb5ff99}'+
'.xm-d .card{position:relative}.xm-d .card::before,.xm-d .accl::before{content:"";position:absolute;left:16px;right:16px;top:0;height:11px;z-index:3;pointer-events:none;border-radius:0 0 14px 14px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.4));background:radial-gradient(circle at 5% 0,#fff 0 5px,transparent 5.5px),radial-gradient(circle at 17% 0,#fff 0 8px,transparent 8.5px),radial-gradient(circle at 34% 0,#fff 0 5.5px,transparent 6px),radial-gradient(circle at 52% 0,#fff 0 8.5px,transparent 9px),radial-gradient(circle at 68% 0,#fff 0 5px,transparent 5.5px),radial-gradient(circle at 83% 0,#fff 0 7.5px,transparent 8px),radial-gradient(circle at 96% 0,#fff 0 5px,transparent 5.5px),linear-gradient(#fff,#fff) top/100% 3.5px no-repeat}'+
'#xm-man{position:fixed;right:10px;bottom:0;width:84px;z-index:55;pointer-events:none;filter:drop-shadow(0 3px 5px rgba(0,0,0,.45));transform-origin:50% 100%;animation:xmman 4s ease-in-out infinite}@keyframes xmman{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg)}}'+
'@media(max-width:700px){#xm-man{width:58px}}@media(prefers-reduced-motion:reduce){#xm-man{animation:none}}'+
'#xm-snd{position:fixed;right:104px;bottom:14px;z-index:60;width:34px;height:34px;border-radius:50%;border:1px solid #7ED321;background:rgba(8,32,15,.94);color:#fff;font-size:16px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}#xm-snd.off{opacity:.6}';
const XMM_CSS='#xm-msg{bottom:20px;left:20px;gap:14px;max-width:min(470px,calc(100vw - 28px));padding:16px 18px 16px 20px;border-radius:22px;border:2px solid #f2c14e;background:radial-gradient(circle at 12% 0,rgba(255,255,255,.18),transparent 45%),linear-gradient(135deg,#8c1a14 0%,#5a1410 38%,#0e4a27 100%);font-size:21px;font-weight:700;line-height:1.25;letter-spacing:.2px;color:#fff;text-shadow:0 2px 4px rgba(0,0,0,.45);box-shadow:0 0 0 3px rgba(242,193,78,.25),0 12px 34px rgba(0,0,0,.55),0 0 34px rgba(242,193,78,.28);animation:xmpop .7s cubic-bezier(.2,1.4,.4,1) both;overflow:hidden}'+
'#xm-msg::before{content:"";position:absolute;left:14px;right:14px;top:0;height:9px;pointer-events:none;border-radius:0 0 12px 12px;background:radial-gradient(circle at 8% 0,#fff 0 5px,transparent 5.5px),radial-gradient(circle at 30% 0,#fff 0 7px,transparent 7.5px),radial-gradient(circle at 55% 0,#fff 0 5px,transparent 5.5px),radial-gradient(circle at 78% 0,#fff 0 7px,transparent 7.5px),radial-gradient(circle at 96% 0,#fff 0 4.5px,transparent 5px),linear-gradient(#fff,#fff) top/100% 3px no-repeat}'+
'#xm-msg span{background:linear-gradient(180deg,#fff,#ffe9a8);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5));margin-top:4px}'+
'#xm-msg .xmi{font-size:34px;line-height:1;flex:none;margin-top:4px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.4))}'+
'#xm-msg button{width:26px;height:26px;font-size:17px;align-self:flex-start;margin-top:2px}'+
'@keyframes xmpop{from{opacity:0;transform:translateY(24px) scale(.9)}to{opacity:1;transform:none}}'+
'@media(max-width:700px){#xm-msg{font-size:17px;padding:14px 14px 14px 16px;bottom:12px;left:12px}#xm-msg .xmi{font-size:26px}}@media(prefers-reduced-motion:reduce){#xm-msg{animation:none}}';

/* ---- nieve más real (perfil irregular con volumen) y guirnaldas laterales ---- */
const XMSNOW=(()=>{const d='M0,0 H160 V6 Q150,6 146,9 Q142,14 136,10 Q130,6 120,7 Q112,8 108,12 Q105,16 99,12 Q94,8 84,7 Q72,6 66,9 Q62,12 56,9 Q50,5 40,7 Q32,9 28,13 Q25,16 20,12 Q15,8 8,7 Q4,6 0,6 Z';
  const sv='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="17" viewBox="0 0 160 17"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f1f7fd"/><stop offset="1" stop-color="#c9daee"/></linearGradient></defs><path transform="translate(0 1.6)" d="'+d+'" fill="#8fa9c6" fill-opacity=".55"/><path d="'+d+'" fill="url(#a)"/><path d="M6,1.2 H60 M84,1.4 H140" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/><circle cx="30" cy="4" r=".9" fill="#dff0ff"/><circle cx="104" cy="3.4" r=".8" fill="#dff0ff"/></svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(sv)+'")'})();
const XMS_CSS='.xm-d .nav a::before,.xm-d .tabs a::before,.xm-d .seg>*::before{left:3px;right:3px;height:9px;border-radius:0;filter:drop-shadow(0 1px 1px rgba(0,0,0,.35));background:'+XMSNOW+' repeat-x left top/72px 8px}'+
'.xm-d .card::before,.xm-d .accl::before{left:8px;right:8px;height:17px;border-radius:0;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35));background:'+XMSNOW+' repeat-x left top/160px 17px}'+
'#xm-gl,#xm-gr{position:fixed;top:30px;bottom:0;width:32px;z-index:69;pointer-events:none;filter:drop-shadow(2px 0 3px rgba(0,0,0,.5))}#xm-gl{left:0}#xm-gr{right:0;transform:scaleX(-1)}'+
'#xm-gl i,#xm-gr i{position:absolute;inset:0;background-repeat:repeat-y;background-size:32px 128px}#xm-gl .w,#xm-gr .w{background-image:var(--yw)}#xm-gl .a,#xm-gr .a{background-image:var(--ya);animation:xmtw 1.3s steps(1,end) infinite}#xm-gl .b,#xm-gr .b{background-image:var(--yb);animation:xmtw 1.3s steps(1,end) infinite;animation-delay:-.65s}'+
'@media(max-width:1000px){#xm-gl,#xm-gr{display:none}}@media(prefers-reduced-motion:reduce){#xm-gl .a,#xm-gl .b,#xm-gr .a,#xm-gr .b{animation:none}}';
const xmBulbV=(y,c,n)=>{const t=(y+2)/132,x=4+36*t*(1-t);return'<radialGradient id="v'+n+'"><stop offset="0" stop-color="'+c+'" stop-opacity=".6"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient><circle cx="'+(x+10)+'" cy="'+y+'" r="13" fill="url(#v'+n+')"/><rect x="'+(x-1)+'" y="'+(y-2.4)+'" width="4.4" height="4.8" rx="1" fill="#2b2b2b"/><ellipse cx="'+(x+9)+'" cy="'+y+'" rx="6.4" ry="4.6" fill="'+c+'"/><ellipse cx="'+(x+6.5)+'" cy="'+(y-1.6)+'" rx="2.2" ry="1.2" fill="#fff" fill-opacity=".6"/>'};
const xmSvgV=b=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="128" viewBox="0 0 32 128">'+b+'</svg>')+'")';
function xmLatSet(el){
  const W='<path d="M4,-2 Q22,64 4,130" fill="none" stroke="#0f4a26" stroke-width="3.6"/><path d="M4,-2 Q22,64 4,130" fill="none" stroke="#49b86a" stroke-width="1.5" stroke-dasharray="2 2.6"/>';
  el.style.setProperty('--yw',xmSvgV(W));
  el.style.setProperty('--ya',xmSvgV(xmBulbV(22,'#ff4d3d',1)+xmBulbV(86,'#ffd36b',2)));
  el.style.setProperty('--yb',xmSvgV(xmBulbV(54,'#7ED321',3)+xmBulbV(118,'#5ec8ff',4)));
  el.innerHTML='<i class="w"></i><i class="a"></i><i class="b"></i>'}
const XMD_MAN='<svg id="xm-man" viewBox="0 0 84 112" aria-hidden="true"><g stroke="#8a5a3a" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M18,66 L3,54 M3,54 L1,47 M3,54 L-2,53"/><path d="M66,66 L80,56 M80,56 L83,49 M80,56 L84,57"/></g>'+
'<ellipse cx="42" cy="95" rx="25" ry="17" fill="#fff" stroke="#c9d6e2" stroke-width="1.5"/><circle cx="42" cy="66" r="19" fill="#fff" stroke="#c9d6e2" stroke-width="1.5"/><circle cx="42" cy="39" r="15" fill="#fff" stroke="#c9d6e2" stroke-width="1.5"/>'+
'<circle cx="42" cy="73" r="2.2" fill="#222"/><circle cx="42" cy="84" r="2.2" fill="#222"/><circle cx="42" cy="96" r="2.2" fill="#222"/><circle cx="37" cy="36" r="2" fill="#222"/><circle cx="47" cy="36" r="2" fill="#222"/><path d="M42,40 L55,43 L42,45 Z" fill="#f08a24"/>'+
'<path d="M36,46 Q42,50 48,46" stroke="#222" stroke-width="1.4" fill="none" stroke-dasharray="1.6 2.4"/>'+
'<path d="M24,52 Q42,64 60,52 L60,58 Q42,70 24,58 Z" fill="#d8332a"/><path d="M52,60 L56,76 L63,74 L58,58 Z" fill="#b82820"/>'+
'<rect x="29" y="22" width="26" height="4" rx="2" fill="#1c1c1c"/><rect x="33" y="7" width="18" height="17" rx="2" fill="#1c1c1c"/><rect x="33" y="17" width="18" height="4" fill="#d8332a"/>'+
'<path d="M10,111 Q42,100 74,111 Z" fill="#fff"/></svg>';
/* ---- villancicos ---- */
const XMN={C4:261.63,D4:293.66,E4:329.63,F4:349.23,Fs4:369.99,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46,Fs5:739.99};
const XMS=[
 /* Jingle Bells (estribillo) — notas «nota:duración» en corcheas */
 {u:.19,n:'E4:2 E4:2 E4:4 E4:2 E4:2 E4:4 E4:2 G4:2 C4:3 D4:1 E4:8 F4:2 F4:2 F4:3 F4:1 F4:2 E4:2 E4:2 E4:1 E4:1 E4:2 D4:2 D4:2 E4:2 D4:4 G4:4'},
 /* We Wish You a Merry Christmas */
 {u:.2,n:'D4:2 G4:2 G4:1 A4:1 G4:1 Fs4:1 E4:2 E4:2 E4:2 A4:2 A4:1 B4:1 A4:1 G4:1 Fs4:2 D4:2 D4:2 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 E4:2 D4:1 D4:1 E4:2 A4:2 Fs4:2 G4:6'},
 /* Noche de paz / Silent Night */
 {u:.3,n:'G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:2 G4:2 E4:2 G4:3 F4:1 D4:2 C4:9'}];
let xmAC=null,xmSG=null,xmEnd=0,xmPoll=0,xmSong=0,xmArmed=false;
const xmMuted=()=>{try{return localStorage.getItem('nx-xm-mute')==='1'}catch(e){return false}};
function xmBell(dst,f,t0,dur,g){const o=xmAC.createOscillator(),o2=xmAC.createOscillator(),e=xmAC.createGain();
  o.type='sine';o.frequency.value=f;o2.type='triangle';o2.frequency.value=f*2.01;
  e.gain.setValueAtTime(0,t0);e.gain.linearRampToValueAtTime(g,t0+.012);e.gain.exponentialRampToValueAtTime(g*.35,t0+dur*.5);e.gain.exponentialRampToValueAtTime(.0008,t0+dur+.5);
  o.connect(e);o2.connect(e);e.connect(dst);o.start(t0);o2.start(t0);o.stop(t0+dur+.6);o2.stop(t0+dur+.6)}
/* Corta de golpe lo que esté sonando (cada villancico tiene su propio nodo de volumen) */
function xmKill(){if(xmSG){try{xmSG.disconnect()}catch(e){}xmSG=null}xmEnd=0}
/* Un único reloj, el del propio audio: el siguiente villancico solo empieza cuando el anterior (y su pausa) han terminado, y si el audio se pausa, la cuenta también */
function xmTick(){
  const c=xmCfg();
  if(!xmAC)return;
  if(!xmActive()||!c.carol||xmMuted()){xmKill();return}
  if(xmAC.state!=='running')return;
  if(xmSG)xmSG.gain.value=(+c.vol||40)/100*.5;
  if(xmAC.currentTime<xmEnd)return;
  const S0=XMS[xmSong%XMS.length];xmSong++;let t0=xmAC.currentTime+.2,tot=0;
  xmSG=xmAC.createGain();xmSG.gain.value=(+c.vol||40)/100*.5;xmSG.connect(xmAC.destination);
  S0.n.split(' ').forEach(x=>{const[k,d]=x.split(':'),n=XMN[k.replace('#','s')],u=+d*S0.u;if(n)xmBell(xmSG,n,t0+tot,Math.max(u*1.6,.5),.5);tot+=u});
  xmEnd=t0+tot+6}
function xmSndStart(){
  try{const c=xmCfg();if(!c.carol||!xmActive()||xmMuted())return;
    if(!xmAC){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;xmAC=new AC()}
    if(xmAC.state==='suspended')xmAC.resume();
    if(!xmPoll)xmPoll=setInterval(xmTick,400);
    xmTick()}catch(e){}}
function xmSndStop(){xmKill();if(xmAC&&xmAC.state==='running')xmAC.suspend()}
function xmArm(){if(xmArmed)return;xmArmed=true;const go=()=>{['pointerdown','keydown','touchend'].forEach(e=>removeEventListener(e,go,true));xmArmed=false;xmSndStart()};['pointerdown','keydown','touchend'].forEach(e=>addEventListener(e,go,true))}
document.addEventListener('visibilitychange',()=>{if(!xmAC)return;if(document.hidden)xmAC.suspend();else if(xmCfg().carol&&xmActive()&&!xmMuted())xmAC.resume()});
function xmExtra(){try{
  const on=xmActive(),c=xmCfg(),d=document.documentElement;
  d.classList.toggle('xm-d',!!(on&&c.deco));
  if(on&&!document.getElementById('xm-deco-css')){const s=document.createElement('style');s.id='xm-deco-css';s.textContent=XMD_CSS+XMM_CSS+XMS_CSS;document.head.appendChild(s)}
  [['xm-gl'],['xm-gr']].forEach(a=>{const id=a[0];let g=document.getElementById(id);if(on&&c.lights){if(!g){g=document.createElement('div');g.id=id;g.setAttribute('aria-hidden','true');xmLatSet(g);document.body.appendChild(g)}}else if(g)g.remove()});
  let m=document.getElementById('xm-man');
  if(on&&c.man){if(!m){const w=document.createElement('div');w.innerHTML=XMD_MAN;document.body.appendChild(w.firstChild)}}else if(m)m.remove();
  let b=document.getElementById('xm-snd');
  if(on&&c.carol){
    if(!b){b=document.createElement('button');b.id='xm-snd';b.type='button';document.body.appendChild(b);
      b.addEventListener('click',e=>{e.stopPropagation();const mu=!xmMuted();try{localStorage.setItem('nx-xm-mute',mu?'1':'0')}catch(x){}
        if(mu)xmSndStop();else{if(xmAC&&xmAC.state==='suspended')xmAC.resume();xmSndStart()}xmExtra()})}
    const mu=xmMuted();b.textContent=mu?'🔇':'🔊';b.className=mu?'off':'';b.title=mu?t('Activar villancicos','Turn carols on'):t('Silenciar villancicos','Mute carols');b.setAttribute('aria-label',b.title);
    if(!xmAC&&!mu)xmArm();else if(xmAC&&!mu)xmSndStart();
  }else{if(b)b.remove();xmKill()}
}catch(e){}}
{const a0=xmApply;xmApply=function(){a0.apply(this,arguments);xmExtra()}}
setInterval(xmExtra,30000);setTimeout(xmExtra,1600);
