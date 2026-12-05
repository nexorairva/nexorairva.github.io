/* ===== Reloj de la barra superior: fecha, hora local y hora UTC (Zulu) ===== */
const clkTxt=()=>{const d=new Date(),L=S.lang==='en'?'en-GB':'es-ES',p=(x)=>String(x).padStart(2,'0');
  let dt='';try{dt=d.toLocaleDateString(L,{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'').toUpperCase()}catch(e){}
  return{d:dt,l:p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds()),z:p(d.getUTCHours())+':'+p(d.getUTCMinutes())+':'+p(d.getUTCSeconds())}};
function clockTick(){const c=document.querySelector('.zclk');if(!c)return;const x=clkTxt(),q=s=>c.querySelector(s);q('.d').textContent=x.d;q('.l').textContent=x.l;q('.z').textContent=x.z}
function clockMount(){const tools=document.querySelector('.top .tools');if(!tools||document.querySelector('.zclk'))return;
  const c=document.createElement('div');c.className='zclk';c.setAttribute('role','timer');c.setAttribute('aria-label',t('Fecha, hora local y hora UTC','Date, local time and UTC time'));
  c.innerHTML='<span class="d"></span><span><b class="l"></b> <i>'+t('LOC','LOC')+'</i></span><span class="zz"><b class="z"></b> <i>UTC</i></span>';
  tools.insertBefore(c,tools.firstChild);try{visitsMount(c)}catch(e){}clockTick()}
setInterval(()=>{if(!document.hidden)clockTick()},1000);
