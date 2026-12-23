/* Avisos de noticias a los pilotos:
   1) Campana: las noticias marcadas «Importante» o «Última hora» generan UNA notificación en la campana de cada piloto que pueda verlas (la crea su propio navegador).
   2) Punto de «no leído» en el menú del portal (Noticias) hasta que el piloto abre Noticias. Se recuerda en este navegador (sin tocar la base de datos). */
const nwVisible=(n,p)=>n.aud==='public'||n.aud==='internal'||(((S.groups||[]).find(g=>g.n===n.aud)||{m:[]}).m||[]).includes(p.id);
/* Cada piloto genera SU PROPIA notificación en su navegador (así no depende del staff, no se repite y no choca con los permisos de la base de datos).
   Se recuerda qué noticias ya avisó en este navegador; al leerla (se borra) no vuelve a salir. */
const nwBellK=p=>'nx-nwbell-'+p.id;
function nwBellSelf(){
  try{
    const p=me();if(!p||p.status!=='Active'||!S.notes)return;
    let got=[];try{got=JSON.parse(localStorage.getItem(nwBellK(p))||'[]')}catch(e){}
    const set=new Set(got);let ch=0;
    /* limpieza de las notificaciones repetidas que creó la versión anterior (texto igual, sin marca): se deja una sola */
    const seenT=new Set(),keep=[];
    S.notes.forEach(x=>{if(x.to===p.id&&!x.nw&&/^(ÚLTIMA HORA|Noticia importante): /.test(x.text||'')){if(seenT.has(x.text)){ch=1;return}seenT.add(x.text)}keep.push(x)});
    if(ch)S.notes=keep;
    (S.news||[]).forEach(n=>{
      if(!(nwImp(n)||nwUrg(n))||!nwVisible(n,p)||set.has(n.id))return;
      const urg=nwUrg(n),es=(urg?'ÚLTIMA HORA: ':'Noticia importante: ')+n.n,en=(urg?'BREAKING: ':'Important news: ')+n.n;
      set.add(n.id);ch=1;
      if(!S.notes.some(x=>x.to===p.id&&x.text===es))S.notes.push({id:uid('N'),to:p.id,text:es,en,ts:Date.now(),read:false,nw:n.id});   /* si ya había una de la versión anterior, no se duplica */
    });
    if(ch){try{localStorage.setItem(nwBellK(p),JSON.stringify([...set].slice(-200)))}catch(e){}save();if(typeof render==='function')render()}
  }catch(e){}
}
setInterval(()=>{if(!document.hidden)nwBellSelf()},15000);setTimeout(nwBellSelf,4000);
/* punto de no leído en el menú */
const nwSeenK=p=>'nx-nwseen-'+p.id;
function nwUnread(){
  try{
    const p=me();if(!p||p.status!=='Active')return 0;
    const act=p.status==='Active',vis=(S.news||[]).filter(n=>nwVisible(n,p)&&(act||n.rel));if(!vis.length)return 0;
    const mx=Math.max(...vis.map(n=>n.ts||0));let seen=+localStorage.getItem(nwSeenK(p))||0;
    if(!seen){localStorage.setItem(nwSeenK(p),String(Date.now()));return 0}
    if(location.hash.slice(1)==='p-noticias'){localStorage.setItem(nwSeenK(p),String(Math.max(mx,Date.now())));return 0}
    return vis.filter(n=>(n.ts||0)>seen).length;
  }catch(e){return 0}
}
function nwDot(){
  try{
    const h=location.hash.slice(1);if(!POR[h])return;const k=nwUnread();document.querySelectorAll('.nbdg.nwb').forEach(e=>e.remove());if(!k)return;
    const dot='<span class="nbdg nwb">'+(k>99?'99+':k)+'</span>',hs0=new Set(['#p-noticias']);
    (PTG||[]).forEach(g=>{if(g[2].includes('p-noticias'))hs0.add('#'+g[2][0])});
    hs0.forEach(x=>document.querySelectorAll('a[href="'+x+'"]').forEach(a=>{if(!a.querySelector('.nbdg'))a.insertAdjacentHTML('beforeend',dot)}));
  }catch(e){}
}
{const _r=render;render=function(){const r=_r.apply(this,arguments);try{nwDot()}catch(e){}return r}}
