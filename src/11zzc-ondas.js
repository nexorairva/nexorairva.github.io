/* ===== Ondas en los aeropuertos =====
   Cuando un vuelo en directo aparece (despega) o desaparece/llega, el aeropuerto emite unas ondas durante unos segundos, en el mapa plano y en el globo.
   Se compara cada actualización con la anterior; la primera carga solo memoriza para no disparar ondas por vuelos que ya estaban en el aire. */
const LF_PULSE_MS=6500;let _lfSeen=null,_lfT=0,LF_PULSES=[];
function lfWatch(F){const now=Date.now();if(now-_lfT<2000)return;_lfT=now;
  const cur={};F.forEach(f=>{cur[f.id]={from:f.from,to:f.to,pr:f.pr,arr:!!f.arr}});
  if(_lfSeen){F.forEach(f=>{const o=_lfSeen[f.id];
      if(!o){if(f.pr<.12)LF_PULSES.push({ap:f.from,t:now,k:'dep'})}
      else if(f.pr>=.995&&o.pr<.995)LF_PULSES.push({ap:f.to,t:now,k:'arr'})});
    Object.keys(_lfSeen).forEach(id=>{if(!cur[id]){const o=_lfSeen[id];if(o.pr>.85&&!(o.pr>=.995))LF_PULSES.push({ap:o.to,t:now,k:'arr'})}})}
  _lfSeen=cur;LF_PULSES=LF_PULSES.filter(z=>now-z.t<LF_PULSE_MS)}
const lfActive=()=>{const n=Date.now();return LF_PULSES.filter(z=>n-z.t<LF_PULSE_MS)};
/* SVG del mapa plano: tres anillos desfasados; el desfase negativo hace que, aunque se redibuje, la animación continúe donde iba */
function lfPulseSvg(){const L=lfActive();if(!L.length)return '';let g='';const n=Date.now();
  L.forEach(z=>{const A=geo(z.ap);if(!A)return;const p=px(A[0],A[1]),age=(n-z.t)/1000;
    for(let i=0;i<3;i++){const d=age-i*.7;if(d<0||d>2.4)continue;g+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="1" class="wv'+(z.k==='arr'?' arr':'')+'" style="animation-delay:-'+d.toFixed(2)+'s"/>'}});return g}
