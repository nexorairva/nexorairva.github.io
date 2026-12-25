/* Corrector ortográfico (el del navegador) activado explícitamente solo para el staff, con el idioma de la web.
   Se aplica a las áreas de texto y a los campos de texto libre (título, nombre, descripción, mensaje…), y deja fuera los campos con códigos
   (remark, ICAO, ID, enlaces, correos, contraseñas) para que no se subrayen. No envía nada a ningún servicio: lo hace el propio navegador. */
const SPK_SKIP=/(remark|rmk|id$|^id|icao|iata|code|cod|url|link|mail|pass|pwd|token|key|callsign|reg$|vid|cs$|ac$)/i;
const SPK_OK=/^(n|name|nom|title|titulo|t|desc|descr|descripcion|d|text|txt|msg|mensaje|body|b|cuerpo|subject|asunto|why|motivo|note|notas?|nota|banner|obs|detalle|det|resumen|sum|info)$/i;
function spkApply(root){try{
  if(!S.session||!isStaff(me()))return;
  (root||document).querySelectorAll('textarea,input[type=text],input:not([type])').forEach(el=>{
    if(el.dataset.spk)return;el.dataset.spk='1';
    const nm=el.getAttribute('name')||'',ta=el.tagName==='TEXTAREA';
    if(ta?SPK_SKIP.test(nm):!(SPK_OK.test(nm)&&!SPK_SKIP.test(nm)))return;
    el.setAttribute('spellcheck','true');el.setAttribute('lang',S.lang==='en'?'en':'es');el.setAttribute('autocorrect','on')})}catch(e){}}
{const r0=render;render=function(){const o=r0.apply(this,arguments);spkApply();return o}}
{let tm=0;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(spkApply,60)}).observe(document.documentElement,{childList:true,subtree:true})}
