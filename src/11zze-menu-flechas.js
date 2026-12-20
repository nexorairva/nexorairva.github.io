/* ===== Flechas en las barras de pestañas =====
   Si las pestañas no caben (Administración, Operaciones…), salen flechas ‹ › en los extremos para desplazarlas, y la pestaña activa se centra al abrir. */
(function(){
  const mk=(c,s,tx,lb,bar)=>{const b=document.createElement('button');b.type='button';b.className='tabs-ar '+c;b.textContent=tx;b.setAttribute('aria-label',lb);b.hidden=true;
    b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();bar.scrollBy({left:s*Math.max(160,bar.clientWidth*.6),behavior:'smooth'})});return b};
  const fix=bar=>{bar.dataset.ar='1';
    const L=mk('l',-1,'‹',t('Pestañas anteriores','Previous tabs'),bar),R=mk('r',1,'›',t('Más pestañas','More tabs'),bar);bar.prepend(L);bar.append(R);
    const upd=()=>{const o=bar.scrollWidth>bar.clientWidth+2;L.hidden=!o||bar.scrollLeft<4;R.hidden=!o||bar.scrollLeft+bar.clientWidth>=bar.scrollWidth-4};
    bar.addEventListener('scroll',upd,{passive:true});try{new ResizeObserver(upd).observe(bar)}catch(e){}
    const a=bar.querySelector('[aria-selected="true"]');if(a&&bar.scrollWidth>bar.clientWidth+2){const x=a.getBoundingClientRect().left-bar.getBoundingClientRect().left+bar.scrollLeft;bar.scrollLeft=Math.max(0,x-bar.clientWidth/2+a.offsetWidth/2)}
    upd()};
  let raf=0;const scan=()=>{raf=0;document.querySelectorAll('.tabs[role="tablist"]:not([data-ar])').forEach(fix)};
  try{new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(scan)}).observe(document.body,{childList:true,subtree:true});scan()}catch(e){}
})();
