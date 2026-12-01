/* ----- Centro de operaciones: «Te recomendamos estos vuelos para hoy» (3 a la vez; el botón enseña otros 3) ----- */
function recList(p){const now=Date.now(),mine=new Set(S.res.filter(r=>r.pilot===p.id&&r.status!=='cancelled'&&r.instId).map(r=>r.instId));
  let L=instances().filter(i=>!i.blocked&&i.free>0&&i.ts>now&&!mine.has(i.id)).sort((a,b)=>score(b,p)-score(a,p));
  const today=L.filter(i=>i.ts-now<24*H);return today.length>=3?today:L}
function recCard(p){const L=recList(p),n=L.length,off=n?((ui.recOff|0)%n):0,pick=n?[0,1,2].filter(k=>k<n).map(k=>L[(off+k)%n]):[];
  const row=i=>`<div style="gap:10px;flex-wrap:wrap"><span style="min-width:0">${rt(i.from,i.to)} <span class="muted">${esc(apName(i.from))} → ${esc(apName(i.to))}</span><br><small class="muted">${fdt(i.ts)} · ${fh(i.mins)} · ${TYPES[i.type].n}</small></span>${btn(t('Reservar','Book'),'rsv',i.id,'pri sm')}</div>`;
  return card(t('Te recomendamos estos vuelos para hoy','We recommend these flights for today'),pick.length?`<div class="list">${pick.map(row).join('')}</div>`:`<div class="empty">${t('Ahora mismo no hay vuelos disponibles.','No flights available right now.')}</div>`,
    `${n>3?btn(t('Recomiéndame otros 3','Recommend 3 more'),'rec3','','sm'):''} ${btn(t('Ver todos','See all'),'findfl','','sm')}`)}
Object.assign(A,{rec3:()=>{ui.recOff=(ui.recOff|0)+3;render()}});
