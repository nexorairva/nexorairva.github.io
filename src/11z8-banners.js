/* ----- Banners: generador (Staff → Noticias) y subida de banner en noticias y tours -----
   Banner = imagen 1200×630 (JPEG). En la nube se sube al bucket público «downloads» y se guarda solo la URL;
   sin nube se guarda como data URI. Campo `banner` en la noticia (S.news) y en el tour (S.tours). */
const BN_W=1200,BN_H=630;
const BN_DEF={t:'Nuevo tour',s:'NEXORA AIR',tag:'TOURS',c1:'#0d5a2e',c2:'#04140b',ang:'diag',logo:'1',img:'',veil:'45',font:'sans',fc:'#ffffff',ac:'#7ED321',al:'l',sz:'m'};
/* tipografías del banner (solo las que traen todos los sistemas, para que se vea igual en cualquier equipo) */
const BN_FONTS={sans:['Moderna','Arial,Helvetica,sans-serif',800],serif:['Clásica','Georgia,"Times New Roman",serif',700],round:['Redondeada','"Trebuchet MS",Verdana,sans-serif',800],cond:['Condensada','Impact,"Arial Narrow",sans-serif',400],mono:['Máquina','"Courier New",Courier,monospace',700],elegant:['Elegante','Palatino,"Palatino Linotype","Book Antiqua",serif',700]};
const bnS=()=>(ui.bn=ui.bn||Object.assign({},BN_DEF));
const bnX=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const bnOk=u=>typeof u==='string'&&(/^data:image\/(jpeg|png|webp);base64,/i.test(u)||/^https:\/\/[^\s"'<>]+$/i.test(u));
const bnImg=(u,alt='',c='')=>bnOk(u)?`<img class="bnr${c?' '+c:''}" src="${esc(u)}" alt="${esc(alt)}" loading="lazy">`:'';
function bnWrap(txt,max,n){const w=String(txt||'').split(/\s+/).filter(Boolean),L=[];let c='';w.forEach(x=>{if((c+' '+x).trim().length>max&&c){L.push(c);c=x}else c=(c+' '+x).trim()});if(c)L.push(c);return L.slice(0,n)}
function bnSvg(o0){const o=o0||bnS(),g={diag:['0','0','1','1'],vert:['0','0','0','1'],horiz:['0','0','1','0']}[o.ang]||['0','0','1','1'],F=BN_FONTS[o.font]||BN_FONTS.sans,ff=F[1].replace(/"/g,"'"),fw=F[2],
  fc=/^#[0-9a-f]{6}$/i.test(o.fc)?o.fc:'#ffffff',ac=/^#[0-9a-f]{6}$/i.test(o.ac)?o.ac:'#7ED321',C=o.al==='c',X=C?600:80,A=C?' text-anchor="middle"':'',k={s:.8,m:1,l:1.15}[o.sz]||1;
  const tl=bnWrap(o.t,Math.round((o.t.length>26?22:16)/k),3),fs=Math.round((tl.length>2?84:tl.length>1?100:118)*k),y0=330-(tl.length-1)*fs*.5+fs*.3;
  const tt=tl.map((l,i)=>`<text x="${X}" y="${Math.round(y0+i*fs*1.05)}"${A} font-family="${ff}" font-weight="${fw}" font-size="${fs}" fill="${fc}">${bnX(l)}</text>`).join('');
  const tag=(o.tag||'').toUpperCase().slice(0,24),tw=Math.max(120,tag.length*19+44),tx=C?600-tw/2:80;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BN_W}" height="${BN_H}" viewBox="0 0 ${BN_W} ${BN_H}"><defs><linearGradient id="bng" x1="${g[0]}" y1="${g[1]}" x2="${g[2]}" y2="${g[3]}"><stop offset="0" stop-color="${o.c1}"/><stop offset="1" stop-color="${o.c2}"/></linearGradient><linearGradient id="bnv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="${(+o.veil||0)/100}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
<rect width="${BN_W}" height="${BN_H}" fill="url(#bng)"/>${o.img?`<image href="${o.img}" width="${BN_W}" height="${BN_H}" preserveAspectRatio="xMidYMid slice"/><rect width="${BN_W}" height="${BN_H}" fill="url(#bnv)"/>`:`<g stroke="#fff" stroke-opacity=".07" stroke-width="2" fill="none"><circle cx="1020" cy="120" r="260"/><circle cx="1020" cy="120" r="380"/><circle cx="1020" cy="120" r="500"/></g>`}
<rect x="0" y="0" width="14" height="${BN_H}" fill="${ac}"/>
${tag?`<rect x="${tx}" y="70" width="${tw}" height="46" rx="23" fill="${ac}"/><text x="${tx+tw/2}" y="102" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="24" letter-spacing="3" fill="#06140a">${bnX(tag)}</text>`:''}
${tt}${o.s?`<text x="${C?600:82}" y="${Math.round(y0+(tl.length-1)*fs*1.05+64)}"${A} font-family="${ff}" font-weight="500" font-size="40" fill="${fc}" fill-opacity=".88">${bnX(o.s.slice(0,60))}</text>`:''}
${o.logo==='1'?`<text x="80" y="570" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="34" letter-spacing="6" fill="#fff">NEXORA <tspan fill="${ac}">AIR</tspan></text><text x="1120" y="570" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-weight="600" font-size="26" letter-spacing="3" fill="#fff" fill-opacity=".7">NXR · ND · NEXO</text>`:''}</svg>`}
const bnCanvas=o=>new Promise(ok=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=BN_W;c.height=BN_H;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,BN_W,BN_H);x.drawImage(im,0,0,BN_W,BN_H);ok(c)};im.onerror=()=>ok(null);im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(bnSvg(o))});
const bnBlob=c=>new Promise(ok=>c.toBlob(b=>ok(b),'image/jpeg',.88));
/* Reduce una imagen subida (PNG/JPG/WebP) a ≤1200 px de ancho y la devuelve como Blob JPEG */
function bnShrink(file,maxW=BN_W){return new Promise(res=>{if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))return res(null);const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,maxW/im.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>res(b),'image/jpeg',.85)};im.onerror=()=>res(null);im.src=fr.result};fr.onerror=()=>res(null);fr.readAsDataURL(file)})}
const bnData=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)});
/* Guarda el banner: nube → bucket «downloads» (URL pública); sin nube → data URI */
async function bnStore(blob){if(!blob)return '';
  if(CL.on){const path='banner-'+Date.now()+'-'+Math.random().toString(36).slice(2,6)+'.jpg',r=await CL.sb.storage.from('downloads').upload(path,blob,{upsert:false,contentType:'image/jpeg'});
    if(!r.error)return CL.sb.storage.from('downloads').getPublicUrl(path).data.publicUrl;toast(t('No se pudo subir al almacenamiento; se guarda dentro de la ficha.','Could not upload to storage; saving inline.'))}
  return bnData(blob)}
/* Campo de subida para los formularios: k = 'n' (noticia) o 't' (tour) */
function bnField(k,cur){return `<div class="full bnf" id="bnf-${k}"><label>${t('Banner (opcional, PNG/JPG/WebP; se ajusta a 1200 px)','Banner (optional, PNG/JPG/WebP; resized to 1200 px)')}<input id="bn-file-${k}" type="file" accept="image/png,image/jpeg,image/webp"></label><div id="bn-prev-${k}" class="bn-prev">${bnPrev(k,cur)}</div></div>`}
const bnPrev=(k,u)=>u?bnImg(u)+`<div><button type="button" class="btn sm bad" data-a="bnrm" data-id="${k}">${t('Quitar banner','Remove banner')}</button></div>`:'';
const bnCur=k=>k==='n'?(ui.nwBn!==undefined?ui.nwBn:((ui.nw&&ui.nw.banner)||'')):k==='e'?(ui.evBn||''):k==='v'?(ui.evdBn||''):((ui.tb&&ui.tb.banner)||'');
function bnSet(k,u){if(k==='n')ui.nwBn=u;else if(k==='e')ui.evBn=u;else if(k==='v')ui.evdBn=u;else{ui.tb=ui.tb||tbNew();ui.tb.banner=u}const p=document.getElementById('bn-prev-'+k);if(p)p.innerHTML=bnPrev(k,u)}
const bnD=()=>(ui.bnT=ui.bnT||{k:'n',id:''});
const bnList=k=>k==='n'?S.news.slice().reverse().map(x=>[x.id,x.n,x.banner]):k==='t'?(S.tours||[]).map(x=>[x.id,x.n,x.banner]):(S.events||[]).map(x=>[x.id,x.n,x.banner]);
const bnDOpts=()=>{const d=bnD();return `<option value="">${d.k==='n'?t('— Nueva noticia (formulario de abajo) —','— New news item (form below) —'):d.k==='t'?t('— Nuevo tour (editor de tours) —','— New tour (tour editor) —'):t('— Nuevo evento (formulario de eventos) —','— New event (event form) —')}</option>`+bnList(d.k).map(([id,n,b])=>`<option value="${esc(id)}" ${d.id===id?'selected':''}>${esc(n)}${b?' 🖼':''}</option>`).join('')};
const bnDInfo=()=>{const d=bnD();if(!d.id)return d.k==='n'?t('El banner se pondrá en el formulario de la noticia nueva; escribe el título y publica.','The banner goes into the new-news form; write the title and publish.'):d.k==='t'?t('El banner se pondrá en el editor de un tour nuevo (Staff → Operaciones → Tours); ponle nombre y guarda.','The banner goes into the new-tour editor (Staff → Operations → Tours); name it and save.'):t('El banner se pondrá en el formulario de evento nuevo (Staff → Operaciones → Eventos); rellénalo y crea el evento.','The banner goes into the new-event form (Staff → Operations → Events); fill it in and create the event.');
  const it=bnList(d.k).find(x=>x[0]===d.id);return it&&it[2]?t('Ese elemento ya tiene banner: se sustituirá. Se guarda al momento.','That item already has a banner: it will be replaced. Saved immediately.'):t('Se guardará al momento en el elemento elegido.','It is saved immediately on the chosen item.')};
function bnCard(){const o=bnS(),c=(k,l)=>`<label>${l}<input type="color" data-bn="${k}" value="${esc(o[k])}" style="height:42px;padding:3px;cursor:pointer;background:#06100a"></label>`;
  return card(t('Generador de banners','Banner generator'),`<div class="pad" style="display:grid;grid-template-columns:minmax(240px,1fr) minmax(260px,1.2fr);gap:20px;align-items:start"><div class="form" style="grid-template-columns:1fr 1fr">
  <label class="full">${t('Título','Title')}<input type="text" data-bn="t" maxlength="60" value="${esc(o.t)}"></label>
  <label class="full">${t('Subtítulo','Subtitle')}<input type="text" data-bn="s" maxlength="60" value="${esc(o.s)}"></label>
  <label>${t('Etiqueta','Tag')}<input type="text" data-bn="tag" maxlength="24" value="${esc(o.tag)}" placeholder="TOURS · EVENTO · NOTICIA"></label>
  <label>${t('Degradado','Gradient')}<select data-bn="ang">${[['diag',t('Diagonal','Diagonal')],['vert',t('Vertical','Vertical')],['horiz',t('Horizontal','Horizontal')]].map(([v,l])=>`<option value="${v}" ${o.ang===v?'selected':''}>${l}</option>`).join('')}</select></label>
  ${c('c1',t('Color 1','Colour 1'))}${c('c2',t('Color 2','Colour 2'))}
  ${c('fc',t('Color del texto','Text colour'))}${c('ac',t('Color de acento (etiqueta y barra)','Accent colour (tag and bar)'))}
  <label>${t('Tipo de letra','Font')}<select data-bn="font">${Object.entries(BN_FONTS).map(([v,f])=>`<option value="${v}" ${o.font===v?'selected':''}>${f[0]}</option>`).join('')}</select></label>
  <label>${t('Tamaño del título','Title size')}<select data-bn="sz">${[['s',t('Pequeño','Small')],['m',t('Normal','Normal')],['l',t('Grande','Large')]].map(([v,l])=>`<option value="${v}" ${o.sz===v?'selected':''}>${l}</option>`).join('')}</select></label>
  <label>${t('Alineación','Alignment')}<select data-bn="al">${[['l',t('Izquierda','Left')],['c',t('Centrado','Centred')]].map(([v,l])=>`<option value="${v}" ${o.al===v?'selected':''}>${l}</option>`).join('')}</select></label>
  <label>${t('Logo NEXORA AIR','NEXORA AIR logo')}<select data-bn="logo"><option value="1" ${o.logo==='1'?'selected':''}>${t('Mostrar','Show')}</option><option value="0" ${o.logo!=='1'?'selected':''}>${t('Ocultar','Hide')}</option></select></label>
  <label>${t('Oscurecer imagen (izquierda)','Darken image (left)')}<input type="range" data-bn="veil" min="0" max="80" value="${esc(o.veil)}"></label>
  <label class="full">${t('Imagen de fondo (opcional)','Background image (optional)')}<input id="bn-img" type="file" accept="image/png,image/jpeg,image/webp"></label>
  <div class="full" style="display:grid;grid-template-columns:1fr 2fr;gap:10px"><label>${t('Asignar a','Assign to')}<select data-bnd="k">${[['n',t('Noticia','News')],['t','Tour'],['e',t('Evento','Event')]].map(([v,l])=>`<option value="${v}" ${bnD().k===v?'selected':''}>${l}</option>`).join('')}</select></label><label>${t('Elemento','Item')}<select data-bnd="id" id="bn-dest-id">${bnDOpts()}</select></label></div>
  <p class="muted full" id="bn-dest-info" style="margin:0">${bnDInfo()}</p>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Asignar banner','Assign banner'),'bnasg','','pri')}${btn(t('Descargar JPG','Download JPG'),'bndl','','sm')}${o.img?btn(t('Quitar fondo','Remove background'),'bnnoimg','','sm bad'):''}${btn(t('Restablecer','Reset'),'bnreset','','sm')}</div>
  <p class="muted full" style="margin:0">${t('Consejo: usa imágenes que tengas derecho a publicar. El banner se genera a 1200×630.','Tip: use images you have the right to publish. The banner is generated at 1200×630.')}</p></div>
  <div><div id="bn-pv" style="border-radius:12px;overflow:hidden;line-height:0;background:#000">${bnSvgPv()}</div></div></div>`)}
const bnSvgPv=()=>bnSvg().replace(/ width="1200" height="630"/,' style="width:100%;height:auto;display:block"');
function bnLive(){const a=document.getElementById('bn-pv');if(a)a.innerHTML=bnSvgPv()}
document.addEventListener('input',e=>{const x=e.target;if(!x||!x.dataset||x.dataset.bn===undefined)return;bnS()[x.dataset.bn]=x.value;bnLive()});
document.addEventListener('change',async e=>{const x=e.target;if(!x)return;
  if(x.dataset&&x.dataset.bnd!==undefined){const d=bnD();if(x.dataset.bnd==='k'){d.k=x.value;d.id=''}else d.id=x.value;const s2=document.getElementById('bn-dest-id'),i=document.getElementById('bn-dest-info');if(s2)s2.innerHTML=bnDOpts();if(i)i.textContent=bnDInfo();return}
  if(x.dataset&&x.dataset.bn!==undefined){bnS()[x.dataset.bn]=x.value;bnLive();return}
  if(x.id==='bn-img'&&x.files&&x.files[0]){const b=await bnShrink(x.files[0]);x.value='';if(!b)return toast(t('Solo se admiten imágenes PNG, JPG o WebP.','Only PNG, JPG or WebP images are accepted.'));bnS().img=await bnData(b);render();return}
  const m=/^bn-file-([ntev])$/.exec(x.id||'');if(m&&x.files&&x.files[0]){const b=await bnShrink(x.files[0]);x.value='';if(!b)return toast(t('Solo se admiten imágenes PNG, JPG o WebP.','Only PNG, JPG or WebP images are accepted.'));
    const p=document.getElementById('bn-prev-'+m[1]);if(p)p.innerHTML='<span class="muted">'+t('Subiendo…','Uploading…')+'</span>';
    try{bnSet(m[1],await bnStore(b))}catch(er){bnSet(m[1],bnCur(m[1]));toast(t('No se pudo cargar la imagen.','Could not load the image.'))}}});
async function bnMake(){const c=await bnCanvas();if(!c){toast(t('No se pudo generar el banner.','Could not generate the banner.'));return null}return bnBlob(c)}
Object.assign(A,{
 bnasg:async()=>{const d=bnD();if(!can(d.k==='n'?'noticias':'operaciones'))return toast(t('Con tu rol no puedes asignar banners a esto. Descarga el JPG y pásaselo a quien lo publique.','Your role cannot assign banners here. Download the JPG and pass it to whoever publishes it.'));const b=await bnMake();if(!b)return;const u=await bnStore(b);if(!u)return;
  if(!d.id){ if(d.k==='n'){bnSet('n',u);const f=document.getElementById('bnf-n');if(f)f.scrollIntoView({behavior:'smooth',block:'center'});toast(t('Banner puesto en el formulario de la noticia (Staff → Noticias). Escribe el título y publica.','Banner set in the news form (Staff → News). Write the title and publish.'))}
    else if(d.k==='t'){if(!ui.tb||ui.tb.id)ui.tb=tbNew();ui.tb.banner=u;toast(t('Banner puesto en el editor de un tour nuevo (Staff → Operaciones → Tours).','Banner set in the new-tour editor (Staff → Operations → Tours).'))}
    else{bnSet('e',u);toast(t('Banner puesto en el formulario de evento nuevo (Staff → Operaciones → Eventos).','Banner set in the new-event form (Staff → Operations → Events).'))}return}
  const it=d.k==='n'?S.news.find(x=>x.id===d.id):d.k==='t'?(S.tours||[]).find(x=>x.id===d.id):(S.events||[]).find(x=>x.id===d.id);if(!it)return toast(t('No se encuentra ese elemento.','Item not found.'));
  it.banner=u;if(d.k==='n'&&ui.nw&&ui.nw.id===it.id)ui.nw.banner=u,ui.nwBn=undefined;if(d.k==='t'&&ui.tb&&ui.tb.id===it.id)ui.tb.banner=u;if(d.k==='t')TOURS=S.tours;
  aud('Asignó un banner',(d.k==='n'?'Noticia: ':d.k==='t'?'Tour: ':'Evento: ')+it.n);done(t('Banner asignado a «','Banner assigned to «')+it.n+'»')},
 bndl:async()=>{const b=await bnMake();if(b)saveBlob(b,'banner-'+((bnS().t||'nuevo').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'nuevo')+'.jpg')},
 bnnoimg:()=>{bnS().img='';render()},bnreset:()=>{ui.bn=Object.assign({},BN_DEF);render()},
 bnrm:k=>{bnSet(k,'')}
});

/* Banner de un tour para los listados: el subido por el staff; si no tiene, uno generado con su nombre (así nunca queda hueco) */
const tourBnO=x=>Object.assign({},BN_DEF,{t:x.n,s:x.type==='permanent'?'':(x.from||x.to?dRange(x.from,x.to):''),tag:'TOUR',img:''});
const tourBnImg=(x,c='')=>bnOk(x.banner)?bnImg(x.banner,x.n,c):`<img class="bnr${c?' '+c:''}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(bnSvg(tourBnO(x)))}" alt="${esc(x.n)}" loading="lazy">`;
