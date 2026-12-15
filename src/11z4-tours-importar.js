/* ----- Importar tours desde un JSON (Staff → Tours). Mismo formato que guarda el editor; sin cambios de esquema ----- */
const TBI_MAX=40;
const tbImpBtn=()=>can('operaciones')?`<label class="btn sm" style="cursor:pointer">${t('Importar tours (JSON)','Import tours (JSON)')}<input type="file" id="tbimpf" accept=".json,application/json" hidden></label>`:'';
function tbImport(txt){let a;try{a=JSON.parse(txt)}catch(e){return{err:t('El archivo no es un JSON válido.','The file is not valid JSON.')}}
  if(!Array.isArray(a)||!a.length||a.length>TBI_MAX)return{err:t('Debe ser una lista de 1 a '+TBI_MAX+' tours.','It must be a list of 1 to '+TBI_MAX+' tours.')};
  const ok=[],bad=[];
  a.forEach((x,k)=>{const n=String(x&&x.n||'').trim().slice(0,60),st=x&&Array.isArray(x.stages)?x.stages:[];
    const stages=st.slice(0,60).map(s=>(Array.isArray(s)?s:[]).map(r=>Array.isArray(r)?[norm(r[0]),norm(r[1])]:[]).filter(r=>/^[A-Z]{3,4}$/.test(r[0]||'')&&/^[A-Z]{3,4}$/.test(r[1]||'')&&r[0]!==r[1]).slice(0,30));
    if(!n||!stages.length||stages.some(s=>!s.length))return bad.push(n||('#'+(k+1)));
    const ac=String(x.ac||'');if(ac&&!(/^cat:(UL|L|M|H|J|TP|PI)$/.test(ac)||TYPES[ac]))return bad.push(n+' ('+t('aeronave','aircraft')+')');
    const sx0=Array.isArray(x.sx)?x.sx:[],sx=stages.map((_,j)=>{const q=sx0[j]||{},qa=String(q.ac||''),qf=String(q.fr||'').toUpperCase();return{ac:/^cat:(UL|L|M|H|J|TP|PI)$/.test(qa)||TYPES[qa]?qa||undefined:undefined,fr:qf==='IFR'||qf==='VFR'?qf:undefined}});
    const type=['permanent','seasonal','recurring','temporary'].includes(x.type)?x.type:'permanent';
    const fr=/^\d{4}-\d{2}-\d{2}$/.test(x.from||'')?dayS(x.from):0,to=/^\d{4}-\d{2}-\d{2}$/.test(x.to||'')?dayE(x.to):0;
    if(type!=='permanent'&&(!fr||!to||to<fr))return bad.push(n+' ('+t('fechas','dates')+')');
    const rr=typeof x.remark==='string'?x.remark.trim():'',rm=/^[A-Za-z0-9 \/{}.,_-]{1,120}$/.test(rr)&&(/DOF\//.test(rr)||remName(rr))?rr:undefined;
    const pts=Math.min(5000,Math.max(0,+x.pts||0)),xp=Math.min(5000,Math.max(0,+x.xp||0)),bd=x.badge,img=bd&&typeof bd.img==='string'&&/^data:image\/(png|svg\+xml)[;,]/.test(bd.img)&&bd.img.length<60000?bd.img:'';
    ok.push({id:uid('t'),n,type,ac:ac||undefined,sx:sx.some(q=>q.ac||q.fr)?sx:undefined,pts,xp,remark:rm,rw:undefined,stages,from:type==='permanent'?undefined:fr,to:type==='permanent'?undefined:to,bd:bd&&String(bd.n||'').trim()?{n:String(bd.n).trim().slice(0,60),d:String(bd.d||'').trim().slice(0,200),img,pts,xp}:null})});
  return{ok,bad}}
document.addEventListener('change',async e=>{const x=e.target;if(!x||x.id!=='tbimpf'||!x.files[0])return;if(!can('operaciones'))return;
  const r=tbImport(await x.files[0].text());x.value='';
  if(r.err)return toast(r.err);
  let nb=0;r.ok.forEach(o=>{if(o.bd){S.rew=S.rew||[];let w=S.rew.find(y=>y.n===o.bd.n);if(w)Object.assign(w,o.bd);else{w=Object.assign({id:uid('RW')},o.bd);S.rew.push(w);nb++}o.rw=w.id}delete o.bd});
  r.ok.forEach(o=>{const i=S.tours.findIndex(y=>y.n===o.n);if(i>=0){o.id=S.tours[i].id;S.tours[i]=o}else S.tours.push(o)});
  TOURS=S.tours;settle();aud('Importó tours',r.ok.map(o=>o.n).join(' · '));
  done(t(r.ok.length+' tours importados'+(nb?' · '+nb+' insignias nuevas':'')+(r.bad.length?' · descartados: '+r.bad.join(', '):''),r.ok.length+' tours imported'+(nb?' · '+nb+' new badges':'')+(r.bad.length?' · skipped: '+r.bad.join(', '):'')))});

/* siguiente etapa del tour: cada ruta válida es un botón que abre la reserva de esa ruta (las etapas se vuelan en orden, por eso solo la siguiente) */
const tcGo=(s,tid,i)=>s.map(r=>`<button type="button" class="chip" data-a="rte" data-id="${esc(r[0]+'|'+r[1]+'|0|'+tid)}" title="${t('Crear el plan de vuelo de esta etapa','Create the flight plan for this leg')}" style="padding:3px 10px;cursor:pointer;font:inherit;border:1px solid var(--lime,#7ed321)">✈ <b>LEG ${i+1}</b> · ${esc(icaoOf(r[0]))}→${esc(icaoOf(r[1]))}</button>`).join(' ');
/* tarjetas de tours del piloto: las etapas se ven en una ventana, así la cuadrícula no se mueve */
A.tourtog=id=>{const x=TOURS.find(y=>y.id===id),p=me();if(!x||!p)return;const g=tourProg(x,p.id),rm=remD(tourRem(x)),nx=g.done?-1:g.st.length;
  modal(esc(x.n),`<div class="pad stack"><p class="muted" style="margin:0">${g.st.length}/${x.stages.length} ${t('etapas','stages')}</p><div class="chips">${x.stages.map((s,i)=>i===nx?tcGo(s,x.id,i):tcChip(!!g.st[i],s,i)).join('')}</div>${(g.fuera||[]).length?`<p style="margin:0;font-size:.85rem;color:var(--warn)">${t('Volada fuera de orden: ','Flown out of order: ')}${g.fuera.map(f=>'LEG '+(f.i+1)).join(', ')}. ${t('Contará automáticamente en cuanto completes la LEG '+(nx+1)+(g.fuera.length>1||g.fuera[0].i>nx+1?' y las anteriores':'')+'.','It will count automatically once you complete LEG '+(nx+1)+(g.fuera.length>1||g.fuera[0].i>nx+1?' and the earlier ones':'')+'.')}</p>`:''}${nx>=0?`<p class="muted" style="margin:0;font-size:.85rem">${t('Pulsa la siguiente etapa para abrir SimBrief con la ruta y el remark ya puestos (no se crea reserva). Para que cuente, el remark de tu plan de vuelo debe llevar el del tour y «LEG N» de esa etapa.','Tap the next leg to open SimBrief with the route and remark filled in (no booking is created). To count, your flight-plan remark must include the tour remark and «LEG N» for that leg.')}</p>`:''}${x.sx&&x.sx.some(q=>q&&(q.ac||q.fr))?`<p class="muted" style="margin:0;font-size:.85rem">${t('Requisitos por etapa: ','Requirements per stage: ')}${x.stages.map((_,i)=>stLab(x,i)?'<b>LEG '+(i+1)+'</b> '+esc(stLab(x,i)):'').filter(Boolean).join(' · ')}</p>`:''}<p class="muted" style="margin:0;font-size:.85rem;word-break:break-word">Remark: <code class="mono">${esc(rm)}</code> ${btn(t('Copiar','Copy'),'copy',remFix(x.remark,'tour'),'sm')}</p><p style="margin:0">${btn(t('¿Por qué no cuenta un vuelo?','Why does a flight not count?'),'tbwhy',x.id+'|'+p.id,'sm')}</p></div>`,1)};
