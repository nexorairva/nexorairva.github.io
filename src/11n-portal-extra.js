
/* ===== Portal del piloto: Tutoriales (con vídeo), Sugerencias y Enlaces de interés ===== */

/* ---------- Remark de cada tipo de vuelo (se muestra en su sección; SimBrief ya lo lleva relleno) ---------- */
const remLine=(txt,lbl)=>txt?`<div class="card pad" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="muted">${lbl||'Remark'}</span><code class="mono" style="word-break:break-word">${esc(remD(txt))}</code>${btn(t('Copiar','Copy'),'copy',txt,'sm')}</div>`:'';

/* ---------- Vídeos por enlace (YouTube, Vimeo o archivo .mp4/.webm alojado en otro sitio) ---------- */
function vidParse(u){u=String(u||'').trim();if(!/^https:\/\//i.test(u))return null;let m;
  if((m=u.match(/^https:\/\/(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{11})/i))||(m=u.match(/^https:\/\/youtu\.be\/([\w-]{11})/i))||(m=u.match(/^https:\/\/(?:www\.)?youtube\.com\/(?:shorts|embed|live)\/([\w-]{11})/i)))return{k:'yt',src:'https://www.youtube-nocookie.com/embed/'+m[1]};
  if((m=u.match(/^https:\/\/(?:www\.)?vimeo\.com\/(?:channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d{6,12})/i))||(m=u.match(/^https:\/\/player\.vimeo\.com\/video\/(\d{6,12})/i)))return{k:'vm',src:'https://player.vimeo.com/video/'+m[1]};
  if(/^https:\/\/[^\s"'<>]+\.(mp4|webm|ogg|mov)(\?[^\s"'<>]*)?$/i.test(u))return{k:'file',src:u};
  if(/^https:\/\/[^\s"'<>]+$/i.test(u))return{k:'link',src:u};return null}
function vidHtml(u){const v=vidParse(u);if(!v)return'';
  if(v.k==='yt'||v.k==='vm')return`<div class="vid"><iframe src="${esc(v.src)}" title="${t('Vídeo','Video')}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"></iframe></div>`;
  if(v.k==='file')return`<video class="vidf" controls preload="metadata" playsinline src="${esc(v.src)}"></video>`;
  return`<a class="btn sm" href="${esc(v.src)}" target="_blank" rel="noopener noreferrer">▶ ${t('Abrir vídeo','Open video')}</a>`}

/* ---------- Tutoriales ---------- */
const TUT0=[
 ['Cómo reservar un vuelo','Del buscador a tu reserva.','En Operaciones pulsa «Buscar vuelo» y te recomendamos 5 vuelos. También puedes reservar una ruta o crear un charter. Al reservar se abre tu caso operacional. La cancelación es libre hasta la salida, incluso tras el check-in.'],
 ['Generar el briefing de SimBrief','Un solo botón, con tu ID ya puesto.','Abre tu reserva y pulsa el botón de SimBrief: el briefing se genera con tu ID de piloto, el indicativo y los remarks ya rellenos. Los datos que se piden van en «Auto» por defecto y puedes cambiarlos. Después verás «Briefing realizado» y podrás hacer el check-in. Ojo: una vez generado el briefing no se puede cambiar la red de vuelo de la reserva.'],
 ['Volar con tu indicativo','Cómo conectarte para que te reconozcamos.','Conéctate a la red de vuelo de tu reserva con el indicativo NXR + tu ID (por ejemplo NXR101). Por radio, el indicativo de la aerolínea es NEXO. Nuestro sistema te reconoce solo: no tienes que hacer nada más. Los remarks los ves en cada sección (rutas, charter, tours y eventos) y SimBrief ya los lleva puestos.'],
 ['Cómo se valida tu vuelo','Sin papeleo: lo hacemos nosotros.','Cuando cierras el vuelo en la red, lo cerramos y validamos automáticamente (con un margen de unos minutos). Si la ruta no es la reservada o algo no cuadra, pasa a revisión del staff. Los vuelos validados se añaden a tu logbook y suman horas, puntos y progreso.']];
/* Archivos subidos a un tutorial: vídeo, PDF o texto (x.f). En la nube van al bucket «downloads»; sin nube, en el propio dato (máx. 1,5 MB) */
const TUFMAX=6;
const tufKind=f=>{const m=(f.type||'').toLowerCase(),n=(f.name||'').toLowerCase();if(/^video\/(mp4|webm|ogg|quicktime)$/.test(m)||/\.(mp4|webm|ogv|mov)$/.test(n))return'video';if(m==='application/pdf'||/\.pdf$/.test(n))return'pdf';if(m==='text/plain'||m==='text/markdown'||/\.(txt|md)$/.test(n))return'txt';return''};
const tufVid=x=>(x.v||[]).length+(x.f||[]).filter(f=>f.k==='video').length,tufDoc=x=>(x.f||[]).filter(f=>f.k!=='video').length;
const tufSrc=f=>{const u=f.url||f.data||'';return/^https:\/\//i.test(u)||/^data:(video|application\/pdf|text)\//i.test(u)?u:''};
const tufIco={video:'▶',pdf:'📕',txt:'📄'};
function tufHtml(tid,f){const src=tufSrc(f);if(!src)return'';const id=esc(tid+'|'+f.id),meta=`<span class="muted">${esc(f.n)} · ${fsz(f.size||0)}</span>`;
  if(f.k==='video')return`<div class="stack"><video class="vidf" controls preload="metadata" playsinline src="${esc(src)}"></video>${meta}</div>`;
  return`<div class="card pad" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span aria-hidden="true">${tufIco[f.k]||'📄'}</span><b>${esc(f.n)}</b><span class="muted">${fsz(f.size||0)}</span><span style="margin-left:auto;display:flex;gap:8px">${f.k==='txt'?btn(t('Leer','Read'),'tufread',id,'pri sm'):btn(t('Abrir PDF','Open PDF'),'tufopen',id,'pri sm')}${btn(t('Descargar','Download')+' ↓','tufget',id,'sm')}</span></div>`}
const tufFind=ref=>{const [a,b]=String(ref).split('|'),x=(S.tut||[]).find(y=>y.id===a);return x&&(x.f||[]).find(f=>f.id===b)||null};
function tufBlob(f){if(f.data){const b=atob(f.data.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type:f.mime||'application/octet-stream'})}return null}
const tufRead=async f=>{if(f.data){const b=tufBlob(f);return await b.text()}const r=await fetch(f.url);return await r.text()};
function vPTut(){const L=(S.tut||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Tutoriales','Tutorials'),t('Guías y vídeos para sacar el máximo partido a NEXORA AIR.','Guides and videos to get the most out of NEXORA AIR.'))+
  (L.length?L.map(x=>`<details class="card pad" ${L.length===1?'open':''}><summary><b>${esc(x.n)}</b>${x.d?` <span class="muted">· ${esc(x.d)}</span>`:''}${tufVid(x)?` <span class="pill acc">▶ ${tufVid(x)}</span>`:''}${tufDoc(x)?` <span class="pill">📄 ${tufDoc(x)}</span>`:''}</summary>${x.b?`<p style="white-space:pre-wrap;margin-top:10px">${esc(x.b)}</p>`:''}<div class="stack" style="margin-top:10px">${(x.v||[]).map(vidHtml).join('')}${(x.f||[]).map(f=>tufHtml(x.id,f)).join('')}</div></details>`).join(''):card('',`<div class="empty">${t('Aún no hay tutoriales. El staff los publicará aquí.','There are no tutorials yet. The staff will publish them here.')}</div>`))}
function tufForm(e){const cur=(e&&e.f)||[],pend=ui.tuFiles||[];
  return`<div class="full stack"><label>${t('Subir archivos: vídeo (mp4, webm), PDF o texto (txt, md). Máx. ','Upload files: video (mp4, webm), PDF or text (txt, md). Max ')}${CL.on?'50 MB':'1,5 MB'}${t(' cada uno, hasta ',' each, up to ')}${TUFMAX}<input id="tufile" type="file" multiple accept="video/mp4,video/webm,video/ogg,video/quicktime,application/pdf,.pdf,.txt,.md,text/plain"></label>`+
  (cur.length?`<div class="stack">${cur.map(f=>`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>${tufIco[f.k]||'📄'} ${esc(f.n)} <span class="muted">· ${fsz(f.size||0)}</span></span>${btn(t('Quitar','Remove'),'tufrm',f.id,'bad sm')}</div>`).join('')}</div>`:'')+
  (pend.length?`<p class="muted" id="tu-info">${t('Se subirán al guardar: ','They will be uploaded on save: ')}${pend.map(x=>esc(x.file.name)+' ('+fsz(x.file.size)+')').join(', ')}</p>`:`<p class="muted" id="tu-info"></p>`)+`</div>`}
function vSTut(){const e=ui.tu||null,L=(S.tut||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Tutoriales','Tutorials'),t('Guías para los pilotos. Añade vídeos (por enlace o subiendo el archivo), PDF y archivos de texto.','Guides for pilots. Add videos (by link or by uploading the file), PDFs and text files.'),!L.length?btn(t('Cargar tutoriales básicos','Load starter tutorials'),'tustart','','sm'):'')+
  (L.length?card(L.length+' '+t('tutoriales','tutorials'),tbl([t('Título','Title'),t('Vídeos','Videos'),t('Documentos','Documents'),''],L.map(x=>[esc(x.n),tufVid(x),tufDoc(x),`<span class="nw">${ico2('tuedit',x.id,t('Editar','Edit'),'✎')} ${ico2('tudel',x.id,t('Eliminar','Delete'),'🗑','bad')}</span>`]))):card('',`<div class="empty">${t('Aún no hay tutoriales.','No tutorials yet.')}</div>`))+
  `<form data-f="tu" class="card form pad"><h2 class="full">${e?t('Editar tutorial','Edit tutorial'):t('Nuevo tutorial','New tutorial')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('tu','n',t('Título','Title'),'text','required maxlength="80"',e?e.n:'')}${fld('tu','d',t('Descripción breve (opcional)','Short description (optional)'),'text','maxlength="120"',e?e.d||'':'')}${ta('tu','b',t('Texto (opcional)','Text (optional)'),e?e.b||'':'','maxlength="4000" rows="6"')}${ta('tu','v',t('Vídeos: un enlace por línea (YouTube, Vimeo o .mp4)','Videos: one link per line (YouTube, Vimeo or .mp4)'),e?(e.v||[]).join('\n'):'','rows="3" placeholder="https://www.youtube.com/watch?v=…"')}${tufForm(e)}<div class="full err" id="tu-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Publicar','Publish')}</button>${e?btn(t('Cancelar','Cancel'),'tucancel','','sm'):''}</div></form>`}

/* ---------- Enlaces de interés ---------- */
function vPEnlaces(){const L=(S.lnk||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Enlaces de interés y herramientas','Useful links and tools'),t('Herramientas para volar y páginas recomendadas por el staff.','Flying tools and pages recommended by the staff.'))+
  (typeof toolsBlock==='function'?`<h2 style="margin:18px 0 8px">${t('Herramientas','Tools')}</h2><div class="stack">${toolsBlock()}</div><h2 style="margin:22px 0 8px">${t('Enlaces','Links')}</h2>`:'')+
  (L.length?`<div class="grid">${L.map(x=>`<div class="card pad stack"><h3>${esc(x.n)}</h3>${x.d?`<p class="muted">${esc(x.d)}</p>`:''}<a class="btn sm pri" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${t('Abrir enlace','Open link')} ↗</a></div>`).join('')}</div>`:card('',`<div class="empty">${t('Aún no hay enlaces.','No links yet.')}</div>`))}
function vSEnlaces(){const e=ui.ln||null,L=(S.lnk||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Enlaces de interés','Useful links'),t('Páginas interesantes para los pilotos (cartas, tráfico, meteorología…). Solo enlaces https.','Interesting pages for pilots (charts, traffic, weather…). https links only.'))+
  card(L.length+' '+t('enlaces','links'),tbl([t('Título','Title'),t('Enlace','Link'),''],L.map(x=>[esc(x.n),`<span class="mono">${esc(x.u.slice(0,50))}</span>`,`<span class="nw">${ico2('lnedit',x.id,t('Editar','Edit'),'✎')} ${ico2('lndel',x.id,t('Eliminar','Delete'),'🗑','bad')}</span>`]),t('Sin enlaces.','No links.')))+
  `<form data-f="ln" class="card form pad"><h2 class="full">${e?t('Editar enlace','Edit link'):t('Nuevo enlace','New link')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('ln','n',t('Título','Title'),'text','required maxlength="60"',e?e.n:'')}${fld('ln','u',t('Dirección (https://…)','Address (https://…)'),'url','required maxlength="300" placeholder="https://"',e?e.u:'')}${fld('ln','d',t('Descripción breve (opcional)','Short description (optional)'),'text','maxlength="120"',e?e.d||'':'')}<div class="full err" id="ln-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'lncancel','','sm'):''}</div></form>`}

Object.assign(A,{
 tuedit:id=>{const x=(S.tut||[]).find(y=>y.id===id);if(!x)return;ui.tu=Object.assign({},x,{f:(x.f||[]).slice()});ui.tuFiles=[];render();scrollEnd()},tucancel:()=>{ui.tu=null;ui.tuFiles=[];render()},
 tufrm:id=>{if(ui.tu){ui.tu.f=(ui.tu.f||[]).filter(f=>f.id!==id);render()}},
 tufopen:ref=>{const f=tufFind(ref);if(!f)return;if(f.data){const b=tufBlob(f);if(b)window.open(URL.createObjectURL(b),'_blank','noopener')}else if(tufSrc(f))window.open(f.url,'_blank','noopener')},
 tufget:ref=>{const f=tufFind(ref);if(!f)return;if(f.data){const b=tufBlob(f);if(b)saveBlob(b,f.n)}else if(tufSrc(f))window.open(f.url,'_blank','noopener')},
 tufread:async ref=>{const f=tufFind(ref);if(!f)return;try{const tx=await tufRead(f);modal(f.n,`<div class="pad stack"><pre style="white-space:pre-wrap;word-break:break-word;max-height:60vh;overflow:auto;margin:0">${esc(tx.slice(0,200000))}</pre>${btn(t('Descargar','Download')+' ↓','tufget',ref,'sm')}</div>`)}catch(e){toast(t('No se pudo abrir el archivo.','Could not open the file.'))}},
 tudel:id=>{const x=(S.tut||[]).find(y=>y.id===id);if(x)confirmModal(t('Eliminar tutorial','Delete tutorial'),t('Se eliminará «','«')+esc(x.n)+t('».','».'),'tudel',id)},
 tustart:()=>{S.tut=TUT0.map((x,i)=>({id:uid('TU'),n:x[0],d:x[1],b:x[2],v:[],ts:Date.now()+i}));aud('Cargó los tutoriales básicos','');done('',1)},
 lnedit:id=>{const x=(S.lnk||[]).find(y=>y.id===id);if(!x)return;ui.ln=Object.assign({},x);render();scrollEnd()},lncancel:()=>{ui.ln=null;render()},
 lndel:id=>{const x=(S.lnk||[]).find(y=>y.id===id);if(x)confirmModal(t('Eliminar enlace','Delete link'),t('Se eliminará «','«')+esc(x.n)+t('».','».'),'lndel',id)}
});
Object.assign(F,{
 tu:async d=>{const id=d.get('id'),n=(d.get('n')||'').trim(),b=(d.get('b')||'').trim(),dd=(d.get('d')||'').trim(),v=(d.get('v')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   if(v.length>6)return err('tu-err',t('Máximo 6 vídeos por enlace.','Maximum 6 videos by link.'));
   const bad=v.find(x=>!vidParse(x));if(bad)return err('tu-err',t('Enlace no válido (debe empezar por https://): ','Invalid link (it must start with https://): ')+bad.slice(0,60));
   const old=(S.tut||[]).find(x=>x.id===id),keep=(ui.tu&&ui.tu.id===id&&ui.tu.f?ui.tu.f:old&&old.f)||[],pend=ui.tuFiles||[];
   if(keep.length+pend.length>TUFMAX)return err('tu-err',t('Máximo '+TUFMAX+' archivos por tutorial.','Maximum '+TUFMAX+' files per tutorial.'));
   if(!b&&!v.length&&!keep.length&&!pend.length)return err('tu-err',t('Añade un texto, un vídeo o un archivo.','Add some text, a video or a file.'));
   const btnEl=document.querySelector('form[data-f=tu] button[type=submit]');if(btnEl)btnEl.disabled=true;
   const up=[];
   try{for(const x of pend){const f=x.file,k=tufKind(f);if(!k)throw new Error(t('Tipo de archivo no permitido: ','File type not allowed: ')+f.name);
       if(f.size>(CL.on?DLMAX:DLMAXLOCAL))throw new Error(t('«'+f.name+'» es demasiado grande para guardarlo aquí; sube un vídeo más ligero o usa un enlace.','“'+f.name+'” is too large to store here; upload a lighter video or use a link.'));
       const rec={id:uid('TF'),n:f.name,size:f.size,k,mime:f.type||(k==='txt'?'text/plain':k==='pdf'?'application/pdf':'video/mp4')};
       if(CL.on){const path='tut/'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'-'+f.name.replace(/[^\w.\-]+/g,'_'),r=await CL.sb.storage.from('downloads').upload(path,f,{upsert:false,contentType:rec.mime});if(r.error)throw new Error(t('No se pudo subir «'+f.name+'». Reinténtalo o usa un enlace.','Could not upload “'+f.name+'”. Retry or use a link.'));rec.url=CL.sb.storage.from('downloads').getPublicUrl(path).data.publicUrl;rec.path=path}
       else rec.data=await dlRead(f);
       up.push(rec)}}
   catch(e){if(CL.on)for(const r of up){try{await CL.sb.storage.from('downloads').remove([r.path])}catch(_){}}if(btnEl)btnEl.disabled=false;return err('tu-err',e.message||String(e))}
   if(CL.on&&old)for(const f of (old.f||[]))if(f.path&&!keep.some(k=>k.id===f.id)){try{await CL.sb.storage.from('downloads').remove([f.path])}catch(_){}}
   const o={id:id||uid('TU'),n,d:dd,b,v,f:keep.concat(up),ts:old?old.ts:Date.now()};if(!S.tut)S.tut=[];
   if(old)Object.assign(old,o);else S.tut.push(o);ui.tu=null;ui.tuFiles=[];aud('Guardó un tutorial',n);done(t('Tutorial guardado','Tutorial saved'),1)},
 tudel:async d=>{const x=(S.tut||[]).find(y=>y.id===d.get('id'));if(x&&CL.on)for(const f of (x.f||[]))if(f.path){try{await CL.sb.storage.from('downloads').remove([f.path])}catch(_){}}delFrom('tut',d.get('id'));aud('Eliminó un tutorial','');done(t('Tutorial eliminado','Tutorial deleted'))},
 ln:d=>{const id=d.get('id'),n=(d.get('n')||'').trim(),u=(d.get('u')||'').trim(),dd=(d.get('d')||'').trim();
   if(!/^https:\/\/[^\s"'<>]+$/i.test(u))return err('ln-err',t('El enlace debe empezar por https://','The link must start with https://'));
   if(!S.lnk)S.lnk=[];const old=S.lnk.find(x=>x.id===id);
   if(old)Object.assign(old,{n,u,d:dd});else S.lnk.push({id:uid('LN'),n,u,d:dd,ts:Date.now()});
   ui.ln=null;aud('Guardó un enlace de interés',n);done(t('Enlace guardado','Link saved'),1)},
 lndel:d=>{delFrom('lnk',d.get('id'));aud('Eliminó un enlace de interés','');done(t('Enlace eliminado','Link deleted'))}
});

document.addEventListener('change',e=>{const x=e.target;if(x.id!=='tufile')return;const fs=[...(x.files||[])],i=document.getElementById('tu-info'),ok=[],no=[];
  fs.forEach(f=>{if(!tufKind(f))no.push(f.name+' ('+t('tipo no permitido','type not allowed')+')');else if(f.size>(CL.on?DLMAX:DLMAXLOCAL))no.push(f.name+' ('+t('demasiado grande','too large')+')');else ok.push({file:f})});
  ui.tuFiles=ok;if(i)i.textContent=(ok.length?t('Se subirán al guardar: ','They will be uploaded on save: ')+ok.map(y=>y.file.name+' ('+fsz(y.file.size)+')').join(', '):'')+(no.length?(ok.length?' · ':'')+t('Rechazados: ','Rejected: ')+no.join(', '):'');if(!ok.length)x.value=''});

/* ---------- registro en menús y rutas ---------- */
POR['p-tutoriales']=vPTut;POR['p-enlaces']=vPEnlaces;STF['s-enlaces']=vSEnlaces;SPERM['s-enlaces']='noticias';POR['p-sugerencias']=()=>vSoporte('sug');STF['s-tutoriales']=vSTut;SPERM['s-tutoriales']='soporte';
Object.assign(TABL,{'p-tutoriales':['Tutoriales','Tutorials'],'p-enlaces':['Enlaces de interés y herramientas','Useful links and tools'],'p-sugerencias':['Sugerencias','Suggestions'],'s-tutoriales':['Tutoriales','Tutorials'],'s-enlaces':['Enlaces de interés','Useful links']});
{const a=PTG.find(y=>y[0]==='p-soporte');if(a){const i=a[2].indexOf('p-soporte')+1;['p-sugerencias','p-tutoriales'].forEach((k,j)=>{if(!a[2].includes(k))a[2].splice(i+j,0,k)})}
 sgAdd('s-tickets','s-tutoriales');sgAdd('s-noticias','s-enlaces')}
