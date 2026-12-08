/* Campos de aeropuerto con lista (list="apl"): al hacer clic o tabular se selecciona el texto, así se escribe encima sin borrar el ICAO precargado */
(function(){const ap=e=>{const i=e.target;return i&&i.tagName==='INPUT'&&i.getAttribute('list')==='apl'?i:null};let ns=null;
  document.addEventListener('mousedown',e=>{const i=ap(e);ns=i&&document.activeElement!==i?i:null});
  document.addEventListener('focusin',e=>{const i=ap(e);if(i&&i.value){i.select();setTimeout(()=>{try{i.select()}catch(_){}},0)}});
  document.addEventListener('mouseup',e=>{const i=ap(e);if(i&&i===ns){ns=null;setTimeout(()=>{try{i.select()}catch(_){}},0)}})})();
