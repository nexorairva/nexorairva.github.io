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
  return '<div class="stack" style="gap:4px">'+row(t('Ruta','Route'),p.route)+row(t('Nivel inicial','Initial level'),p.fl)+row(t('Distancia','Distance'),p.dist?p.dist+' nm':'')+row(t('Tiempo estimado','Est. time'),ete?hm(ete):'')+row(t('Combustible','Block fuel'),p.fuel?p.fuel+' '+(p.units||''):'')+row('Pax',p.pax)+cmp+
    (/^https:\/\/www\.simbrief\.com\//.test(p.pdf||'')?'<a class="btn pri pdfbtn" href="'+esc(p.pdf)+'" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/></svg><span>'+t('Abrir plan en PDF','Open PDF plan')+'</span></a><p class="muted" style="margin:6px 0 0;font-size:.8rem">'+t('Se abre en una pestaña nueva: pulsa Ctrl+P (o ⌘P) para imprimirlo.','Opens in a new tab: press Ctrl+P (or ⌘P) to print it.')+'</p>':'')+'</div>'}
(function(){const old=A.sbgen;
  A.sbgen=function(id){const r=S.res.find(x=>x.id===id&&S.session&&x.pilot===S.session.id);
    if(!r||r.sbGen)return old(id);   /* sin reserva o briefing ya hecho: comportamiento de siempre */
    const u=new URL(sbLink(r)),q=u.searchParams,o=q.get('orig'),d=q.get('dest'),ty=q.get('type'),ts=Math.round(Date.now()/1000);
    if(window.__sbBusy&&Date.now()-window.__sbBusy<90000){toast(t('Ya se está generando el plan. Espera unos segundos.','The plan is already being generated. Wait a few seconds.'));return}   /* evita doble clic: dos ventanas y dos planes */
    window.__sbBusy=Date.now();clearInterval(window.__sbIv);
    const free=()=>{window.__sbBusy=0};
    const w=window.open('about:blank','SBworker','width=600,height=315');   /* se abre ya, dentro del clic, para que no lo bloquee el navegador */
    /* Si el servicio de firma no responde: se abre SimBrief con los datos rellenados en esa misma ventana y se da el briefing por generado (antes había que pulsar dos veces) */
    const fb=()=>{free();r.sbGen=r.sbGen||Date.now();r.sbOpened=1;rlog(r,t('Briefing generado con SimBrief','Briefing generated with SimBrief'));save();render();try{w.resizeTo(1000,800);w.location.href=sbLink(r)}catch(e){window.open(sbLink(r),'_blank','noopener')}toast(t('Abriendo SimBrief con los datos de tu vuelo…','Opening SimBrief with your flight data…'))};
    if(!w){free();toast(t('Permite las ventanas emergentes para generar el plan.','Allow pop-ups to generate the plan.'));return}
    sbJsonp('o='+o+'&d='+d+'&ty='+ty+'&ts='+ts+'&op='+encodeURIComponent(SB_OUT)).then(s=>{
      if(!s||!s.ok){fb();return}
      const f=document.createElement('form');f.method='get';f.action='https://www.simbrief.com/ofp/ofp.loader.api.php';f.target='SBworker';f.style.display='none';
      const add=(n,v)=>{const i=document.createElement('input');i.type='hidden';i.name=n;i.value=v;f.appendChild(i)};
      q.forEach((v,k)=>{if(k==='orig'||k==='dest'||k==='type'||k==='pid')add(k==='pid'?'pid':k,v)});
      const so=r.sbOpt||{};['airline','fltnum','reg','callsign','cpt','manualrmk','acdata','pax','fl','altn','route','civalue'].forEach(k=>{if(q.get(k)!==null)add(k,q.get(k))});add('units',so.units||q.get('units')||'KGS');SBSEL.forEach(k=>{if(k!=='units'&&so[k])add(k,so[k])});
      add('apicode',s.api_code);add('outputpage',SB_OUT);add('timestamp',String(ts));
      document.body.appendChild(f);f.submit();f.remove();
      toast(t('Generando el plan en SimBrief…','Generating the plan in SimBrief…'));
      const read=n=>sbJsonp('ofp='+s.ofp_id,9000).then(x=>{
          if(!x||!x.ok){if(n<4){setTimeout(()=>read(n+1),2500);return}free();toast(t('No se completó el plan de SimBrief. Inténtalo de nuevo.','The SimBrief plan was not completed. Try again.'));return}
          free();r.sbGen=Date.now();r.sbPlan=x.plan;r.sbOfp=x.ofp_id;rlog(r,t('Briefing generado con SimBrief','Briefing generated with SimBrief'));save();render();toast(t('Plan de SimBrief recibido.','SimBrief plan received.'))
        }).catch(()=>{if(n<4){setTimeout(()=>read(n+1),2500);return}free();toast(t('No se pudo leer el plan de SimBrief.','Could not read the SimBrief plan.'))});
      window.__sbIv=setInterval(()=>{if(!w.closed)return;clearInterval(window.__sbIv);toast(t('Leyendo el plan de SimBrief…','Reading the SimBrief plan…'));read(0)},500)
    }).catch(fb)}})();
