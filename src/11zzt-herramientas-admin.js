/* ===== Staff › Administración › Herramientas (solo Admin) =====
   1) Directorio de las herramientas de administración repartidas por la web.
   2) «Comprobar todo»: pruebas de solo lectura (conexión, sincronización, copias, redes, METAR, caché local, errores abiertos).
   3) Carga de datos: cuánto descarga esta pestaña de Supabase, por tipo. Cada pestaña vigila su propia descarga y, si se dispara, lo envía a
      Diagnóstico (una vez por pestaña). La cuota real del mes solo la da Supabase (Organization → Usage): la web no puede leerla. */
const NXM={t0:Date.now(),tot:0,n:0,by:{},ev:[],warn:0};
const NXM_LIM10=8*1048576,NXM_LIM60=30*1048576;   /* umbrales por pestaña: 8 MB en 10 min o 30 MB en 1 h */
function nxTag(u){try{const p=new URL(u,location.href),a=p.pathname;
  if(/\/rest\/v1\/rpc\//.test(a))return 'RPC · '+a.split('/').pop();
  if(/\/rest\/v1\/nx_docs/.test(a))return /(^|,)data/.test(p.searchParams.get('select')||'')?'Documentos (contenido)':'Documentos (índice)';
  if(/\/rest\/v1\/profile_private/.test(a))return 'Datos privados';if(/\/rest\/v1\/profiles/.test(a))return 'Perfiles';
  if(/\/rest\/v1\//.test(a))return 'Tabla · '+a.split('/').pop();if(/\/functions\/v1\//.test(a))return 'Función · '+a.split('/').pop();
  if(/\/auth\/v1/.test(a))return 'Sesión';if(/\/storage\/v1/.test(a))return 'Archivos';return 'Otros'}catch(e){return 'Otros'}}
function nxAdd(tag,b){if(!(b>0))return;const m=NXM,now=Date.now();m.tot+=b;m.n++;const o=m.by[tag]||(m.by[tag]={b:0,n:0});o.b+=b;o.n++;m.ev.push([now,b]);
  while(m.ev.length&&m.ev[0][0]<now-3600000)m.ev.shift()}
/* fetch con contador, para el cliente de Supabase. Lee el tamaño de una copia de la respuesta, sin tocar la original */
async function nxFetch(input,init){const r=await fetch(input,init);
  try{const tag=nxTag(String((input&&input.url)||input)),cl=+r.headers.get('content-length');
    if(cl>0)nxAdd(tag,cl);else{const c=r.clone();c.arrayBuffer().then(b=>nxAdd(tag,b.byteLength)).catch(()=>{})}}catch(e){}
  return r}
const nxSum=ms=>{const lim=Date.now()-ms;return NXM.ev.reduce((a,e)=>e[0]>=lim?a+e[1]:a,0)};
setInterval(()=>{try{if(NXM.warn)return;const a=nxSum(600000),b=nxSum(3600000);
  if(a>NXM_LIM10||b>NXM_LIM60){NXM.warn=1;dg('datos',a>NXM_LIM10?'Descarga de datos alta: más de 8 MB en 10 minutos en una pestaña':'Descarga de datos alta: más de 30 MB en 1 hora en una pestaña','cliente')}}catch(e){}},60000);

const hcP=(s,x)=>pill(x,s==='ok'?'good':s==='warn'?'warn':'bad');
async function hcRun(){const sb=CL.sb,R=[],add=(n,s,m,ms)=>{R.push({n,s,m,ms});ui.hc={busy:1,R:R.slice()};if(/s-herramientas/.test(location.hash))render()};
  const T=async(n,f)=>{const t0=Date.now();try{const o=await f();add(n,o[0],o[1],Date.now()-t0)}catch(e){add(n,'bad',String((e&&e.message)||e).slice(0,160),Date.now()-t0)}};
  ui.hc={busy:1,R:[]};render();
  if(!CL.on||!sb){add(t('Conexión con la base de datos','Database connection'),'bad',t('Modo local: sin Supabase.','Local mode: no Supabase.'));ui.hc={busy:0,R};render();return}
  await T(t('Conexión con la base de datos','Database connection'),async()=>{const r=await sb.from('profiles').select('id',{count:'exact',head:true});if(r.error)throw r.error;return['ok',(r.count==null?'?':r.count)+' '+t('perfiles','profiles')]});
  await T(t('Sesión','Session'),async()=>{const r=await sb.auth.getSession(),s=r.data&&r.data.session;if(!s)return['bad',t('Sin sesión','No session')];const m=Math.round((s.expires_at*1000-Date.now())/60000);return[m>0?'ok':'warn',t('Caduca en ','Expires in ')+m+' min (se renueva sola)']});
  await T(t('Sincronización','Sync'),async()=>{const a=CL.tPull?Math.round((Date.now()-CL.tPull)/1000):null;return[a==null?'warn':a>900?'warn':'ok',a==null?t('Aún sin lectura','No read yet'):t('Última lectura hace ','Last read ')+(a<120?a+' s':Math.round(a/60)+' min')+(CL.busy?' · '+t('leyendo','reading'):'')]});
  await T(t('Cambios pendientes de guardar','Unsaved changes'),async()=>[CL.dirty||(typeof NXPEND!=='undefined'&&NXPEND)?'warn':'ok',CL.dirty?t('Hay cambios sin guardar en esta pestaña','This tab has unsaved changes'):t('Nada pendiente','Nothing pending')]);
  await T(t('Documentos: servidor frente a esta pestaña','Documents: server vs this tab'),async()=>{const r=await sb.from('nx_docs').select('coll',{count:'exact',head:true});if(r.error)throw r.error;const n=CL.rc?CL.rc.size:0,d=Math.abs((r.count||0)-n);return[d===0?'ok':d<6?'warn':'bad',t('Servidor ','Server ')+r.count+' · '+t('pestaña ','tab ')+n+(d?' · '+t('puede tardar hasta 5 min en igualarse','may take up to 5 min to match'):'')]});
  await T(t('Copias de seguridad','Backups'),async()=>{const r=await sb.rpc('nx_backup_list');if(r.error)throw r.error;const d=r.data||{},rows=d.rows||[],la=rows.find(x=>x.kind==='auto'),h=la?Math.round((Date.now()-Date.parse(la.created_at))/36e5):null;
    return[!d.cron?'bad':la==null?'warn':h>36?'bad':'ok',(d.cron?'':t('Falta la tarea nocturna · ','Nightly job missing · '))+(la?t('Última automática hace ','Last automatic ')+h+' h':t('Sin copia automática','No automatic copy'))+' · '+rows.length+' '+t('guardadas','stored')]});
  await T(t('Seguimiento de las redes (VATSIM / IVAO)','Network tracking (VATSIM / IVAO)'),async()=>{const r=await sb.from('net_diag').select('*');if(r.error)throw r.error;const L=r.data||[];if(!L.length)return['warn',t('Sin datos del servidor','No server data')];
    const bad=L.filter(x=>x.err||!x.ts||Date.now()-Date.parse(x.ts)>300000);return[bad.length?'bad':'ok',L.map(x=>x.plat+': '+(x.err?x.err:x.ts?t('hace ','')+Math.round((Date.now()-Date.parse(x.ts))/1000)+' s':'—')).join(' · ')]});
  await T(t('METAR (función del servidor)','METAR (server function)'),async()=>{const r=await sb.functions.invoke('wx',{body:{ids:['LEMD']}});if(r.error)throw r.error;return['ok',t('Responde','Responds')]});
  await T(t('Errores abiertos en Diagnóstico','Open errors in Diagnostics'),async()=>{const r=await sb.rpc('nx_diag_list',{p_status:'open'});if(r.error)throw r.error;const n=((r.data||{}).rows||[]).length;return[n?'warn':'ok',n?n+' '+t('abiertos','open'):t('Ninguno','None')]});
  await T(t('Caché local del navegador','Browser cache'),async()=>[typeof indexedDB!=='undefined'?'ok':'warn',(typeof indexedDB!=='undefined'?t('Disponible','Available'):t('No disponible: todo se descarga en cada carga','Unavailable: everything is downloaded on each load'))+' · '+(CL.rc?CL.rc.size:0)+' '+t('documentos en memoria','documents in memory')]);
  await T(t('Carga de datos de esta pestaña','Data load of this tab'),async()=>{const a=nxSum(600000),b=nxSum(3600000);return[a>NXM_LIM10||b>NXM_LIM60?'bad':a>NXM_LIM10/2||b>NXM_LIM60/2?'warn':'ok',imgKb(a)+' '+t('en 10 min','in 10 min')+' · '+imgKb(b)+' '+t('en 1 h','in 1 h')]});
  ui.hc={busy:0,R};render()}
function hcCard(){const h=ui.hc,R=(h&&h.R)||[],bad=R.filter(x=>x.s==='bad').length,wr=R.filter(x=>x.s==='warn').length;
  return card(t('Comprobar todo','Check everything'),`<div class="pad stack"><p class="muted" style="margin:0">${t('Pruebas de solo lectura: no cambian ningún dato. Tardan unos segundos.','Read-only checks: no data is changed. They take a few seconds.')}</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${btn(h&&h.busy?t('Comprobando…','Checking…'):t('Comprobar todo','Check everything'),'hcrun','','pri sm')}${h&&!h.busy&&R.length?(bad?pill(bad+' '+t('con fallo','failing'),'bad'):wr?pill(wr+' '+t('con aviso','with warnings'),'warn'):pill(t('Todo correcto','All good'),'good')):''}</div>
  ${R.length?tbl([t('Prueba','Check'),t('Estado','Status'),t('Detalle','Detail'),'>ms'],R.map(x=>[esc(x.n),hcP(x.s,x.s==='ok'?'OK':x.s==='warn'?t('Aviso','Warning'):t('Fallo','Failed')),`<span class="muted">${esc(x.m)}</span>`,nf(x.ms||0)])):''}</div>`)}
function ldCard(){const m=NXM,a=nxSum(600000),b=nxSum(3600000),min=Math.max(1,Math.round((Date.now()-m.t0)/60000)),rows=Object.keys(m.by).sort((x,y)=>m.by[y].b-m.by[x].b).map(k=>[esc(k),'>'+nf(m.by[k].n),'>'+imgKb(m.by[k].b)]);
  const st=a>NXM_LIM10||b>NXM_LIM60?pill(t('Alta','High'),'bad'):a>NXM_LIM10/2||b>NXM_LIM60/2?pill(t('Elevada','Elevated'),'warn'):pill(t('Normal','Normal'),'good');
  return card(t('Carga de datos (esta pestaña)','Data load (this tab)'),`<div class="pad stack"><p class="muted" style="margin:0">${t('Lo que esta pestaña ha descargado de Supabase desde que se abrió (hace '+min+' min). Cada pestaña vigila lo suyo: si supera ','What this tab has downloaded from Supabase since it opened ('+min+' min ago). Each tab watches its own: if it exceeds ')}<b>8 MB</b> ${t('en 10 min o','in 10 min or')} <b>30 MB</b> ${t('en 1 h, avisa en Diagnóstico (una vez). Es una medida aproximada. La cuota real del mes la da Supabase en Organization → Usage.','in 1 h, it warns in Diagnostics (once). This is an approximation. The real monthly quota is in Supabase under Organization → Usage.')}</p>
  <div class="list"><div><span>${t('Total','Total')}</span><b>${imgKb(m.tot)}</b></div><div><span>${t('Últimos 10 min','Last 10 min')}</span><b>${imgKb(a)}</b></div><div><span>${t('Última hora','Last hour')}</span><b>${imgKb(b)}</b></div><div><span>${t('Estado','Status')}</span>${st}</div></div>
  ${rows.length?tbl([t('Tipo','Type'),'>'+t('Peticiones','Requests'),'>'+t('Tamaño','Size')],rows):''}
  <div style="display:flex;gap:8px;flex-wrap:wrap">${btn('↻ '+t('Actualizar','Refresh'),'ldref','','sm')}${btn(t('Reiniciar contador','Reset counter'),'ldrst','','sm')}</div></div>`)}
const HT_DIR=[
 ['s-copias',['Copias de seguridad','Backups'],['Crear y descargar una copia, restaurar y optimizar imágenes.','Create and download a copy, restore, and optimise images.']],
 ['s-diagnostico',['Diagnóstico','Diagnostics'],['Errores de la web y del servidor: resolver, ignorar, reabrir y copiar informe.','Web and server errors: resolve, ignore, reopen and copy report.']],
 ['s-integraciones',['Integraciones','Integrations'],['Comprobar cada integración y el seguimiento de VATSIM e IVAO.','Check each integration and the VATSIM/IVAO tracking.']],
 ['s-auditorias',['Auditorías de red','Network audits'],['Auditorías VATSIM/IVAO: entregadas y fechas.','VATSIM/IVAO audits: delivered and dates.']],
 ['s-aeropuertos',['Aeropuertos','Airports'],['Normalizar códigos a ICAO y aeropuertos sin coordenadas.','Normalise codes to ICAO and airports without coordinates.']],
 ['s-efb',['App EFB','EFB app'],['Códigos, accesos y dispositivos de la app.','App codes, access and devices.']],
 ['s-revision',['Revisión de vuelos','Flight review'],['Reportes de vuelos, CSV y limpieza.','Flight reports, CSV and clean-up.']],
 ['s-marca',['Configuración de la página','Page settings'],['Marca, fondo, logos y restaurar los de NEXORA.','Brand, background, logos and restore NEXORA defaults.']],
 ['s-seguridad',['Seguridad','Security'],['Ajustes de seguridad y reinicio de secretos.','Security settings and secret reset.']]];
function htDir(){return card(t('Directorio de herramientas','Tool directory'),`<div class="list">${HT_DIR.map(x=>`<div><span><b>${t(x[1][0],x[1][1])}</b><br><span class="muted">${t(x[2][0],x[2][1])}</span></span><a class="btn sm" href="#${x[0]}">${t('Abrir','Open')}</a></div>`).join('')}</div>`)}
function vSHerr(){return head(t('Herramientas de administración','Admin tools'),t('Comprobaciones, carga de datos y acceso rápido a las herramientas de mantenimiento.','Checks, data load and quick access to the maintenance tools.'))+hcCard()+ldCard()+htDir()}
Object.assign(A,{hcrun:()=>{if(!isAdmin(me())||(ui.hc&&ui.hc.busy))return;hcRun()},ldref:()=>render(),ldrst:()=>{NXM.t0=Date.now();NXM.tot=0;NXM.n=0;NXM.by={};NXM.ev=[];NXM.warn=0;render()}});
STF['s-herramientas']=vSHerr;SPERM['s-herramientas']='admin';TABL['s-herramientas']=['Herramientas','Tools'];sgAdd('s-marca','s-herramientas');
