
/* ===== Portal del piloto: Remarks, Tutoriales (con vídeo), Sugerencias y Enlaces de interés ===== */

/* ---------- Remarks ---------- */
const RMK=[['flight',['Vuelo oficial','Official flight']],['ff',['Free flight y charter','Free flight and charter']],['tour',['Tour','Tour']],['event',['Evento','Event']],['special',['Especial','Special']]];
function vPRemarks(){const p=me(),id=p.id,radio=radioCs({no:id});
  return head('Remarks',t('Cópialos en el campo de remarks de tu plan de vuelo. Al generar el briefing con el botón de SimBrief de tu caso operacional ya van rellenos.','Paste them in the remarks field of your flight plan. When you generate the briefing with the SimBrief button in your operational case they are already filled in.'))+
  card(t('Tu indicativo','Your callsign'),`<div class="list"><div><span>${t('Indicativo en el plan de vuelo','Flight plan callsign')}</span><b class="mono">${esc(id)}</b></div><div><span>${t('Indicativo por radio','Radio callsign')}</span><b class="mono">${esc(radio)}</b></div></div>`)+
  `<div class="grid">${RMK.map(r=>{const v=(S.remarks||{})[r[0]]||'';return v?`<div class="card pad stack"><h3>${t(...r[1])}</h3><p class="mono" style="padding:10px;border:1px solid var(--line);border-radius:8px;word-break:break-word">${esc(v)}</p>${btn(t('Copiar remark','Copy remark'),'copy',v,'sm pri')}</div>`:''}).join('')}</div>`}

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
 ['Volar con tu indicativo','Cómo conectarte para que te reconozcamos.','Conéctate a la red de vuelo de tu reserva con el indicativo NXR + tu ID (por ejemplo NXR101). Por radio, el indicativo de la aerolínea es NEXO. Nuestro sistema te reconoce solo: no tienes que hacer nada más. Mira la sección Remarks para copiar los remarks de tu plan.'],
 ['Cómo se valida tu vuelo','Sin papeleo: lo hacemos nosotros.','Cuando cierras el vuelo en la red, lo cerramos y validamos automáticamente (con un margen de unos minutos). Si la ruta no es la reservada o algo no cuadra, pasa a revisión del staff. Los vuelos validados se añaden a tu logbook y suman horas, puntos y progreso.']];
function vPTut(){const L=(S.tut||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Tutoriales','Tutorials'),t('Guías y vídeos para sacar el máximo partido a NEXORA AIR.','Guides and videos to get the most out of NEXORA AIR.'))+
  (L.length?L.map(x=>`<details class="card pad" ${L.length===1?'open':''}><summary><b>${esc(x.n)}</b>${x.d?` <span class="muted">· ${esc(x.d)}</span>`:''}${(x.v||[]).length?` <span class="pill acc">▶ ${x.v.length}</span>`:''}</summary>${x.b?`<p style="white-space:pre-wrap;margin-top:10px">${esc(x.b)}</p>`:''}<div class="stack" style="margin-top:10px">${(x.v||[]).map(vidHtml).join('')}</div></details>`).join(''):card('',`<div class="empty">${t('Aún no hay tutoriales. El staff los publicará aquí.','There are no tutorials yet. The staff will publish them here.')}</div>`))}
function vSTut(){const e=ui.tu||null,L=(S.tut||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Tutoriales','Tutorials'),t('Guías para los pilotos. Los vídeos se añaden por enlace (YouTube, Vimeo o un archivo .mp4 alojado en otra web).','Guides for pilots. Videos are added by link (YouTube, Vimeo or an .mp4 file hosted elsewhere).'),!L.length?btn(t('Cargar tutoriales básicos','Load starter tutorials'),'tustart','','sm'):'')+
  (L.length?card(L.length+' '+t('tutoriales','tutorials'),tbl([t('Título','Title'),t('Vídeos','Videos'),''],L.map(x=>[esc(x.n),(x.v||[]).length,`<span class="nw">${ico2('tuedit',x.id,t('Editar','Edit'),'✎')} ${ico2('tudel',x.id,t('Eliminar','Delete'),'🗑','bad')}</span>`]))):card('',`<div class="empty">${t('Aún no hay tutoriales.','No tutorials yet.')}</div>`))+
  `<form data-f="tu" class="card form pad"><h2 class="full">${e?t('Editar tutorial','Edit tutorial'):t('Nuevo tutorial','New tutorial')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('tu','n',t('Título','Title'),'text','required maxlength="80"',e?e.n:'')}${fld('tu','d',t('Descripción breve (opcional)','Short description (optional)'),'text','maxlength="120"',e?e.d||'':'')}${ta('tu','b',t('Texto (opcional)','Text (optional)'),e?e.b||'':'','maxlength="4000" rows="6"')}${ta('tu','v',t('Vídeos: un enlace por línea (YouTube, Vimeo o .mp4)','Videos: one link per line (YouTube, Vimeo or .mp4)'),e?(e.v||[]).join('\n'):'','rows="3" placeholder="https://www.youtube.com/watch?v=…"')}<div class="full err" id="tu-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Publicar','Publish')}</button>${e?btn(t('Cancelar','Cancel'),'tucancel','','sm'):''}</div></form>`}

/* ---------- Enlaces de interés ---------- */
function vPEnlaces(){const L=(S.lnk||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Enlaces de interés','Useful links'),t('Páginas recomendadas por el staff.','Pages recommended by the staff.'))+
  (L.length?`<div class="grid">${L.map(x=>`<div class="card pad stack"><h3>${esc(x.n)}</h3>${x.d?`<p class="muted">${esc(x.d)}</p>`:''}<a class="btn sm pri" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${t('Abrir enlace','Open link')} ↗</a></div>`).join('')}</div>`:card('',`<div class="empty">${t('Aún no hay enlaces.','No links yet.')}</div>`))}
function vSEnlaces(){const e=ui.ln||null,L=(S.lnk||[]).slice().sort((a,b)=>a.ts-b.ts);
  return head(t('Enlaces de interés','Useful links'),t('Páginas interesantes para los pilotos (cartas, tráfico, meteorología…). Solo enlaces https.','Interesting pages for pilots (charts, traffic, weather…). https links only.'))+
  card(L.length+' '+t('enlaces','links'),tbl([t('Título','Title'),t('Enlace','Link'),''],L.map(x=>[esc(x.n),`<span class="mono">${esc(x.u.slice(0,50))}</span>`,`<span class="nw">${ico2('lnedit',x.id,t('Editar','Edit'),'✎')} ${ico2('lndel',x.id,t('Eliminar','Delete'),'🗑','bad')}</span>`]),t('Sin enlaces.','No links.')))+
  `<form data-f="ln" class="card form pad"><h2 class="full">${e?t('Editar enlace','Edit link'):t('Nuevo enlace','New link')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${fld('ln','n',t('Título','Title'),'text','required maxlength="60"',e?e.n:'')}${fld('ln','u',t('Dirección (https://…)','Address (https://…)'),'url','required maxlength="300" placeholder="https://"',e?e.u:'')}${fld('ln','d',t('Descripción breve (opcional)','Short description (optional)'),'text','maxlength="120"',e?e.d||'':'')}<div class="full err" id="ln-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'lncancel','','sm'):''}</div></form>`}

Object.assign(A,{
 tuedit:id=>{const x=(S.tut||[]).find(y=>y.id===id);if(!x)return;ui.tu=Object.assign({},x);render();scrollEnd()},tucancel:()=>{ui.tu=null;render()},
 tudel:id=>{const x=(S.tut||[]).find(y=>y.id===id);if(x)confirmModal(t('Eliminar tutorial','Delete tutorial'),t('Se eliminará «','«')+esc(x.n)+t('».','».'),'tudel',id)},
 tustart:()=>{S.tut=TUT0.map((x,i)=>({id:uid('TU'),n:x[0],d:x[1],b:x[2],v:[],ts:Date.now()+i}));aud('Cargó los tutoriales básicos','');done('',1)},
 lnedit:id=>{const x=(S.lnk||[]).find(y=>y.id===id);if(!x)return;ui.ln=Object.assign({},x);render();scrollEnd()},lncancel:()=>{ui.ln=null;render()},
 lndel:id=>{const x=(S.lnk||[]).find(y=>y.id===id);if(x)confirmModal(t('Eliminar enlace','Delete link'),t('Se eliminará «','«')+esc(x.n)+t('».','».'),'lndel',id)}
});
Object.assign(F,{
 tu:d=>{const id=d.get('id'),n=(d.get('n')||'').trim(),b=(d.get('b')||'').trim(),dd=(d.get('d')||'').trim(),v=(d.get('v')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   if(v.length>6)return err('tu-err',t('Máximo 6 vídeos por tutorial.','Maximum 6 videos per tutorial.'));
   const bad=v.find(x=>!vidParse(x));if(bad)return err('tu-err',t('Enlace no válido (debe empezar por https://): ','Invalid link (it must start with https://): ')+bad.slice(0,60));
   if(!b&&!v.length)return err('tu-err',t('Añade un texto o al menos un vídeo.','Add some text or at least one video.'));
   const old=(S.tut||[]).find(x=>x.id===id),o={id:id||uid('TU'),n,d:dd,b,v,ts:old?old.ts:Date.now()};if(!S.tut)S.tut=[];
   if(old)Object.assign(old,o);else S.tut.push(o);ui.tu=null;aud('Guardó un tutorial',n);done(t('Tutorial guardado','Tutorial saved'),1)},
 tudel:d=>{delFrom('tut',d.get('id'));aud('Eliminó un tutorial','');done(t('Tutorial eliminado','Tutorial deleted'))},
 ln:d=>{const id=d.get('id'),n=(d.get('n')||'').trim(),u=(d.get('u')||'').trim(),dd=(d.get('d')||'').trim();
   if(!/^https:\/\/[^\s"'<>]+$/i.test(u))return err('ln-err',t('El enlace debe empezar por https://','The link must start with https://'));
   if(!S.lnk)S.lnk=[];const old=S.lnk.find(x=>x.id===id);
   if(old)Object.assign(old,{n,u,d:dd});else S.lnk.push({id:uid('LN'),n,u,d:dd,ts:Date.now()});
   ui.ln=null;aud('Guardó un enlace de interés',n);done(t('Enlace guardado','Link saved'),1)},
 lndel:d=>{delFrom('lnk',d.get('id'));aud('Eliminó un enlace de interés','');done(t('Enlace eliminado','Link deleted'))}
});

/* ---------- registro en menús y rutas ---------- */
POR['p-remarks']=vPRemarks;POR['p-tutoriales']=vPTut;POR['p-enlaces']=vPEnlaces;STF['s-enlaces']=vSEnlaces;SPERM['s-enlaces']='noticias';POR['p-sugerencias']=()=>vSoporte('sug');STF['s-tutoriales']=vSTut;SPERM['s-tutoriales']='noticias';
Object.assign(TABL,{'p-remarks':['Remarks','Remarks'],'p-tutoriales':['Tutoriales','Tutorials'],'p-enlaces':['Enlaces de interés','Useful links'],'p-sugerencias':['Sugerencias','Suggestions'],'s-tutoriales':['Tutoriales','Tutorials'],'s-enlaces':['Enlaces de interés','Useful links']});
{const a=PTG.find(y=>y[0]==='p-soporte');if(a){const i=a[2].indexOf('p-soporte')+1;['p-sugerencias','p-tutoriales','p-remarks','p-enlaces'].forEach((k,j)=>{if(!a[2].includes(k))a[2].splice(i+j,0,k)})}
 sgAdd('s-noticias','s-tutoriales');sgAdd('s-noticias','s-enlaces')}
