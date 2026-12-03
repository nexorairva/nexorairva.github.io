/* SimBrief APIv1: la firma la calcula un PHP en api.nexoraair.com (la clave nunca está en la web).
   Si ese servicio no responde, se usa el método anterior (enlace con los datos rellenos). */
const SB_API='https://api.nexoraair.com/simbrief-firma.php',SB_OUT='https://nexoraair.com/';
function sbJsonp(q,ms){return new Promise((ok,ko)=>{const cb='nxsb'+Math.random().toString(36).slice(2,9),s=document.createElement('script');
  const end=()=>{clearTimeout(to);delete window[cb];s.remove()},to=setTimeout(()=>{end();ko(new Error('timeout'))},ms||7000);
  window[cb]=d=>{end();ok(d)};s.onerror=()=>{end();ko(new Error('load'))};s.src=SB_API+'?'+q+'&cb='+cb;document.head.appendChild(s)})}
function sbLeft(r){const f=liveFlights().find(x=>x.id===r.id);if(!f||f.eta==null)return null;return f}
function sbPlanView(r,live){const p=r.sbPlan;if(!p)return '';
  const row=(a,b)=>b?'<div><span class="muted">'+a+'</span> <b>'+esc(b)+'</b></div>':'';
  const hm=sec=>Math.floor(sec/3600)+' h '+String(Math.round(sec%3600/60)).padStart(2,'0')+' min',ete=+p.ete||0;
  let cmp='';const f=live?sbLeft(r):null;
  if(f){const done=f.pr>=.97,planR=ete?Math.max(0,Math.round(ete*(1-f.pr))):null;
    cmp=row(t('Progreso','Progress'),Math.round(f.pr*100)+'%')+row(t('Llegada prevista','ETA'),done?t('Desembarcando','Deplaning'):f.etaZ+'Z · '+hm(f.eta*60))+(planR!=null&&!done?row(t('Según el plan quedarían','Plan says remaining'),hm(planR)+(Math.abs(f.eta*60-planR)>600?' ('+(f.eta*60>planR?'+':'−')+Math.round(Math.abs(f.eta*60-planR)/60)+' min)':'')):'')}
  return '<div class="stack" style="gap:4px">'+row(t('Ruta','Route'),p.route)+row(t('Nivel inicial','Initial level'),p.fl)+row(t('Distancia','Distance'),p.dist?p.dist+' nm':'')+row(t('Tiempo estimado','Est. time'),ete?hm(ete):'')+row(t('Combustible','Block fuel'),p.fuel?p.fuel+' '+(p.units||''):'')+row('Pax',p.pax)+cmp+
    (/^https:\/\/www\.simbrief\.com\//.test(p.pdf||'')?'<a class="btn sm" href="'+esc(p.pdf)+'" target="_blank" rel="noopener">PDF</a>':'')+'</div>'}
(function(){const old=A.sbgen;
  A.sbgen=function(id){const r=S.res.find(x=>x.id===id&&S.session&&x.pilot===S.session.id);
    if(!r||r.sbGen)return old(id);   /* sin reserva o briefing ya hecho: comportamiento de siempre */
    const u=new URL(sbLink(r)),q=u.searchParams,o=q.get('orig'),d=q.get('dest'),ty=q.get('type'),ts=Math.round(Date.now()/1000);
    const w=window.open('about:blank','SBworker','width=600,height=315');   /* se abre ya, dentro del clic, para que no lo bloquee el navegador */
    const fb=()=>{try{w&&w.close()}catch(e){}old(id)};
    if(!w){toast(t('Permite las ventanas emergentes para generar el plan.','Allow pop-ups to generate the plan.'));return}
    sbJsonp('o='+o+'&d='+d+'&ty='+ty+'&ts='+ts+'&op='+encodeURIComponent(SB_OUT)).then(s=>{
      if(!s||!s.ok){fb();return}
      const f=document.createElement('form');f.method='get';f.action='https://www.simbrief.com/ofp/ofp.loader.api.php';f.target='SBworker';f.style.display='none';
      const add=(n,v)=>{const i=document.createElement('input');i.type='hidden';i.name=n;i.value=v;f.appendChild(i)};
      q.forEach((v,k)=>{if(k==='orig'||k==='dest'||k==='type'||k==='pid')add(k==='pid'?'pid':k,v)});
      const so=r.sbOpt||{};['airline','fltnum','reg','callsign','cpt','manualrmk','pax','fl','altn','route','civalue'].forEach(k=>{if(q.get(k)!==null)add(k,q.get(k))});add('units',so.units||q.get('units')||'KGS');SBSEL.forEach(k=>{if(k!=='units'&&so[k])add(k,so[k])});
      add('apicode',s.api_code);add('outputpage',SB_OUT);add('timestamp',String(ts));
      document.body.appendChild(f);f.submit();f.remove();
      toast(t('Generando el plan en SimBrief…','Generating the plan in SimBrief…'));
      const iv=setInterval(()=>{if(!w.closed)return;clearInterval(iv);
        sbJsonp('ofp='+s.ofp_id,9000).then(x=>{
          if(!x||!x.ok){toast(t('No se completó el plan de SimBrief. Inténtalo de nuevo.','The SimBrief plan was not completed. Try again.'));return}
          r.sbGen=Date.now();r.sbPlan=x.plan;r.sbOfp=x.ofp_id;rlog(r,t('Briefing generado con SimBrief','Briefing generated with SimBrief'));save();render();toast(t('Plan de SimBrief recibido.','SimBrief plan received.'))
        }).catch(()=>toast(t('No se pudo leer el plan de SimBrief.','Could not read the SimBrief plan.')))},500)
    }).catch(fb)}})();
