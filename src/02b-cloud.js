/* ===== modo nube: Supabase (PostgreSQL + Auth). Sin public/config.js la web funciona en modo demo local ===== */
/* enlace del correo de recuperación: se anota antes de que Supabase borre el hash de la dirección */
var NXH=(function(){try{return location.hash||''}catch(e){return ''}})();
var NX_REC=/type=recovery/.test(NXH),NX_ERR=/error_code=|error=access_denied/.test(NXH)?((NXH.match(/error_code=([a-z_]+)/)||[])[1]||'error'):'';
if(NX_REC||NX_ERR){try{sessionStorage.setItem('nx-intro','1')}catch(e){}}
const CL={on:false,sb:null,uid:null,snap:new Map(),psnap:{},busy:false,dirty:false,timer:null,cat:null,loaded:false,sig:''};
const CAR={flights:['no'],fleet:['reg'],tours:['id'],log:['id','pilot'],tx:['id','pilot'],res:['id','pilot'],accept:[a=>a.pid+'-'+a.doc,'pid'],notes:['id','to'],tickets:['id','pilot'],inc:['id','pilot'],news:['id'],events:['id'],cal:['id'],audit:[a=>a.ts+'-'+hs(a.a+a.who),null],sec:[a=>a.ts+'-'+hs(a.txt),null],intg:['n'],roles:['id'],social:['id'],chall:['id'],partners:['id'],dl:['id'],notam:['id'],rew:['id'],redeem:['id','pilot'],guide:['id'],acal:['id'],tut:['id'],lnk:['id'],hitos:['id'],apmiss:['id'],types:['k']};
const COBJ=['brand','docs','remarks','ap','routeCodes','apo','rankCfg','secCfg','audCfg'];
const CATS=['flights','fleet','tours','social','roles','intg','news','events','cal','chall','partners','dl','notam','rew','guide','acal','tut','lnk','types'];
/* Repintado tras sincronizar: no interrumpe al usuario (modal abierto, algo escrito sin guardar, o actividad en los últimos 8 s) y conserva el scroll.
   Si hay que esperar, queda pendiente y se repinta en cuanto haya calma. */
var NXACT=Date.now(),NXPEND=false;['pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,()=>{NXACT=Date.now()},{passive:true,capture:true}));
function nxBusy(){try{if(document.querySelector('#modal .bg'))return true;if(Date.now()-NXACT<8000)return true;
  return [...document.querySelectorAll('#app input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),#app textarea')].some(e=>e.value!==e.defaultValue)}catch(e){return false}}
function nxPaint(){if(nxBusy()){NXPEND=true;return}NXPEND=false;const y=window.scrollY;render();if(window.scrollY!==y)window.scrollTo(0,y)}
setInterval(()=>{if(NXPEND&&!document.hidden)nxPaint()},5000);
/* Al volver a la pestaña (o a la ventana) se sincroniza y se repinta al momento, sin esperar al reloj de 10 s (que en segundo plano el navegador frena).
   · Ya no depende de si hubo foco en un campo de texto: si hay algo escrito sin guardar, nxPaint lo respeta y espera.
   · Se espera si hay un guardado en curso, se renueva la sesión antes de consultar y, si falla, se reintenta una vez a los 3 s.
   · Si no cambió ningún dato pero se estuvo fuera más de 2 min, se repinta igualmente: cuentas atrás, estados y «hace X min» dependen de la hora. */
var NXHID=0,NXBT=0,NXPULL=false;
async function nxBack(retry){const now=Date.now();if(!retry){if(now-NXBT<1500||!(CL.on&&CL.sb))return;NXBT=now}
  const away=NXHID?now-NXHID:0;if(!retry)NXHID=0;if(NXPULL||document.hidden)return;
  if(!retry&&away<15000&&now-(CL.tPull||0)<=20000)return;   /* sincronizado hace nada: no repetir */
  NXPULL=true;try{for(let i=0;i<8&&CL.busy;i++)await new Promise(r=>setTimeout(r,800));if(CL.busy||CL.dirty)return;
    try{await CL.sb.auth.getSession()}catch(e){}
    const r=await cloudPull(away<180000);if(r===1||away>120000)nxPaint();else boardRefresh()}
  catch(e){if(!retry)setTimeout(()=>{NXPULL=false;nxBack(true)},3000)}finally{NXPULL=false}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)NXHID=Date.now();else nxBack()});
['focus','pageshow','online'].forEach(ev=>addEventListener(ev,()=>nxBack()));
const loadSB=()=>new Promise((ok,ko)=>{if(window.supabase)return ok();const add=u=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();u.startsWith('vendor/')?add('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'):ko(new Error('supabase-js'))};document.head.appendChild(s)};add('vendor/supabase.min.js')});   /* primero la copia propia (public/vendor/supabase.min.js); si no está, la CDN */
function cloudBlank(){seed();CL.cat={};CATS.forEach(k=>CL.cat[k]=JSON.parse(JSON.stringify(S[k]||[])));CL.cat.roles=clone(DEF_ROLES);CL.cat.social=clone(DEF_SOCIAL);
  ['pilots','log','tx','res','notes','audit','tickets','inc','sec','accept','live','delReq','revReq','redeem'].concat(CATS).forEach(k=>S[k]=[]);S.enroll={};S.brand={};S.session=null;S.maint=false}
const pidUid=code=>{const p=S.pilots.find(x=>x.id===code);return p&&p.uid||CL.uid};
function docsOf(){const m=new Map(),add=(coll,id,owner,data)=>m.set(coll+'|'+id,{coll,id:String(id),owner,data});
  Object.keys(CAR).forEach(c=>{const[kf,of]=CAR[c];(S[c]||[]).forEach(it=>add(c,typeof kf==='function'?kf(it):it[kf],of?pidUid(it[of]):CL.uid,it))});
  COBJ.forEach(k=>{if(S[k]&&Object.keys(S[k]).length)add(k,'main',CL.uid,S[k])});
  Object.keys(S.enroll||{}).forEach(c=>add('enroll',c,pidUid(c),S.enroll[c]));
  (S.delReq||[]).forEach(c=>add('delReq',c,pidUid(c),{v:c}));(S.revReq||[]).forEach(c=>add('revReq',c,CL.uid,{v:c}));
  add('site','main',CL.uid,{maint:!!S.maint,incSeq:S.incSeq||{}});return m}
const PSTRIP=['_pn','id','uid','pass','email','vatsim','ivao','simbrief','photo','status','rol','netOk','joined','hAdj','born'];
const netPub=p=>{const v=(p.vatsim||'').trim(),i=(p.ivao||'').trim();return v||i?{v,i}:undefined};   /* IDs de red visibles en la plantilla pública: copia en los datos del perfil (que es público si está Activo); los originales siguen privados */
/* instantánea de un perfil; en la carga (init) se parte de lo guardado en la base para que la copia pública de los IDs se rellene sola una vez */
function psnapOf(p,init){const row=pilotRows(p);if(init&&(p.vatsim!==undefined||p.ivao!==undefined)){if(p._pn)row.data.pubnet=p._pn;else delete row.data.pubnet}return JSON.stringify(row)}
function pilotRows(p){const data={};Object.keys(p).forEach(k=>{if(!PSTRIP.includes(k))data[k]=p[k]});
  const pn=(p.vatsim!==undefined||p.ivao!==undefined)?netPub(p):p.pubnet;if(pn)data.pubnet=pn;else delete data.pubnet;return{cols:Object.assign({status:p.status,rol:p.rol||null,net_ok:!!p.netOk},isAdmin(me())&&CL.hcol?{h_adj:+p.hAdj||0}:{}),data,priv:{vatsim:p.vatsim||'',ivao:p.ivao||'',simbrief:p.simbrief||'',photo:p.photo||'',born:p.born||''}}}
const sortTs=a=>{if(a.length&&a.every(x=>typeof x.ts==='number'))a.sort((x,y)=>x.ts-y.ts);else if(a.length&&a.every(x=>typeof x.created==='number'))a.sort((x,y)=>x.created-y.created)};
async function fetchAll(q){const out=[];for(let f=0;;f+=1000){const r=await q().range(f,f+999);if(r.error)throw r.error;out.push(...r.data);if(r.data.length<1000)break}return out}
/* Sincronización incremental: cada 30 s solo se pide la lista ligera (coll, id, updated_at); el contenido (data, que lleva fotos y logos) se descarga únicamente de los documentos que cambiaron. Antes se bajaba TODO cada vez (~1,8 MB por pestaña). */
/* Ahorro de tráfico (Supabase cobra por datos de salida): la sincronización de fondo se espacia cuando nadie toca la pestaña.
   Con actividad: cada 30 s; sin tocar nada 2 min: 60 s; 10 min: 2 min; 30 min: 5 min. Al volver a usarla vuelve a 30 s. Con la pestaña oculta no se consulta (ya era así). */
CL.act=Date.now();['pointerdown','keydown','wheel','touchstart','mousemove'].forEach(ev=>addEventListener(ev,()=>{CL.act=Date.now()},{passive:true}));
const nxGap=()=>{const i=Date.now()-(CL.act||Date.now());return i<120000?90000:i<600000?120000:i<1800000?300000:600000};
/* Caché de documentos en el navegador (IndexedDB), por usuario: al recargar solo se descargan los documentos que cambiaron.
   Se borra al cerrar sesión. Si IndexedDB falla o no existe, todo sigue funcionando como antes. */
const RCDB='nx-rc';
const rcOpen=()=>new Promise((ok,ko)=>{const r=indexedDB.open(RCDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
async function rcLoad(){try{if(!CL.uid||typeof indexedDB==='undefined')return;const db=await rcOpen();
  const v=await new Promise((ok,ko)=>{const q=db.transaction('c').objectStore('c').get(CL.uid);q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)});db.close();
  if(v&&v.v===1&&Array.isArray(v.rows)&&v.rows.length){const C=CL.rc=CL.rc||new Map();v.rows.forEach(x=>{if(x&&x.coll&&x.id!=null&&!C.has(x.coll+'|'+x.id))C.set(x.coll+'|'+x.id,x)})}}catch(e){}}
async function rcSave(){try{if(!CL.uid||!CL.rc||typeof indexedDB==='undefined')return;const rows=[...CL.rc.values()],uid=CL.uid,db=await rcOpen();
  await new Promise((ok,ko)=>{const t=db.transaction('c','readwrite');t.objectStore('c').put({v:1,rows},uid);t.oncomplete=ok;t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error)});db.close()}catch(e){}}
function rcClear(){try{CL.rc=null;CL.rMax=null;CL.rFull=0;CL.rcLoaded=false;CL.pc=null;if(typeof indexedDB!=='undefined')indexedDB.deleteDatabase(RCDB)}catch(e){}}
async function pullRows(sb,bg){
  if(!CL.rcLoaded&&CL.uid){CL.rcLoaded=CL.uid;await rcLoad()}
  const C=CL.rc=CL.rc||new Map(),need={};let cambio=false;
  /* lectura ligera: en las automáticas solo se piden los documentos modificados desde la última vista; el índice completo (y con él los borrados) cada 5 min o tras guardar */
  const light=!!(bg&&CL.rMax&&C.size&&CL.rFull&&Date.now()-CL.rFull<600000);
  let meta;
  if(light){meta=await fetchAll(()=>sb.from('nx_docs').select('coll,id,updated_at').gte('updated_at',CL.rMax).order('updated_at',{ascending:true}))}
  else{meta=await fetchAll(()=>sb.from('nx_docs').select('coll,id,updated_at').order('updated_at',{ascending:true}));CL.rFull=Date.now()}
  meta.forEach(m=>{const k=m.coll+'|'+m.id,c=C.get(k);if(!c||c.updated_at!==m.updated_at)(need[m.coll]=need[m.coll]||[]).push(m.id);if(!CL.rMax||m.updated_at>CL.rMax)CL.rMax=m.updated_at});
  if(!light){const seen=new Set(meta.map(m=>m.coll+'|'+m.id));[...C.keys()].forEach(k=>{if(!seen.has(k)){C.delete(k);cambio=true}})}
  for(const c of Object.keys(need))for(let i=0;i<need[c].length;i+=50){const r=await sb.from('nx_docs').select('coll,id,owner,data,updated_at').eq('coll',c).in('id',need[c].slice(i,i+50));if(r.error)throw r.error;r.data.forEach(x=>C.set(x.coll+'|'+x.id,x));cambio=true}
  if(cambio&&CL.uid){clearTimeout(CL.rcT);CL.rcT=setTimeout(rcSave,3000)}
  /* copia profunda: la app modifica los datos en memoria y cada sincronización debe partir de lo que hay en la base, no de lo editado en local */
  return [...C.values()].sort((x,y)=>x.updated_at<y.updated_at?-1:x.updated_at>y.updated_at?1:0).map(r=>({coll:r.coll,id:r.id,owner:r.owner,data:structuredClone(r.data)}))}
async function cloudPull(bg){const sb=CL.sb;CL.tPull=Date.now();const pubOld=!(CL.tPub&&Date.now()-CL.tPub<300000);   /* actividad, horas y estadísticas públicas cambian poco: cada 5 min bastan */
  const rows=await pullRows(sb,bg);
  /* perfiles (lo más pesado de cada lectura): en las sincronizaciones automáticas se reutilizan hasta 3 min; al guardar o en una lectura manual se vuelven a pedir */
  let prof,priv;const PC=CL.pc,ok=bg&&PC&&PC.u===CL.uid,ahora=Date.now();
  if(ok&&ahora-PC.t<600000){prof=PC.prof;priv=PC.priv}
  else{prof=await fetchAll(()=>sb.from('profiles').select('*'));
    /* datos privados (llevan la foto del carnet, ~110 KB entre todos): en automáticas, cada 15 min */
    let tp=ahora;if(ok&&ahora-PC.tp<900000){priv=PC.priv;tp=PC.tp}else priv=CL.uid?await fetchAll(()=>sb.from('profile_private').select('*')):[];
    CL.pc={t:ahora,tp,u:CL.uid,prof,priv}}
  const pm={};priv.forEach(r=>pm[r.id]=r.data||{});
  if(!bg||!CL.tPf||Date.now()-CL.tPf>=180000)try{CL.tPf=Date.now();const pf=await sb.rpc('nx_public_flights',{p_limit:40});if(pf.error)dg('servidor','nx_public_flights: '+pf.error.message,'consulta pública');S.pubfl=pf.error||!Array.isArray(pf.data)?(S.pubfl||[]):pf.data}catch(e){S.pubfl=S.pubfl||[]}   /* vuelos reales de la red para el panel de salidas (visible sin sesión) */
  if(pubOld)try{const pa=await sb.rpc('nx_public_activity');if(pa.error)dg('servidor','nx_public_activity: '+pa.error.message,'consulta pública');S.pubact=!pa.error&&pa.data&&typeof pa.data==='object'?pa.data:(S.pubact||null)}catch(e){S.pubact=S.pubact||null}   /* actividad 90 días para visitantes (migración 040) */
  if(pubOld)try{const ph=await sb.rpc('nx_public_pilot_hours');if(ph.error)dg('servidor','nx_public_pilot_hours: '+ph.error.message,'consulta pública');S.pubph=!ph.error&&ph.data&&typeof ph.data==='object'?ph.data:(S.pubph||{})}catch(e){S.pubph=S.pubph||{}}   /* horas por piloto para la plantilla pública (migración 042) */
  if(pubOld)try{const ps=await sb.rpc('nx_public_stats');if(ps.error)dg('servidor','nx_public_stats: '+ps.error.message,'consulta pública');S.pubst=!ps.error&&ps.data&&typeof ps.data==='object'?ps.data:(S.pubst||null)}catch(e){S.pubst=S.pubst||null}   /* totales de la red para la portada (el Logbook es privado para visitantes) */
  if(pubOld)CL.tPub=Date.now();
  const sess=S.session;
  try{if(CL.uid&&sess&&sess.staff&&CL.ivC&&CL.ivU===CL.uid&&Date.now()-CL.ivT<180000)S.ivchk=CL.ivC;else{S.ivchk={};if(CL.uid&&sess&&sess.staff){const ic=await fetchAll(()=>sb.from('ivao_check').select('log_id,state,our_mins,ivao_mins,note'));ic.forEach(x=>{S.ivchk[x.log_id]=x});CL.ivC=S.ivchk;CL.ivU=CL.uid;CL.ivT=Date.now()}}}catch(e){S.ivchk=S.ivchk||{}}   /* comprobación de vuelos con IVAO, solo staff (migración 041) */
  Object.keys(CAR).forEach(c=>{S[c]=[]});S.enroll={};S.delReq=[];S.revReq=[];
  rows.forEach(r=>{const c=r.coll;if(CAR[c])S[c].push(r.data);else if(COBJ.includes(c))S[c]=r.data;else if(c==='enroll')S.enroll[r.id]=r.data;else if(c==='delReq')S.delReq.push(r.id);else if(c==='revReq')S.revReq.push(r.id);else if(c==='site'){S.maint=!!r.data.maint;S.incSeq=r.data.incSeq||{}}});
  Object.keys(CAR).forEach(c=>sortTs(S[c]));nxRealAc();   /* type = aeronave realmente volada (ver 02e) */
  CL.hcol=!prof.length||('h_adj' in prof[0]);   // false si la base aún no tiene la columna (falta ejecutar schema.sql)
  S.pilots=prof.map(r=>Object.assign({},r.data,pm[r.id]||{},{_pn:(r.data||{}).pubnet,id:r.code,uid:r.id,status:r.status,rol:r.rol||null,netOk:!!r.net_ok,hAdj:+r.h_adj||0,joined:Date.parse(r.joined)||0}));
  const mine=prof.find(r=>r.id===CL.uid);
  if(CL.uid&&mine){const meP=S.pilots.find(p=>p.uid===CL.uid);meP.email=CL.email||'';S.session={id:mine.code,uid:CL.uid,staff:isStaff(meP)}}else S.session=null;
  if(!rows.length&&mine&&mine.rol==='admin'&&CL.cat){CATS.forEach(k=>S[k]=JSON.parse(JSON.stringify(CL.cat[k])));ensure();CL.dirty=true}   /* primer arranque: catálogo inicial */
  S.intg=(S.intg||[]).filter(x=>x.id);TOURS=S.tours;syncCh();rebuildIx();applyApo();
  CL.snap=new Map();docsOf().forEach((d,k)=>{if(!(CL.dirty&&!rows.length))CL.snap.set(k,JSON.stringify(d.data))});
  CL.psnap={};S.pilots.forEach(p=>CL.psnap[p.id]=psnapOf(p,1));
  if(CL.uid&&S.session){let k=0;S.log.forEach(e=>{if(e.src==='net'&&e.status==='Completado'&&(e.pilot===S.session.id||(S.session.staff&&can('revision')))&&!S.tx.some(x=>x.ref==='fl:'+e.id)){flightTx(e);k++}});if(k){settle();setTimeout(()=>cloudPush(),0)}}   /* puntos de los vuelos que cerró el servidor */
  const sigB=(S.pubfl||[]).map(x=>x.id+x.st).join();const sig=JSON.stringify([rows.length,rows.map(r=>r.id).join().length,S.pilots.length,rows.reduce((a,r)=>a+JSON.stringify(r.data).length,0)]);const chD=sig!==CL.sig,chB=sigB!==CL.sigB;CL.sig=sig;CL.sigB=sigB;CL.loaded=true;return chD?1:(chB?2:0)}   /* 1: cambiaron los datos (redibujar); 2: solo los vuelos reales del panel de salidas (repintar solo el panel, sin parpadeo); 0: nada */
/* repinta solo el panel de salidas de la portada, sin tocar el resto de la pantalla */
function boardRefresh(){const b=document.querySelector('.board');if(!b)return;const tmp=document.createElement('div');tmp.innerHTML=board(boardRows(10));const n=tmp.firstElementChild;if(n)b.replaceWith(n)}
/* Espejo en el cliente de las reglas de escritura de la base (coll_kind / coll_perm del schema). Solo se usa como último recurso: si la base rechaza un guardado por permisos, se reintenta sin los datos derivados que este usuario no puede escribir (puntos o avisos de otros pilotos, etc.), para que no bloqueen lo que sí puede guardar. */
const NX_KIND={public:['fleet','tours','events','cal','chall','flights','news','social','partners','dl','notam','rew','brand','docs','ap','apo','routeCodes','remarks','site','types','rankCfg','secCfg','hitos'],shared:['roles','res','log','tx','tut','lnk'],own:['notes','tickets','inc','enroll','accept','delReq','revReq','redeem']};
const NX_PERM=[['flota',['fleet','ap','apo','types','apmiss']],['operaciones',['tours','events','cal','chall','flights','routeCodes','remarks','dl','rew','redeem','acal']],['noticias',['news','notam','guide','tut','lnk','hitos']],['redes',['social']],['admin',['brand','roles','secCfg','docs']],['revision',['res','log','tx','inc','notes']],['soporte',['tickets']],['pilotos',['accept','enroll','delReq','revReq','rankCfg']]];
function nxMayWrite(coll,owner,op){if(coll==='audit')return op==='w'&&isStaff(me());   /* el staff puede añadir al registro de auditoría */
  const k=Object.keys(NX_KIND).find(x=>NX_KIND[x].includes(coll))||'secure',pm=(NX_PERM.find(x=>x[1].includes(coll))||['sistema'])[0],has=pm==='sistema'?isAdmin(me()):can(pm==='revision'?'revision|reportes':pm),mine=!!owner&&owner===CL.uid;
  if(k==='public'||k==='secure')return has;
  if(k==='shared')return op==='w'?((mine&&['res','log','tx'].includes(coll))||has):((mine&&coll==='res')||has);
  return mine||has}
async function cloudPush(){if(!CL.on||!CL.uid||!CL.loaded)return;if(CL.busy){CL.dirty=true;return}CL.busy=true;CL.dirty=false;const sb=CL.sb;
  try{const cur=docsOf(),up=[],del={},bad=[];   /* bad: colecciones que el servidor rechaza por permisos (RLS) aunque la web las diera por permitidas */
    cur.forEach((d,k)=>{const js=JSON.stringify(d.data);if(CL.snap.get(k)!==js)up.push({coll:d.coll,id:d.id,owner:d.owner,data:d.data})});
    CL.snap.forEach((_,k)=>{if(!cur.has(k)){const i=k.indexOf('|');(del[k.slice(0,i)]=del[k.slice(0,i)]||[]).push(k.slice(i+1))}});
    const rls=r=>r&&r.error&&/row-level security/i.test(r.error.message||'');
    /* La auditoría solo se AÑADE: se inserta (no upsert). Un upsert exige poder LEER la fila y los niveles de staff sin permiso «sistema» no leen la auditoría, así que cada acción suya (aprobar un vuelo, etc.) hacía fallar el guardado con «row-level security». */
    const ua=[];for(let i=up.length-1;i>=0;i--)if(up[i].coll==='audit')ua.push(up.splice(i,1)[0]);
    if(ua.length){let r=await sb.from('nx_docs').insert(ua);if(r.error&&r.error.code==='23505')r=await sb.from('nx_docs').upsert(ua,{onConflict:'coll,id'});
      if(r.error){if(rls(r))bad.push('audit');else throw r.error}}
    for(let i=0;i<up.length;i+=200){let ch=up.slice(i,i+200),r=await sb.from('nx_docs').upsert(ch,{onConflict:'coll,id'});
      if(rls(r)){ch=ch.filter(x=>nxMayWrite(x.coll,x.owner,'w'));console.warn('RLS: se omiten datos sin permiso:',[...new Set(up.filter(x=>!ch.includes(x)).map(x=>x.coll))].join(', '));r=ch.length?await sb.from('nx_docs').upsert(ch,{onConflict:'coll,id'}):{}}
      if(rls(r)){   /* sigue rechazado: se prueba colección a colección para guardar lo que sí se puede y saber qué falla */
        const by={};ch.forEach(x=>(by[x.coll]=by[x.coll]||[]).push(x));r={};
        for(const c of Object.keys(by)){const rr=await sb.from('nx_docs').upsert(by[c],{onConflict:'coll,id'});if(rr.error){if(rls(rr))bad.push(c);else throw rr.error}}}
      if(r.error)throw r.error}
    for(const c of Object.keys(del)){let ids=del[c],r=await sb.from('nx_docs').delete().eq('coll',c).in('id',ids);
      if(rls(r)){ids=nxMayWrite(c,null,'d')?ids:[];r=ids.length?await sb.from('nx_docs').delete().eq('coll',c).in('id',ids):{}}
      if(rls(r)){bad.push(c+' (borrado)');r={}}
      if(r.error)throw r.error}
    for(const p of S.pilots){const row=pilotRows(p),js=JSON.stringify(row);if(CL.psnap[p.id]===js)continue;
      CL.pc=null;const a=await sb.from('profiles').update(Object.assign({data:row.data},row.cols)).eq('id',p.uid);if(a.error)throw a.error;
      const b=await sb.from('profile_private').upsert({id:p.uid,data:row.priv});if(b.error)throw b.error}
    cur.forEach((d,k)=>CL.snap.set(k,JSON.stringify(d.data)));CL.snap.forEach((_,k)=>{if(!cur.has(k))CL.snap.delete(k)});S.pilots.forEach(p=>CL.psnap[p.id]=psnapOf(p));
    if(bad.length)throw new Error(t('Sin permiso en el servidor para guardar: ','No server permission to save: ')+[...new Set(bad)].join(', ')+' (row-level security)')
  }catch(e){const m=(e&&e.message)||String(e);toast(t('No se pudo guardar en la base de datos: ','Could not save to the database: ')+m);dg('guardado',m,'guardado en la nube');try{await cloudPull();render()}catch(x){}}
  finally{CL.busy=false;if(CL.dirty)cloudSaveSoon()}}
/* «Recordarme»: con la casilla marcada la sesión se guarda en el dispositivo; sin marcar, solo hasta cerrar el navegador */
const remGet=()=>{try{return localStorage.getItem('nx-rem')!=='0'}catch(e){return true}};
const remEmail=()=>{try{return remGet()&&localStorage.getItem('nx-rem-email')||''}catch(e){return ''}};
const remSet=(on,em)=>{try{localStorage.setItem('nx-rem',on?'1':'0');if(on&&em)localStorage.setItem('nx-rem-email',em);else localStorage.removeItem('nx-rem-email')}catch(e){}};
const remStore={getItem:k=>{try{return sessionStorage.getItem(k)??localStorage.getItem(k)}catch(e){return null}},
  setItem:(k,v)=>{try{const on=remGet();(on?localStorage:sessionStorage).setItem(k,v);(on?sessionStorage:localStorage).removeItem(k)}catch(e){}},
  removeItem:k=>{try{sessionStorage.removeItem(k);localStorage.removeItem(k)}catch(e){}}};
function cloudSaveSoon(){clearTimeout(CL.timer);CL.timer=setTimeout(cloudPush,500)}
async function cloudStart(){const c=window.NX_CFG||{};if(!(c.supabaseUrl&&c.anonKey))return false;
  try{await loadSB();CL.sb=window.supabase.createClient(c.supabaseUrl,c.anonKey,{auth:{persistSession:true,autoRefreshToken:true,storage:remStore},global:{fetch:nxFetch}});CL.on=true;
    CL.sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY')setTimeout(()=>{if(window.nxRecMode!=='ok'){window.nxRecMode='ok';if(location.hash==='#nueva-clave')render();else location.hash='nueva-clave'}},900)});
    const r=await CL.sb.auth.getSession();const u=r.data&&r.data.session&&r.data.session.user;CL.uid=u?u.id:null;CL.email=u?u.email:'';
    cloudBlank();await cloudPull();
    const nxSync=async()=>{if(CL.busy||CL.dirty||document.hidden)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;try{const r=await cloudPull(true);if(r===1)nxPaint();else if(r===2)boardRefresh()}catch(e){}};
    setInterval(()=>{if(Date.now()-(CL.tPull||0)>=nxGap()-1000)nxSync()},10000);/* al volver a la pestaña se sincroniza con nxBack (más arriba) */
    return true}catch(e){console.error(e);CL.on=false;return false}}
