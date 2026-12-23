/* Avisos de noticias a los pilotos:
   1) Campana: las noticias marcadas «Importante» o «Última hora» generan UNA notificación para cada piloto que pueda verlas (marca n.bell dentro de la noticia).
      La crea el primer miembro del staff con permiso de Noticias que tenga la web abierta (al publicar/editar y, si no, en el repaso de cada minuto).
   2) Punto de «no leído» en el menú del portal (Noticias) hasta que el piloto abre Noticias. Se recuerda en este navegador (sin tocar la base de datos). */
const nwVisible=(n,p)=>n.aud==='public'||n.aud==='internal'||(((S.groups||[]).find(g=>g.n===n.aud)||{m:[]}).m||[]).includes(p.id);
function nwBell(){
  try{
    if(!S.session||typeof can!=='function'||!can('noticias'))return;
    let ch=0;
    for(const n of (S.news||[])){
      if(n.bell!==undefined||!(nwImp(n)||nwUrg(n)))continue;
      const urg=nwUrg(n),es=(urg?'ÚLTIMA HORA: ':'Noticia importante: ')+n.n,en=(urg?'BREAKING: ':'Important news: ')+n.n,ts=Date.now();
      (S.pilots||[]).forEach(p=>{if(p.sys||p.status!=='Active'||!nwVisible(n,p))return;S.notes.push({id:uid('N'),to:p.id,text:es,en,ts,read:false})});
      n.bell=1;ch=1;
    }
    if(ch){save();if(typeof render==='function')render()}
  }catch(e){}
}
{const o=F.nnw;F.nnw=function(){const r=o.apply(this,arguments);setTimeout(nwBell,300);return r}}
setInterval(()=>{if(!document.hidden)nwBell()},60000);setTimeout(nwBell,7000);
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
