/* ===== Optimizar imágenes guardadas en los datos =====
   Fotos de aviones, logos, insignias y fondos se guardan como imagen incrustada (data:image/…) dentro de los documentos, y todos los pilotos
   las descargan. Aquí el admin las recomprime (WebP si el navegador lo permite, si no JPEG/PNG), ve el antes y el después y las aplica.
   No toca las fotos de los pilotos. Nada cambia hasta pulsar «Aplicar». */
const IMG_WEBP=(()=>{try{const c=document.createElement('canvas');c.width=c.height=1;return c.toDataURL('image/webp').startsWith('data:image/webp')}catch(e){return false}})();
/* codifica un canvas: a=true si puede tener transparencia (logos, insignias) */
const imgEnc=(c,a)=>IMG_WEBP?c.toDataURL('image/webp',a?.85:.78):(a?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.78));
const IMG_ROOTS=['fleet','brand','partners','rew','social','docs','tours','news','events'];
const imgKb=n=>n>=1048576?(n/1048576).toFixed(2)+' MB':Math.round(n/1024)+' KB';
function imgScan(){const out=[];
  const walk=(o,path,d)=>{if(!o||typeof o!=='object'||d>6)return;Object.keys(o).forEach(k=>{const v=o[k];
    if(typeof v==='string'){if(v.length>8000&&/^data:image\/(png|jpe?g|webp);base64,/.test(v))out.push({o,k,old:v,name:path+'.'+k})}
    else if(v&&typeof v==='object')walk(v,path+'.'+k,d+1)})};
  IMG_ROOTS.forEach(r=>{if(S[r])walk(S[r],r,0)});return out}
const imgLoad=u=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u});
async function imgOpt(it){const im=await imgLoad(it.old);if(!im||!im.width||!im.height)return null;
  let alpha=false;
  if(!/^data:image\/jpe?g/.test(it.old)){const s=document.createElement('canvas');s.width=s.height=48;const x=s.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,48,48);
    const d=x.getImageData(0,0,48,48).data;for(let i=3;i<d.length;i+=4)if(d[i]<250){alpha=true;break}}
  const lim=alpha?512:(/bg/i.test(it.k)?1600:900),k=Math.min(1,lim/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const out=imgEnc(c,alpha);
  return /^data:image\//.test(out)&&out.length<it.old.length*.85?out:null}
const imgO=()=>ui.imgo||(ui.imgo={busy:false,plan:null,n:0,tot:0});
function imgCard(){const L=imgScan(),tot=L.reduce((a,x)=>a+x.old.length,0),o=imgO();
  let body=`<p class="muted" style="margin:0">${t('Las fotos de aviones, logos, insignias y fondos viajan dentro de los datos y todos los pilotos las descargan. Aquí se recomprimen (más ligeras, sin cambiar lo que se ve). Primero ves el antes y el después; no cambia nada hasta que pulses «Aplicar».','Aircraft photos, logos, badges and backgrounds travel inside the data and every pilot downloads them. Here they are recompressed (lighter, same look). You see before and after first; nothing changes until you press “Apply”.')}</p>
  <p style="margin:0"><b>${nf(L.length)}</b> ${t('imágenes','images')} · <b>${imgKb(tot)}</b></p>`;
  if(o.busy)body+=`<p style="margin:0">${t('Analizando… ','Analysing… ')}${o.n}/${o.tot}</p>`;
  else if(o.plan){const P=o.plan,a=P.reduce((s,x)=>s+x.old.length,0),b=P.reduce((s,x)=>s+x.nw.length,0);
    body+=P.length?`<p style="margin:0">${t('Se pueden optimizar','Can be optimised')}: <b>${nf(P.length)}</b> · ${imgKb(a)} → <b>${imgKb(b)}</b> (−${Math.round(100-100*b/a)} %)</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${P.slice(0,10).map(x=>`<img src="${x.nw}" title="${esc(x.name)} · ${imgKb(x.old.length)} → ${imgKb(x.nw.length)}" style="height:64px;max-width:120px;object-fit:contain;border-radius:6px;background:rgba(127,127,127,.15)" alt="">`).join('')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Aplicar','Apply'),'imgok','','pri sm')}${btn(t('Descartar','Discard'),'imgno','','sm')}</div>`
    :`<p style="margin:0"><b>${t('Ya están optimizadas.','Already optimised.')}</b></p>${btn(t('Cerrar','Close'),'imgno','','sm')}`}
  else body+=L.length?btn(t('Analizar','Analyse'),'imgan','','pri sm'):'';
  return card(t('Optimizar imágenes','Optimise images'),`<div class="pad stack">${body}</div>`)}
A.imgan=async()=>{if(!isAdmin(me()))return;const o=imgO();if(o.busy)return;const L=imgScan();o.busy=true;o.plan=null;o.n=0;o.tot=L.length;render();
  const P=[];for(const it of L){let nw=null;try{nw=await imgOpt(it)}catch(e){}if(nw)P.push({o:it.o,k:it.k,old:it.old,nw,name:it.name});o.n++;if(o.n%3===0)render()}
  o.busy=false;o.plan=P;render()};
A.imgno=()=>{ui.imgo=null;render()};
A.imgok=()=>{if(!isAdmin(me()))return;const o=imgO(),P=o.plan||[];if(!P.length)return;let n=0,a=0,b=0;
  P.forEach(x=>{if(x.o[x.k]===x.old){x.o[x.k]=x.nw;n++;a+=x.old.length;b+=x.nw.length}});
  ui.imgo=null;aud('Optimizó imágenes guardadas',n+' imágenes · '+imgKb(a)+' → '+imgKb(b));save();render();toast(t('Imágenes optimizadas: ','Images optimised: ')+n+' · '+imgKb(a)+' → '+imgKb(b))};
