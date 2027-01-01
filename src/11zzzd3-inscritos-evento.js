/* Staff › Tours, eventos y retos › Eventos: «Ver inscritos» despliega, bajo la tabla, quién se ha apuntado al evento y cuántos vuelos ha vinculado */
A.evins=id=>{ui.evIns=ui.evIns===id?null:id;render()};
function evInsBlock(){const e=ui.evIns&&(S.events||[]).find(x=>x.id===ui.evIns);if(!e)return '';
  const ids=Object.keys(e.part||{}),st=perSt(e.s,e.e),done_=x=>S.log.some(l=>l.id===x&&l.status==='Completado'),
    rows=ids.map(id=>{const p=pilot(id),fl=e.part[id]||[],ok=fl.filter(done_).length;
      return [`<span class="mono">${esc(id)}</span>`,p?esc(p.name):'<span class="muted">'+t('(cuenta eliminada)','(deleted account)')+'</span>',p&&p.status&&p.status!=='Active'?pill(p.status,'warn'):'',fl.length,ok?pill(ok+' '+t('completado(s)','completed'),'good'):(st==='ended'?'<span class="muted">'+t('sin vuelo','no flight')+'</span>':'<span class="muted">'+t('pendiente','pending')+'</span>')]}),
    vol=ids.filter(id=>(e.part[id]||[]).some(done_)).length;
  return card(t('Inscritos en ','Signed up to ')+esc(e.n),
    `<div class="pad"><p class="muted" style="margin:0 0 8px">${fd(e.s)}${e.rng&&fd(e.e)!==fd(e.s)?' → '+fd(e.e):''}${e.h?' · '+esc(evHora(e)):''}${e.rf&&e.rt?' · '+esc(e.rf)+' → '+esc(e.rt):''} · <b>${ids.length}</b> ${t('inscritos','signed up')} · <b>${vol}</b> ${t('con vuelo completado','with a completed flight')}</p></div>`+
    tbl([t('ID','ID'),t('Piloto','Pilot'),t('Estado','Status'),t('Vuelos vinculados','Linked flights'),t('Vuelo del evento','Event flight')],rows,t('Todavía no se ha inscrito nadie.','Nobody has signed up yet.')))}
