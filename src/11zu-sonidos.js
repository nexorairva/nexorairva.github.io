/* ===== Sonidos opcionales =====
   Apagados por defecto. Ajustes solo de este navegador (localStorage «nx_snd»: on, vol 0-100, ev:{land,res,rank} = 0/1). Se sintetizan con WebAudio (sin archivos).
   - land: al completarse un vuelo del piloto (campanilla de cabina + aviso)
   - res:  al llegar una notificación nueva
   - rank: fanfarria al subir de rango (llamada desde rkShow)
   Los contadores se inician en la primera evaluación con datos cargados, para no sonar al abrir la web. */
const SND_D={on:0,vol:60,ev:{land:1,res:1,rank:1}};
const sndCfg=()=>{try{const c=JSON.parse(localStorage.getItem('nx_snd')||'null')||{};return{on:c.on?1:0,vol:isFinite(+c.vol)?Math.max(0,Math.min(100,+c.vol)):SND_D.vol,ev:Object.assign({},SND_D.ev,c.ev||{})}}catch(e){return JSON.parse(JSON.stringify(SND_D))}};
const sndSave=c=>{try{localStorage.setItem('nx_snd',JSON.stringify(c))}catch(e){}};
let _sx=null;
function sndTone(f,t0,d,g,ty){const X=_sx;const o=X.createOscillator(),a=X.createGain();o.type=ty||'sine';o.frequency.value=f;a.gain.setValueAtTime(0,X.currentTime+t0);a.gain.linearRampToValueAtTime(g,X.currentTime+t0+.02);a.gain.exponentialRampToValueAtTime(.0001,X.currentTime+t0+d);o.connect(a);a.connect(X.destination);o.start(X.currentTime+t0);o.stop(X.currentTime+t0+d+.05)}
function sndPlay(k,force){try{const c=sndCfg();if(!force&&(!c.on||!c.ev[k]))return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!_sx)_sx=new AC();if(_sx.state==='suspended')_sx.resume();const v=c.vol/100*.35;if(v<=0)return;
  if(k==='land'){sndTone(880,0,.9,v);sndTone(660,.45,1.1,v)}                       /* «ding-dong» de cabina */
  else if(k==='res'){sndTone(1046,0,.35,v*.8,'triangle')}                              /* aviso breve */
  else if(k==='rank'){[523,659,784,1046].forEach((f,i)=>sndTone(f,i*.14,.5,v,'triangle'));sndTone(1046,.6,1.2,v,'triangle')}}catch(e){}}
function sndWatch(){try{const p=S.session&&typeof me==='function'?me():null;if(!p||(CL.on&&!CL.loaded))return;
  const nl=lE(p.id).length,nn=(S.notes||[]).filter(n=>n.to===p.id&&!n.read).length,W=sndWatch.w||(sndWatch.w={});
  if(W.id!==p.id){W.id=p.id;W.nl=nl;W.nn=nn;return}
  if(nl>W.nl){sndPlay('land');if(sndCfg().on&&sndCfg().ev.land&&typeof toast==='function')toast(t('Aterrizaje registrado ✈','Landing logged ✈'))}
  if(nn>W.nn)sndPlay('res');W.nl=nl;W.nn=nn}catch(e){}}
function vapSonidos(){const c=sndCfg(),ck=(k,tx)=>`<label class="sn-r"><input type="checkbox" data-a="sndev" data-id="${k}" ${c.ev[k]?'checked':''} ${c.on?'':'disabled'}> ${tx}</label>`;
  return `<section class="card pad snd" aria-label="${t('Sonidos','Sounds')}"><h2>${t('Sonidos','Sounds')}</h2><p class="muted">${t('Opcionales y apagados por defecto. Se guardan solo en este navegador.','Optional and off by default. Saved only in this browser.')}</p>
    <label class="sn-r"><input type="checkbox" data-a="sndon" ${c.on?'checked':''}> <b>${t('Activar sonidos','Enable sounds')}</b></label>
    <div class="sn-g">${ck('land',t('Aterrizaje (campanilla de cabina)','Landing (cabin chime)'))}${ck('res',t('Aviso nuevo','New notice'))}${ck('rank',t('Subida de rango (fanfarria)','Rank-up (fanfare)'))}</div>
    <label class="sn-v">${t('Volumen','Volume')}<input type="range" min="0" max="100" step="5" value="${c.vol}" id="snd-vol" ${c.on?'':'disabled'} aria-label="${t('Volumen','Volume')}"></label>
    <div class="sn-t">${['land','res','rank'].map(k=>`<button class="btn sm" type="button" data-a="sndtest" data-id="${k}">${t('Probar: ','Test: ')+({land:t('aterrizaje','landing'),res:t('aviso','notice'),rank:t('rango','rank')})[k]}</button>`).join(' ')}</div></section>`}
Object.assign(A,{
  sndon:(id,el)=>{const c=sndCfg();c.on=el.checked?1:0;sndSave(c);if(c.on)sndPlay('res',true);render()},
  sndev:(id,el)=>{const c=sndCfg();c.ev[id]=el.checked?1:0;sndSave(c)},
  sndtest:id=>sndPlay(id,true)});
document.addEventListener('change',e=>{const x=e.target;if(x&&x.id==='snd-vol'){const c=sndCfg();c.vol=+x.value;sndSave(c);sndPlay('res',true)}});
{const _r=render;render=function(){const r=_r.apply(this,arguments);try{sndWatch()}catch(e){}return r}}
