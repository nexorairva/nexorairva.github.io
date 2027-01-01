/* ===== Eventos con vuelo propuesto: «Acceder al vuelo» =====
   El evento puede llevar una ruta propuesta (salida y destino ICAO, opcionales; los eventos que no son un vuelo no la ponen).
   El día del evento, el botón apunta al piloto (hace falta para que su vuelo lleve el remark del evento) y le deja en Rutas con esa ruta ya filtrada. */
const evIcao=v=>{v=String(v||'').trim().toUpperCase();return /^[A-Z]{4}$/.test(v)?v:undefined};
const evRt=d=>{const a=evIcao(d.get('rf')),b=evIcao(d.get('rt'));return a&&b&&a!==b?{rf:a,rt:b}:{rf:undefined,rt:undefined}};
function evFlightRow(ev,ps){if(!(ev.rf&&ev.rt))return '';
  return `<p class="muted" style="margin:0">${t('Vuelo propuesto: ','Proposed flight: ')}<b class="mono">${esc(ev.rf)} → ${esc(ev.rt)}</b></p>`+
    (ps==='open'&&S.session&&me().status==='Active'?`<div>${btn(t('Acceder al vuelo','Go to the flight'),'evgo',ev.id,'pri sm')}</div>`:ps==='soon'?`<p class="muted" style="margin:0">${t('El acceso al vuelo se abre el día del evento.','Access to the flight opens on the day of the event.')}</p>`:'')}
A.evgo=id=>{const ev=S.events.find(x=>x.id===id),p=S.session?me():null;if(!ev||!p||p.status!=='Active'||!ev.rf||!ev.rt||perSt(ev.s,ev.e)!=='open')return;
  const was=!!ev.part[p.id];if(!was)ev.part[p.id]=[];
  ui.rt=Object.assign({},ui.rt,{a:ev.rf,b:ev.rt,type:'',hub:'',max:'',tm:'',ok:'',pg:0});
  const hay=Array.isArray(RT)&&RT.some(r=>icaoOf(r[0])===ev.rf&&icaoOf(r[1])===ev.rt);
  location.hash='p-rutas';
  done((was?'':t('Te hemos apuntado al evento. ','You have been signed up for the event. '))+(hay?t('Reserva la ruta ','Book the route ')+ev.rf+' → '+ev.rt+'.':t('Esa ruta no está en el catálogo: avisa al staff.','That route is not in the catalog: tell the staff.')))};
