
/* ===== routes, charter, fleet and tour builder actions ===== */
Object.assign(A,{
 rtreset:async()=>{try{localStorage.removeItem('nexora-va-rt')}catch(e){}await loadData();toast(t('Catálogo del sitio restaurado','Site catalogue restored'))},
 rte:id=>{const[a,b,m,tid]=id.split('|');openRoute(a,b,+m,tid||'')},
 rpg:id=>{ui.rt.pg=Math.max(0,ui.rt.pg+(+id));render();window.scrollTo(0,0)},
 gal:id=>{const a=S.fleet.find(x=>x.reg===id);modal(a.reg+' · '+a.name,`<div class="gal">${a.img.map(s=>`<img src="${esc(s)}" alt="">`).join('')}</div>`)},
 fnew:()=>{ui.fd={isNew:true,reg:'',type:Object.keys(TYPES)[0]||'',name:'',desc:'',img:[]};modal(t('Añadir aeronave','Add aircraft'),fdForm())},
 fedit:id=>{const a=S.fleet.find(x=>x.reg===id);ui.fd={isNew:false,reg:a.reg,type:a.type,name:a.name,desc:a.desc||'',img:(a.img||[]).slice()};modal(t('Editar ','Edit ')+a.reg,fdForm())},
 fdel:id=>{if(S.res.some(r=>r.reg===id&&ACTIVE.includes(r.status))){toast(t('Tiene reservas activas.','It has active bookings.'));return}S.fleet=S.fleet.filter(x=>x.reg!==id);aud('Eliminó aeronave',id);done(t('Aeronave eliminada','Aircraft removed'))},
 fdrm:id=>{ui.fd.img.splice(+id,1);$('#fd-gal').innerHTML=fdGal()},
 tbnew:()=>{ui.tb=tbNew();render()},
 tbedit:id=>{ui.tb=JSON.parse(JSON.stringify(S.tours.find(x=>x.id===id)));ui.tb.fromD=dIso(ui.tb.from);ui.tb.toD=dIso(ui.tb.to);render();window.scrollTo(0,document.body.scrollHeight)},
 tbdel:id=>{S.tours=S.tours.filter(x=>x.id!==id);TOURS=S.tours;if(ui.tb&&ui.tb.id===id)ui.tb=null;settle();aud('Eliminó tour',id);done(t('Tour eliminado','Tour deleted'))},
 tbst:()=>{ui.tb.stages.push([]);render()},
 tbrev:()=>{const l=ui.tb.stages[ui.tb.stages.length-1]||[];ui.tb.stages.push(l.map(r=>[r[1],r[0]]));render()},
 tbsr:id=>{const D=ui.tb,i=+id;D.stages.splice(i,1);if(D.sx)D.sx.splice(i,1);
   if(D.edit){if(D.edit.i===i)D.edit=null;else if(D.edit.i>i)D.edit={i:D.edit.i-1,j:D.edit.j}}
   const o=D.draft||{},n={};Object.keys(o).forEach(k=>{const m=/^(tb[ft]-)(\d+)$/.exec(k);if(!m)return;const q=+m[2];if(q<i)n[k]=o[k];else if(q>i)n[m[1]+(q-1)]=o[k]});D.draft=n;render()},
 tbrm:id=>{const[i,j]=id.split(':').map(Number),D=ui.tb;D.stages[i].splice(j,1);if(D.edit&&D.edit.i===i){if(D.edit.j===j){D.edit=null;if(D.draft){delete D.draft['tbf-'+i];delete D.draft['tbt-'+i]}}else if(D.edit.j>j)D.edit={i,j:D.edit.j-1}}render()},
 tbrt:id=>{const a=icaoOf(norm($('#tbf-'+id).value)),b=icaoOf(norm($('#tbt-'+id).value));
  if(!/^[A-Z]{3,4}$/.test(a)||!/^[A-Z]{3,4}$/.test(b)||a===b){toast(t('Indica dos aeropuertos distintos (código OACI).','Enter two different airports (ICAO code).'));return}
  if(!apKnown(a)||!apKnown(b))toast(t('Aviso: sin coordenadas para ','Note: no coordinates for ')+(!apKnown(a)?a:b)+t('. La ruta se guarda igualmente.','. The route is saved anyway.'));
  const D=ui.tb,e=D.edit;if(e&&e.i===+id&&D.stages[e.i]&&D.stages[e.i][e.j])D.stages[e.i][e.j]=[a,b];else D.stages[+id].push([a,b]);
  D.edit=null;if(D.draft){delete D.draft['tbf-'+id];delete D.draft['tbt-'+id]}render()},
 tbre:id=>{const[i,j]=id.split(':').map(Number),r=ui.tb.stages[i]&&ui.tb.stages[i][j];if(!r)return;ui.tb.edit={i,j};ui.tb.draft=ui.tb.draft||{};ui.tb.draft['tbf-'+i]=r[0];ui.tb.draft['tbt-'+i]=r[1];render()},
 tbrc:id=>{const D=ui.tb;D.edit=null;if(D.draft){delete D.draft['tbf-'+id];delete D.draft['tbt-'+id]}render()}});
/* lo escrito en los cuadros de ruta no se pierde al añadir etapas o rutas en otra etapa */
document.addEventListener('input',e=>{const x=e.target;if(ui.tb&&x&&/^tb[ft]-\d+$/.test(x.id||'')){ui.tb.draft=ui.tb.draft||{};ui.tb.draft[x.id]=x.value}});
Object.assign(F,{
 rtf:d=>{['a','b','type','hub','max','tm','sort'].forEach(k=>ui.rt[k]=d.get(k)||'');ui.rt.ok=d.get('ok')?'1':'';ui.rt.pg=0;render()},
 tsb:(d,f)=>{const[a,b]=f.dataset.id.split('|'),p=me(),tid=f.dataset.tour||'',tr=tid?TOURS.find(y=>y.id===tid):null;
  if(!p||!tr||!(S.enroll[p.id]||{})[tid])return toast(t('Ese tour ya no está disponible para ti.','That tour is no longer available to you.'));
  const nmr=dist(a,b),tys=compat(nmr,+f.dataset.mask||0).filter(k=>stAcOk(tr,a,b,k)),pk=pickAc(d,tys,nmr);if(pk.bad)return acPopup(pk.bad,a+'|'+b+'|'+(+f.dataset.mask||0)+'|'+tid);
  const own=String(pk.reg).indexOf('own:')===0,ac=own?{type:pk.reg.slice(4)}:S.fleet.find(x=>x.reg===pk.reg);if(!ac)return toast(t('No se encontró esa aeronave.','That aircraft was not found.'));
  /* plan de vuelo directo: no se crea reserva; solo se prepara el enlace de SimBrief con el remark del tour y su LEG */
  const r={pilot:p.id,kind:'route',no:p.id,from:icaoOf(a),to:icaoOf(b),fromI:icaoOf(a),toI:icaoOf(b),type:ac.type,reg:own?'':pk.reg,status:'reserved',depTs:Date.now()},rm=remD(remOf(r)),url=sbLink(r);
  try{window.open(url,'_blank','noopener')}catch(e){}
  modal(t('Plan de vuelo de la etapa','Leg flight plan'),`<div class="pad stack"><p style="margin:0"><b>LEG ${r.leg||'?'}</b> · ${esc(icaoOf(a))} → ${esc(icaoOf(b))} · ${esc(tr.n)}</p><p class="muted" style="margin:0">${t('Se ha abierto SimBrief en otra pestaña. Si no se abrió, usa el botón. Presenta el plan en IVAO o VATSIM con este remark en Observaciones; sin él, la etapa no cuenta.','SimBrief opened in another tab. If it did not, use the button. File the plan on IVAO or VATSIM with this remark in Remarks; without it the leg does not count.')}</p><p style="margin:0;word-break:break-word"><code class="mono">${esc(rm)}</code></p><div style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Copiar remark','Copy remark'),'copy',rm,'sm')} <a class="btn pri sm" href="${esc(url)}" target="_blank" rel="noopener">${t('Abrir SimBrief','Open SimBrief')}</a> ${btn(t('Cerrar','Close'),'xm','','sm')}</div></div>`)},
 rte:(d,f)=>{const[a,b]=f.dataset.id.split('|'),p=me();if(holds(p.id).length>=3)return toast(t('Máximo 3 rutas reservadas a la vez.','Maximum 3 held routes at a time.'));
  const tid=f.dataset.tour||'',tr=tid?TOURS.find(y=>y.id===tid):null;if(tid&&(!tr||!(S.enroll[p.id]||{})[tid]))return toast(t('Ese tour ya no está disponible para ti.','That tour is no longer available to you.'));
  const nmr=dist(a,b),tys=compat(nmr,+f.dataset.mask||0).filter(k=>!tr||stAcOk(tr,a,b,k)),pk=pickAc(d,tys,nmr);if(pk.bad)return acPopup(pk.bad,a+'|'+b+'|'+(+f.dataset.mask||0)+(tid?'|'+tid:''));
  const rr=mkRes(p,'route',a,b,pk.reg,'',24);save();modal();go('p-caso');setTimeout(()=>radioNotice(rr),60);toast(t('Ruta reservada durante 24 horas.','Route booked for 24 hours.'))},
 cht:d=>{const a=norm(d.get('from')),b=norm(d.get('to')),pk=pickAc(d,Object.keys(TYPES));if(pk.bad)return acPopup(pk.bad);
  const rg=pk.reg,ac=rg.indexOf('own:')===0?{type:rg.slice(4),reg:rg}:S.fleet.find(x=>x.reg===rg);if(!ac)return err('cht-err',t('Elige una aeronave válida.','Choose a valid aircraft.'));
  if(!apKnown(a)||!apKnown(b))return err('cht-err',t('No conozco las coordenadas de ','I do not know the coordinates of ')+(!apKnown(a)?a:b)+t('. Un administrador puede importar airports.dat.','. An admin can import airports.dat.'));
  if(a===b)return err('cht-err',t('Salida y destino deben ser distintos.','Departure and destination must differ.'));const nm=dist(a,b);
  if(nm>TYPES[ac.type].r*.9)return err('cht-err',t('Ese avión no alcanza ','That aircraft cannot fly ')+nf(nm)+' nm.');
  {const rr=mkRes(me(),'free',a,b,ac.reg,'',0);save();go('p-caso');setTimeout(()=>radioNotice(rr),60)}toast(t('Charter creado. Genera ahora el briefing en SimBrief.','Charter created. Generate the briefing in SimBrief now.'))},
 dfleet:d=>{const D=ui.fd,name=d.get('name').trim(),desc=d.get('desc').trim();
  if(D.isNew){const reg=d.get('reg').toUpperCase();if(S.fleet.some(x=>x.reg===reg))return err('dfleet-err',t('Esa matrícula ya existe.','That registration already exists.'));S.fleet.push({reg,type:d.get('type'),name,desc,img:D.img.slice()});aud('Añadió aeronave',reg)}
  else{const a=S.fleet.find(x=>x.reg===D.reg);a.name=name;a.desc=desc;a.img=D.img.slice();sbvSave(a,d.get('sbv'));aud('Actualizó aeronave',D.reg)}
  ui.fd=null;done(t('Flota actualizada','Fleet updated'))},
 tb:(d)=>{const D=ui.tb;if(!D.n.trim())return err('tb-err',t('Pon un nombre al tour.','Give the tour a name.'));if(!D.stages.length||D.stages.some(s=>!s.length))return err('tb-err',t('Cada etapa necesita al menos una ruta.','Each stage needs at least one route.'));
  const fr=dayS(D.fromD),to=dayE(D.toD);if(D.type!=='permanent'&&(!fr||!to))return err('tb-err',t('Indica el día de inicio y el de fin del tour.','Enter the start and end day of the tour.'));if(fr&&to&&to<fr)return err('tb-err',t('El día de fin no puede ser anterior al de inicio.','The end day cannot be before the start day.'));
  const sx=D.stages.map((_,j)=>{const q=(D.sx||[])[j]||{};return{ac:q.ac||undefined,fr:q.fr||undefined}}),o={id:D.id||uid('t'),n:D.n.trim(),type:D.type,ac:D.ac||undefined,sx:sx.some(q=>q.ac||q.fr)?sx:undefined,pts:+D.pts||0,xp:+D.xp||0,remark:(D.remark||'').trim()||undefined,red:D.red==='IVAO'||D.red==='VATSIM'?D.red:undefined,rw:D.rw||undefined,banner:D.banner||undefined,stages:D.stages,from:fr||undefined,to:to||undefined};
  const i=S.tours.findIndex(x=>x.id===o.id);if(i>=0)S.tours[i]=o;else S.tours.push(o);TOURS=S.tours;ui.tb=null;settle();aud('Guardó tour',o.n);done(t('Tour guardado','Tour saved'))}});
document.addEventListener('input',e=>{const f=e.target.closest('form[data-f="tb"]');if(f&&e.target.name&&ui.tb){const k=e.target.name;ui.tb[k]=(k==='pts'||k==='xp')?+e.target.value:e.target.value}});
document.addEventListener('change',async e=>{const x=e.target;
  if(x.dataset&&x.dataset.sx&&ui.tb){const[i,k]=x.dataset.sx.split(':');ui.tb.sx=ui.tb.sx||[];ui.tb.sx[+i]=Object.assign({},ui.tb.sx[+i],{[k]:x.value});return}
  const f=x.closest('form[data-f="rtf"]');if(f)F.rtf(new FormData(f),f);
  if(x.id==='fd-files'&&ui.fd){for(const file of [...x.files]){if(ui.fd.img.length>=6)break;const s=await readImg(file);if(s)ui.fd.img.push(s)}x.value='';$('#fd-gal').innerHTML=fdGal()}
  if(x.id==='rtimp'&&x.files[0]){const n=importRoutes(await x.files[0].text());if(n>0){toast(nf(n)+t(' rutas importadas',' routes imported'));await loadData()}else toast(n<0?t('Catálogo demasiado grande para este navegador.','Catalogue too large for this browser.'):t('No se reconoció el formato.','Format not recognised.'))}
  if(x.id==='apimp'&&x.files[0]){const n=importAirports(await x.files[0].text());toast(n?nf(n)+t(' aeropuertos importados',' airports imported'):t('No se reconoció el formato.','Format not recognised.'));render()}});
