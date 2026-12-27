/* ===== Staff › Administración › Diagnóstico (solo Admin; migración 059) =====
   Lista agrupada de todo lo que falla en la web y en el servidor, con estado (abierto / resuelto / ignorado), estado en vivo de las redes
   y un informe en texto para copiar y pasar tal cual. Un error resuelto que vuelve a ocurrir se reabre solo. */
const DGK={web:['Error de la página','Page error'],promesa:['Operación fallida','Failed operation'],recurso:['No carga un archivo','File not loading'],guardado:['Guardado rechazado','Save rejected'],servidor:['Servidor','Server'],datos:['Carga de datos alta','High data load'],'servidor-http':['Aviso saliente (Discord…)','Outgoing call (Discord…)']};
const dgKind=k=>DGK[k]?t(DGK[k][0],DGK[k][1]):esc(k);
async function dgLoad(st){if(!CL.on||!CL.sb){ui.dgD={off:1};render();return}
  ui.dgBusy=true;if(st)ui.dgSt=st;
  try{const r=await CL.sb.rpc('nx_diag_list',{p_status:ui.dgSt||'open'});
    if(r.error)ui.dgD={err:/function|does not exist|schema cache/i.test(r.error.message)?'mig':r.error.message};else ui.dgD=r.data}
  catch(e){ui.dgD={err:(e&&e.message)||String(e)}}
  ui.dgBusy=false;if(/s-diagnostico/.test(location.hash))render()}
function vSDiag(){if(!ui.dgD&&!ui.dgBusy)setTimeout(()=>dgLoad(),0);const d=ui.dgD,st=ui.dgSt||'open';
  const act=btn('↻ '+t('Actualizar','Refresh'),'dgref','','sm')+btn('⧉ '+t('Copiar informe','Copy report'),'dgcopy','','sm')+btn(t('Limpiar resueltos','Clear resolved'),'dgpurge','','sm');
  const hd=head(t('Diagnóstico','Diagnostics'),t('Todo lo que falla en la web y en el servidor, agrupado por error. Marca cada uno como resuelto cuando lo corrijas: si vuelve a ocurrir, se reabre solo.','Everything that fails on the site and on the server, grouped by error. Mark each as resolved once fixed: if it happens again it reopens by itself.'),'<div style="display:flex;gap:8px;flex-wrap:wrap">'+act+'</div>');
  if(!d)return hd+card(t('Diagnóstico','Diagnostics'),'<p class="pad muted">'+t('Cargando…','Loading…')+'</p>');
  if(d.off)return hd+card(t('Sin conexión a la base de datos','No database connection'),'<p class="pad muted">'+t('El diagnóstico solo funciona con la base de datos conectada.','Diagnostics only work with the database connected.')+'</p>');
  if(d.err)return hd+card(t('No se pudo cargar','Could not load'),'<p class="pad">'+(d.err==='mig'?t('Falta ejecutar la migración <b>059_diagnostico.sql</b> en Supabase → SQL Editor.','The migration <b>059_diagnostico.sql</b> has not been run in Supabase → SQL Editor yet.'):esc(d.err))+'</p>');
  const C=d.counts||{},tabs='<div class="tabs" role="tablist">'+[['open',t('Abiertos','Open')],['done',t('Resueltos','Resolved')],['ignored',t('Ignorados','Ignored')],['all',t('Todos','All')]].map(z=>'<button type="button" class="btn sm'+(st===z[0]?' pri':'')+'" data-a="dgtab" data-id="'+z[0]+'">'+z[1]+(z[0]==='all'?'':' · '+(C[z[0]]||0))+'</button>').join(' ')+'</div>';
  const now=Date.now(),L=(d.live||[]).map(x=>{const age=x.ts?now-Date.parse(x.ts):0,stale=x.enabled&&age>5*60000;return[`<b>${esc(x.plat)}</b>`,x.ts?fdt(Date.parse(x.ts)):'—',x.http==null?'—':String(x.http),x.err?pill(esc(x.err).slice(0,120),'bad'):stale?pill(t('Sin actualizar desde hace '+Math.round(age/60000)+' min','No update for '+Math.round(age/60000)+' min'),'warn'):pill(t('Correcto','OK'),'good')]}),
    ig=(S.intg||[]).filter(x=>x.st==='Con error').map(x=>[`<b>${esc(x.n)}</b>`,esc(x.k||''),'—',pill(t('Integración con error','Integration with error'),'bad')]);
  const live=card(t('Estado en vivo','Live status'),tbl([t('Origen','Source'),t('Última lectura','Last read'),'HTTP',t('Estado','Status')],L.concat(ig),t('Sin datos de las redes todavía.','No network data yet.')));
  const R=d.rows||[],body=card((st==='all'?t('Todos','All'):st==='open'?t('Abiertos','Open'):st==='done'?t('Resueltos','Resolved'):t('Ignorados','Ignored'))+' · '+R.length,tbl([t('Tipo','Type'),t('Qué pasa','What happens'),t('Dónde','Where'),'>'+t('Veces','Times'),t('Última vez','Last time'),t('Quién','Who'),''],
    R.map(r=>[pill(dgKind(r.kind),r.kind.indexOf('servidor')===0||r.kind==='guardado'?'bad':'warn')+(r.reopened?'<div class="muted">↺ '+t('reabierto','reopened')+' ×'+r.reopened+'</div>':''),
      `<span style="word-break:break-word">${esc(r.msg)}</span>${r.src?`<div class="muted mono" style="word-break:break-all">${esc(r.src)}</div>`:''}`,
      `<span class="mono">${esc(r.route||'—')}</span>`,'>'+r.n,fdt(Date.parse(r.last_at))+`<div class="muted">${t('desde','since')} ${fd(Date.parse(r.first_at))}</div>`,
      r.pilot?`<span class="mono">${esc(r.pilot)}</span>`:'—',
      r.status==='open'?btn(t('Resuelto','Resolved'),'dgset',r.id+'|done','sm')+' '+btn(t('Ignorar','Ignore'),'dgset',r.id+'|ignored','sm'):btn(t('Reabrir','Reopen'),'dgset',r.id+'|open','sm')]),
    t('No hay nada en esta lista. Todo en orden.','Nothing in this list. All good.')));
  return hd+live+tabs+body}
function dgReport(){const d=ui.dgD;if(!d||!d.rows)return '';const o=d.rows.filter(r=>r.status==='open');
  return 'DIAGNÓSTICO NEXORA AIR · '+new Date().toISOString().slice(0,16).replace('T',' ')+' UTC\nAbiertos: '+o.length+'\n\n'+o.map((r,i)=>(i+1)+'. ['+r.kind+'] '+r.msg+(r.src?'\n   origen: '+r.src:'')+'\n   pantalla: '+(r.route||'—')+' · veces: '+r.n+' · última: '+r.last_at+(r.pilot?' · piloto: '+r.pilot:'')+(r.ua?'\n   navegador: '+r.ua:'')).join('\n\n')}
Object.assign(A,{
  dgref:()=>dgLoad(),
  dgtab:id=>{if(['open','done','ignored','all'].includes(id))dgLoad(id)},
  dgset:async v=>{if(!isAdmin(me()))return;const[id,st]=String(v).split('|');if(!/^\d+$/.test(id)||!['open','done','ignored'].includes(st))return;
    const r=await CL.sb.rpc('nx_diag_set',{p_id:+id,p_status:st});if(r.error)return toast(r.error.message);dgLoad()},
  dgpurge:async()=>{if(!isAdmin(me()))return;const r=await CL.sb.rpc('nx_diag_set',{p_id:0,p_status:'purge'});if(r.error)return toast(r.error.message);toast(t('Resueltos e ignorados antiguos eliminados','Old resolved and ignored items removed'));dgLoad()},
  dgcopy:async()=>{const x=dgReport();if(!x)return;try{await navigator.clipboard.writeText(x);toast(t('Informe copiado','Report copied'))}catch(e){const a=document.createElement('textarea');a.value=x;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast(t('Informe copiado','Report copied'))}catch(_){toast(t('No se pudo copiar','Could not copy'))}a.remove()}}
});
STF['s-diagnostico']=vSDiag;SPERM['s-diagnostico']='admin';TABL['s-diagnostico']=['Diagnóstico','Diagnostics'];sgAdd('s-marca','s-diagnostico');
