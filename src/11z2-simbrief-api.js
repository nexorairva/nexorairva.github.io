/* SimBrief APIv1: la firma la calcula un PHP en api.nexoraair.com (la clave nunca está en la web).
   Si ese servicio no responde, se usa el método anterior (enlace con los datos rellenos). */
const SB_API='https://api.nexoraair.com/simbrief-firma.php',SB_OUT='https://nexoraair.com/';
function sbJsonp(q,ms){return new Promise((ok,ko)=>{const cb='nxsb'+Math.random().toString(36).slice(2,9),s=document.createElement('script');
  const end=()=>{clearTimeout(to);delete window[cb];s.remove()},to=setTimeout(()=>{end();ko(new Error('timeout'))},ms||10000);
  window[cb]=d=>{end();ok(d)};s.onerror=()=>{end();ko(new Error('load'))};s.src=SB_API+'?'+q+'&cb='+cb;document.head.appendChild(s)})}
function sbLeft(r){const f=liveFlights().find(x=>x.id===r.id);if(!f||f.eta==null)return null;return f}
function sbPlanView(r,live){const p=r.sbPlan;if(!p)return '';
  const row=(a,b)=>b?'<div><span class="muted">'+a+'</span> <b>'+esc(b)+'</b></div>':'';
  const hm=sec=>Math.floor(sec/3600)+' h '+String(Math.round(sec%3600/60)).padStart(2,'0')+' min',ete=+p.ete||0;
  let cmp='';const f=live?sbLeft(r):null;
  if(f){const done=f.pr>=.97,planR=ete?Math.max(0,Math.round(ete*(1-f.pr))):null;
    cmp=row(t('Progreso','Progress'),Math.round(f.pr*100)+'%')+row(t('Llegada prevista','ETA'),done?t('Desembarcando','Deplaning'):f.etaZ+'Z · '+hm(f.eta*60))+(planR!=null&&!done?row(t('Según el plan quedarían','Plan says remaining'),hm(planR)+(Math.abs(f.eta*60-planR)>600?' ('+(f.eta*60>planR?'+':'−')+Math.round(Math.abs(f.eta*60-planR)/60)+' min)':'')):'')}
  const tile=(a,b)=>b?'<div><small>'+a+'</small><b>'+esc(b)+'</b></div>':'';
  return '<div class="stack" style="gap:10px">'+(p.route?'<div class="sbrt"><small>'+t('Ruta','Route')+'</small><span class="mono">'+esc(p.route)+'</span></div>':'')+'<div class="sbk">'+tile(t('Distancia','Distance'),p.dist?p.dist+' nm':'')+tile(t('Tiempo estimado','Est. time'),ete?hm(ete):'')+tile(t('Nivel inicial','Initial level'),p.fl)+tile(t('Combustible','Block fuel'),p.fuel?p.fuel+' '+(p.units||''):'')+tile('Pax',p.pax)+'</div>'+(cmp?'<div class="stack" style="gap:4px">'+cmp+'</div>':'')+
(/^https:\/\/www\.simbrief\.com\//.test(p.pdf||'')?'<a class="btn pri pdfbtn" href="'+esc(p.pdf)+'" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/></svg><span>'+t('Abrir plan en PDF','Open PDF plan')+'</span></a><p class="muted" style="margin:6px 0 0;font-size:.8rem">'+t('Se abre en una pestaña nueva: pulsa Ctrl+P (o ⌘P) para imprimirlo.','Opens in a new tab: press Ctrl+P (or ⌘P) to print it.')+'</p>':'')+'</div>'}
/* lectura del plan de SimBrief: éxito, o fallo con aviso que no se pierde (ventana) y botón para reintentar sin volver a generar */
/* el check-in se hace solo al generar el briefing */
function sbAutoCheckin(r){if(r.status==='reserved'){r.status='checkedin';r.checkin=Date.now();rlog(r,t('Check-in automático al generar el briefing','Automatic check-in when the briefing was generated'))}}
/* al llegar el plan se abre la página «Flight Briefing» de SimBrief (la del último plan), que es donde está «Prefile on a Network» para enviarlo a IVAO/VATSIM; si el navegador lo bloquea (han pasado segundos desde el clic) se ofrece un botón */
const SB_BRIEF='https://dispatch.simbrief.com/briefing/latest';
function sbOpenPlan(r){let w=null;try{w=window.open(SB_BRIEF,'_blank')}catch(e){}
  if(!w)modal(t('Plan de SimBrief listo','SimBrief plan ready'),`<div class="pad stack"><p>${t('Tu plan se ha generado. Abre SimBrief y, en «Prefile on a Network», envíalo a ','Your plan has been generated. Open SimBrief and, under “Prefile on a Network”, send it to ')}${r.platform==='IVAO'?'IVAO':'VATSIM'}.</p><a class="btn pri pdfbtn" href="${SB_BRIEF}" target="_blank" rel="noopener" data-a="xm"><span>${t('Abrir SimBrief','Open SimBrief')}</span></a></div>`)}
function sbReadOk(r,x){r.sbGen=Date.now();sbAutoCheckin(r);r.sbPlan=x.plan;r.sbOfp=x.ofp_id;delete r.sbPend;rlog(r,t('Briefing generado con SimBrief','Briefing generated with SimBrief'));save();render();toast(t('Plan de SimBrief recibido. Comprueba el campo 18 al presentarlo.','SimBrief plan received. Check field 18 when filing it.'));sbOpenPlan(r)}
function sbReadFail(r,ofp,x,e){r.sbPend=ofp;save();const det=x?JSON.stringify(x).slice(0,240):(e&&e.message)||'sin respuesta';
  modal(t('No hemos podido leer el plan de SimBrief','We could not read the SimBrief plan'),`<div class="pad stack"><p>${t('SimBrief ha generado tu plan, pero el servicio de NEXORA AIR no ha podido leerlo, así que el briefing no queda registrado en la reserva. Puedes reintentar la lectura (sin volver a generar el plan) o, si sigue fallando, generarlo de nuevo.','SimBrief generated your plan, but the NEXORA AIR service could not read it, so the briefing is not recorded on the booking. You can retry reading it (without generating the plan again) or, if it keeps failing, generate it again.')}</p><p class="muted mono" style="word-break:break-word;font-size:.85em">${t('Detalle técnico: ','Technical detail: ')}${esc(det)}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Reintentar leer el plan','Retry reading the plan'),'sbretry',r.id,'pri')}<button class="btn" data-a="xm">${t('Cerrar','Close')}</button></div></div>`)}
Object.assign(A,{sbretry:id=>{const r=S.res.find(x=>x.id===id&&S.session&&x.pilot===S.session.id);if(!r||!r.sbPend)return modal();modal();toast(t('Leyendo el plan de SimBrief…','Reading the SimBrief plan…'));
  sbJsonp('ofp='+r.sbPend,9000).then(x=>{if(x&&x.ok)sbReadOk(r,x);else sbReadFail(r,r.sbPend,x)}).catch(e=>sbReadFail(r,r.sbPend,null,e))}});
/* registro de pasos del último intento (solo lo ve el staff en la prueba de la reserva): sirve para saber dónde se queda un intento que falla */
function sbStep(r,m){try{r.sbDbg=(r.sbDbg||[]).concat([[Date.now(),m]]).slice(-12)}catch(e){}}
(function(){const old=A.sbgen;
  A.sbgen=function(id){const r=S.res.find(x=>x.id===id&&S.session&&x.pilot===S.session.id);
    if(!r||(r.sbGen&&!r.sbPlan))return old(id);   /* sin reserva, o briefing hecho sin plan leído (método anterior): comportamiento de siempre. Con plan leído, «Volver a recargar» genera un plan nuevo (si no, IVAO importaría el viejo) */
    const u=new URL(sbLink(r)),q=u.searchParams,o=q.get('orig'),d=q.get('dest'),ty=q.get('type'),ts=Math.round(Date.now()/1000);
    if(window.__sbBusy&&Date.now()-window.__sbBusy<90000){toast(t('Ya se está generando el plan. Espera unos segundos.','The plan is already being generated. Wait a few seconds.'));return}   /* evita doble clic: dos ventanas y dos planes */
    window.__sbBusy=Date.now();clearInterval(window.__sbIv);clearInterval(window.__sbPoll);r.sbDbg=[];sbStep(r,'clic');
    const free=()=>{window.__sbBusy=0};
    const w=window.open('about:blank','SBworker','width=600,height=315');   /* se abre ya, dentro del clic, para que no lo bloquee el navegador */
    /* Si el servicio de firma no responde: se abre SimBrief con los datos rellenados en esa misma ventana y se da el briefing por generado (antes había que pulsar dos veces) */
    const fb=()=>{free();r.sbSent={via:'enlace',acdata:q.get('acdata')||'',at:Date.now()};r.sbGen=r.sbGen||Date.now();sbAutoCheckin(r);r.sbOpened=1;rlog(r,t('Briefing generado con SimBrief','Briefing generated with SimBrief'));save();render();try{w.resizeTo(1000,800);w.location.href=sbLink(r)}catch(e){window.open(sbLink(r),'_blank','noopener')}toast(t('Abriendo SimBrief con los datos de tu vuelo…','Opening SimBrief with your flight data…'))};
    sbStep(r,w?'ventana abierta':'ventana bloqueada');
    if(!w){free();toast(t('Permite las ventanas emergentes para generar el plan.','Allow pop-ups to generate the plan.'));return}
    sbJsonp('o='+o+'&d='+d+'&ty='+ty+'&ts='+ts+'&op='+encodeURIComponent(SB_OUT)).then(s=>{
      if(!s||!s.ok){sbStep(r,'firma fallida: '+JSON.stringify(s).slice(0,100));fb();return}
      const f=document.createElement('form');f.method='get';f.action='https://www.simbrief.com/ofp/ofp.loader.api.php';f.target='SBworker';f.style.display='none';
      const add=(n,v)=>{const i=document.createElement('input');i.type='hidden';i.name=n;i.value=v;f.appendChild(i)};
      q.forEach((v,k)=>{if(k==='orig'||k==='dest'||k==='type'||k==='pid')add(k==='pid'?'pid':k,v)});
      const so=r.sbOpt||{};['airline','fltnum','reg','callsign','cpt','manualrmk','acdata','pax','fl','altn','route','civalue'].forEach(k=>{if(q.get(k)!==null)add(k,q.get(k))});add('units',so.units||q.get('units')||'KGS');SBSEL.forEach(k=>{if(k!=='units'&&so[k])add(k,so[k])});
      add('apicode',s.api_code);add('outputpage',SB_OUT);add('timestamp',String(ts));
      r.sbSent={via:'api',acdata:q.get('acdata')||'',at:Date.now()};save();document.body.appendChild(f);f.submit();f.remove();
      toast(t('Generando el plan en SimBrief…','Generating the plan in SimBrief…'));
      /* El plan se lee del servicio en cuanto existe, sin depender de la ventana (SimBrief puede tardar más de 30 s y, según el navegador, la ventana puede figurar como cerrada nada más abrirse). Se consulta cada 3 s; solo se da por fallido tras ~15 lecturas fallidas con la ventana ya cerrada o a los 3 minutos */
      let fin=0,fails=0;const t0=Date.now();
      const done=x=>{if(fin)return;fin=1;sbStep(r,'plan leído');free();sbReadOk(r,x)};
      const bad=(x,e)=>{if(fin)return;fin=1;sbStep(r,'lectura fallida: '+(x?JSON.stringify(x).slice(0,120):(e&&e.message)||'sin respuesta'));free();sbReadFail(r,s.ofp_id,x,e)};
      sbStep(r,'firma OK, formulario enviado a SimBrief (ventana '+(w.closed?'ya cerrada':'abierta')+')');
      const tick=()=>{if(fin)return;let last=null,err=null;
        sbJsonp('ofp='+s.ofp_id,8000).then(x=>{if(x&&x.ok)return done(x);last=x;throw new Error('no listo')}).catch(e=>{err=e;if(fin)return;if(w.closed)fails++;
          if(fails>=15||Date.now()-t0>180000)return bad(last,err)}).then(()=>{if(!fin)setTimeout(tick,3000)})};
      setTimeout(tick,3000);setTimeout(()=>{if(!fin)toast(t('SimBrief sigue generando el plan… puede tardar un poco.','SimBrief is still generating the plan… it may take a moment.'))},25000)
    }).catch(e=>{sbStep(r,'servicio de firma sin respuesta: '+(e&&e.message));fb()})}})();
Object.assign(A,{sbtest:k=>{ui.sbTest=k||'';render()}});
