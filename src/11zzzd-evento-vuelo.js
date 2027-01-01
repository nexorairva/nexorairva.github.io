/* ===== Eventos con vuelo propuesto: «Acceder al vuelo» =====
   El evento puede llevar una ruta propuesta (salida y destino ICAO, opcionales; los eventos que no son un vuelo no la ponen).
   El día del evento, el botón apunta al piloto (hace falta para que su vuelo lleve el remark del evento) y le deja en Rutas con esa ruta ya filtrada. */
const evIcao=v=>{v=String(v||'').trim().toUpperCase();return /^[A-Z]{4}$/.test(v)?v:undefined};
const evHr=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v||''))?String(v):undefined;
const evRt=d=>{const a=evIcao(d.get('rf')),b=evIcao(d.get('rt')),h=evHr(d.get('h'));return a&&b&&a!==b?{rf:a,rt:b,h}:{rf:undefined,rt:undefined,h}};
/* hora del evento (UTC) y su equivalente en la hora del propio piloto */
const evTs=ev=>ev&&ev.h?ev.s+(+ev.h.slice(0,2)*60+ +ev.h.slice(3))*60000:0;
const evHora=ev=>{if(!(ev&&ev.h))return '';const l=new Date(evTs(ev)).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});return ev.h+' UTC'+(l&&l!==ev.h?' · '+l+t(' (tu hora)',' (your time)'):'')};
function evFlightRow(ev,ps){const hr=ev.h?`<p class="muted" style="margin:0">${t('Hora del evento: ','Event time: ')}<b class="mono">${esc(evHora(ev))}</b></p>`:'';if(!(ev.rf&&ev.rt))return hr;
  return hr+`<p class="muted" style="margin:0">${t('Vuelo propuesto: ','Proposed flight: ')}<b class="mono">${esc(ev.rf)} → ${esc(ev.rt)}</b></p>`+
    (ps==='open'&&S.session&&me().status==='Active'?`<div>${btn(t('Acceder al vuelo','Go to the flight'),'evgo',ev.id,'pri sm')}</div>`:ps==='soon'?`<p class="muted" style="margin:0">${t('El acceso al vuelo se abre el día del evento.','Access to the flight opens on the day of the event.')}</p>`:'')}
A.evgo=id=>{const ev=S.events.find(x=>x.id===id),p=S.session?me():null;if(!ev||!p||p.status!=='Active'||!ev.rf||!ev.rt||perSt(ev.s,ev.e)!=='open')return;
  const was=!!ev.part[p.id];if(!was)ev.part[p.id]=[];
  ui.rt=Object.assign({},ui.rt,{a:ev.rf,b:ev.rt,type:'',hub:'',max:'',tm:'',ok:'',pg:0});
  const hay=Array.isArray(RT)&&RT.some(r=>icaoOf(r[0])===ev.rf&&icaoOf(r[1])===ev.rt);
  location.hash='p-rutas';
  done((was?'':t('Te hemos apuntado al evento. ','You have been signed up for the event. '))+(hay?t('Reserva la ruta ','Book the route ')+ev.rf+' → '+ev.rt+'.':t('Esa ruta no está en el catálogo: avisa al staff.','That route is not in the catalog: tell the staff.')))};

/* Aviso en Resumen los días del evento: «Hoy hay evento», con la hora y, si lo hay, el botón al vuelo propuesto */
function evBanner(){if(!S.session)return '';const p=me();if(!p||p.status!=='Active')return '';
  const L=(S.events||[]).filter(e=>perSt(e.s,e.e)==='open');if(!L.length)return '';
  return L.map(e=>{const j=!!(e.part&&e.part[p.id]);
    return `<div class="card pad" style="border-color:var(--lime,#7ED321)"><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between"><div style="min-width:220px;flex:1"><b>🎟 ${t('Hoy hay evento: ','Event today: ')}${esc(e.n)}</b><div class="muted" style="font-size:.92rem">${e.h?t('Hora: ','Time: ')+'<b class="mono">'+esc(evHora(e))+'</b>':t('Consulta la hora en el evento.','Check the time in the event.')}${e.rf&&e.rt?' · <b class="mono">'+esc(e.rf)+' → '+esc(e.rt)+'</b>':''}${j?' · '+t('Ya estás inscrito.','You are signed up.'):''}</div></div><div style="display:flex;gap:8px;flex-wrap:wrap">${e.rf&&e.rt?btn(t('Acceder al vuelo','Go to the flight'),'evgo',e.id,'pri sm'):''}${btn(t('Ver evento','View event'),'evver','','sm')}</div></div></div>`}).join('')}
A.evver=()=>{location.hash='p-eventos';render()};
