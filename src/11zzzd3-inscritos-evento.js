/* Staff › Tours, eventos y retos › «Inscritos en eventos»: quién se ha apuntado a cada evento y cuántos vuelos ha vinculado */
function evInsView(){const L=(S.events||[]).slice().sort((a,b)=>b.s-a.s);
  if(!L.length)return `<div class="card empty">${t('No hay eventos.','No events.')}</div>`;
  return L.map(e=>{const ids=Object.keys(e.part||{}),st=perSt(e.s,e.e),
      rows=ids.map(id=>{const p=pilot(id),fl=e.part[id]||[],ok=fl.filter(x=>S.log.some(l=>l.id===x&&l.status==='Completado')).length;
        return [`<span class="mono">${esc(id)}</span>`,p?esc(p.name):'<span class="muted">'+t('(cuenta eliminada)','(deleted account)')+'</span>',p&&p.status&&p.status!=='Active'?pill(p.status,'warn'):'',fl.length,ok?pill(ok+' '+t('completado(s)','completed'),'good'):(st==='ended'?'<span class="muted">'+t('sin vuelo','no flight')+'</span>':'<span class="muted">'+t('pendiente','pending')+'</span>')]});
    const vol=ids.filter(id=>(e.part[id]||[]).some(x=>S.log.some(l=>l.id===x&&l.status==='Completado'))).length;
    return card(esc(e.n)+' · '+(st==='open'?t('en curso','open'):st==='soon'?t('próximo','upcoming'):t('finalizado','ended')),
      `<div class="pad"><p class="muted" style="margin:0 0 8px">${fd(e.s)}${e.rng&&fd(e.e)!==fd(e.s)?' → '+fd(e.e):''}${e.h?' · '+esc(evHora(e)):''}${e.rf&&e.rt?' · '+esc(e.rf)+' → '+esc(e.rt):''} · <b>${ids.length}</b> ${t('inscritos','signed up')} · <b>${vol}</b> ${t('con vuelo completado','with a completed flight')}</p></div>`+
      tbl([t('ID','ID'),t('Piloto','Pilot'),t('Estado','Status'),t('Vuelos vinculados','Linked flights'),t('Vuelo del evento','Event flight')],rows,t('Todavía no se ha inscrito nadie.','Nobody has signed up yet.')))}).join('')}
