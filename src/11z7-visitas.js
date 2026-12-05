/* ----- Contador de visitas (solo web pública, solo con la nube activa) -----
   Cuenta una vez por sesión del navegador (sessionStorage, almacenamiento técnico: sin cookies, sin IP) llamando a nx_visit() de Supabase
   (migración 025). Es un dato orientativo: cualquiera puede llamar a la función. Si la función no existe, no se muestra nada. */
const VIS={n:null,req:0};
const visNf=n=>Number(n).toLocaleString(S.lang==='en'?'en-GB':'es-ES');
/* El contador vive dentro de la barra del reloj (11y2-reloj.js llama a visitsMount al montarla) y solo en la web pública. */
function visitsMount(c){if(!CL.on||!c||!document.querySelector('.top .brand[href="#inicio"]'))return;const v=document.createElement('span');v.className='vv';v.id='vis';v.hidden=VIS.n==null;if(VIS.n!=null)v.innerHTML=visHtml();c.appendChild(v);if(!VIS.req)visitsInit()}
const visHtml=()=>t('Visitas','Visits')+' · <b>'+visNf(VIS.n)+'</b>';
async function visitsInit(){VIS.req=1;try{if(navigator.webdriver||!CL.sb)return;let c=true;try{c=!sessionStorage.getItem('nxv')}catch(e){}
  const r=await CL.sb.rpc('nx_visit',{p_count:c});if(r.error||!r.data||r.data.total==null)return;VIS.n=+r.data.total;try{if(c)sessionStorage.setItem('nxv','1')}catch(e){}
  const el=document.getElementById('vis');if(el){el.hidden=false;el.innerHTML=visHtml()}}catch(e){}}
