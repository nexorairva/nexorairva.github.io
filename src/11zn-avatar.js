/* ----- Avatar del piloto (emoji o imagen pequeña) junto a su ID en las listas -----
   Se guarda en la parte pública del perfil (p.avatar): emoji (texto corto) o imagen JPEG de ~72 px en data URL.
   Se valida SIEMPRE al pintar. El piloto lo pone en su perfil; staff con permiso «pilotos» puede quitarlo. */
const AV_EMO=['✈️','🛫','🛬','🚁','🛩️','🚀','🧑‍✈️','👨‍✈️','👩‍✈️','🌍','🌎','🌏','🗺️','🧭','⭐','🌙','☀️','⛅','⛈️','🦅','🦉','🐺','🦁','🐯','🐼','🦊','🐧','🏔️'];
const avOk=a=>{if(typeof a!=='string'||!a)return null;
  if(/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(a)&&a.length<=14000)return{i:a};
  if(a.length<=12&&!/[<>&"'`\\\/]/.test(a)&&!/^[\x20-\x7e]+$/.test(a))return{e:a};return null};
const avHtml=a=>{const v=avOk(a);return !v?'':v.i?`<img class="nxav" src="${v.i}" alt="" width="22" height="22" loading="lazy">`:`<span class="nxav" aria-hidden="true">${esc(v.e)}</span>`};
function avDeco(){const app=document.getElementById('app');if(!app||!S.pilots)return;const M={};S.pilots.forEach(p=>{if(p.avatar)M[p.id]=p.avatar});if(!Object.keys(M).length)return;
  app.querySelectorAll('.mono,td,b,strong,a,span').forEach(el=>{if(el.children.length||el.dataset.av||el.closest('.idc,.nxav,input,textarea,button,select,form,.avc'))return;const x=(el.textContent||'').trim();if(x.length<6||x.length>8||!M[x])return;const h=avHtml(M[x]);if(!h)return;el.dataset.av='1';el.insertAdjacentHTML('afterbegin',h)})}
{const _r=render;render=function(){const r=_r.apply(this,arguments);try{avDeco()}catch(e){}return r}}
function avFit(file){return new Promise(res=>{if(!file||!/^image\//.test(file.type)||file.size>15e6)return res(null);const fr=new FileReader();fr.onerror=()=>res(null);fr.onload=()=>{const im=new Image();im.onerror=()=>res(null);im.onload=()=>{const W=72,c=document.createElement('canvas');c.width=W;c.height=W;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,W);
  const k=Math.max(W/im.width,W/im.height),w=im.width*k,h=im.height*k;x.imageSmoothingQuality='high';x.drawImage(im,(W-w)/2,(W-h)/2,w,h);let q=.8,d=c.toDataURL('image/jpeg',q);while(d.length>9000&&q>.35){q-=.1;d=c.toDataURL('image/jpeg',q)}res(d.length<=14000?d:null)};im.src=fr.result};fr.readAsDataURL(file)})}
function avCard(p){const cur=avHtml(p.avatar);
  return card(t('Tu avatar','Your avatar'),`<div class="stack avc"><p class="muted">${t('Aparece junto a tu ID en las listas de la web, también en la web pública. Elige un emoji o sube una imagen pequeña (se recorta en cuadrado y se reduce). No uses fotos de otras personas ni contenido ofensivo: staff puede quitarlo.','It appears next to your ID in the lists, also on the public website. Pick an emoji or upload a small image (it is cropped square and reduced). Do not use photos of other people or offensive content: staff may remove it.')}</p>
  <div style="display:flex;align-items:center;gap:10px"><b>${t('Ahora:','Now:')}</b> ${cur?cur.replace('class="nxav"','class="nxav nxav-l"'):'<span class="muted">'+t('ninguno','none')+'</span>'}</div>
  <div class="av-pal">${AV_EMO.map(e=>`<button class="btn sm av-b" type="button" data-a="avemo" data-id="${e}" aria-label="${e}">${e}</button>`).join('')}</div>
  <div class="nw">${btn(t('Subir imagen','Upload image'),'avimg','','sm')}<input id="av-in" type="file" accept="image/*" hidden> ${p.avatar?btn(t('Quitar avatar','Remove avatar'),'avdel',p.id,'sm bad'):''}</div></div>`)}
Object.assign(A,{
 avemo:id=>{const p=me();if(!p||!AV_EMO.includes(id))return;p.avatar=id;save();render();toast(t('Avatar guardado','Avatar saved'))},
 avimg:()=>{const i=document.getElementById('av-in');if(i)i.click()},
 avdel:id=>{const p=pilot(id),m=me();if(!p||!m||!(m.id===id||can('pilotos')))return;delete p.avatar;save();render();toast(t('Avatar quitado','Avatar removed'))}});
document.addEventListener('change',async e=>{const x=e.target;if(x.id!=='av-in'||!x.files||!x.files[0])return;const d=await avFit(x.files[0]);x.value='';
  if(!d){toast(t('No se pudo usar la imagen. Prueba con un JPG, PNG o WebP.','Could not use the image. Try a JPG, PNG or WebP.'));return}
  const p=me();if(!p)return;p.avatar=d;save();render();toast(t('Avatar guardado','Avatar saved'))});
