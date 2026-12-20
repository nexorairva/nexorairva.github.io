/* ===== Barras de pestañas con desplazamiento =====
   Si las pestañas no caben, salen flechas ‹ › en los extremos. La web se repinta entera (cambio de pantalla, sincronización) y la barra nueva nacería en 0:
   por eso render() guarda el desplazamiento justo antes (nxTabs.snap) y lo restaura justo después (nxTabs.after) si sigue siendo el mismo grupo de pestañas.
   Solo la primera vez que se entra en un grupo se centra la pestaña activa. */
window.nxTabs=(function(){
  const bars=()=>document.querySelector('#app .tabs[role="tablist"]');
  const key=bar=>{const a=bar.querySelector('a[href],button[data-id]');return a?(a.getAttribute('href')||a.dataset.id||''):''};
  const mk=(c,s,tx,lb,bar)=>{const b=document.createElement('button');b.type='button';b.className='tabs-ar '+c;b.textContent=tx;b.setAttribute('aria-label',lb);b.hidden=true;
    b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();bar.scrollBy({left:s*Math.max(160,bar.clientWidth*.6),behavior:'smooth'})});return b};
  const fix=bar=>{bar.dataset.ar='1';
    const L=mk('l',-1,'‹',t('Pestañas anteriores','Previous tabs'),bar),R=mk('r',1,'›',t('Más pestañas','More tabs'),bar);bar.prepend(L);bar.append(R);
    const upd=()=>{const o=bar.scrollWidth>bar.clientWidth+2;L.hidden=!o||bar.scrollLeft<4;R.hidden=!o||bar.scrollLeft+bar.clientWidth>=bar.scrollWidth-4};
    bar.addEventListener('scroll',upd,{passive:true});try{new ResizeObserver(upd).observe(bar)}catch(e){}
    if(bar.scrollWidth>bar.clientWidth+2){const a=bar.querySelector('[aria-selected="true"]');if(a){const x=a.getBoundingClientRect().left-bar.getBoundingClientRect().left+bar.scrollLeft;bar.scrollLeft=Math.max(0,x-bar.clientWidth/2+a.offsetWidth/2)}}
    upd()};
  const snap=()=>{const b=bars();return b&&b.dataset.ar?{k:key(b),x:b.scrollLeft}:null};
  const after=p=>{const b=bars();if(!b)return;if(!b.dataset.ar)fix(b);if(p&&key(b)===p.k&&b.scrollWidth>b.clientWidth+2){b.scrollLeft=p.x}};
  /* barras que se pintan fuera de render() */
  let raf=0;const scan=()=>{raf=0;document.querySelectorAll('.tabs[role="tablist"]:not([data-ar])').forEach(fix)};
  try{new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(scan)}).observe(document.body,{childList:true,subtree:true});scan()}catch(e){}
  return{snap,after}
})();
