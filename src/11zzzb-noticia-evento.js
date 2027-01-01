/* ===== Noticia con «tarjeta de evento» =====
   Una noticia puede enlazarse a un evento (campo evid dentro de la propia noticia; evs = copia de sus datos por si el visitante no lee los eventos).
   En Noticias sale como tarjeta destacada: banner a todo el ancho, etiqueta EVENTO, fechas, aeronave, red, puntos, insignia y botón «Apuntarme».
   Si se edita el evento, la tarjeta usa los datos vivos. Sin cambios de esquema. */
const nwEvOf=n=>{if(!n||!n.evid)return null;return (S.events||[]).find(x=>x.id===n.evid)||n.evs||null};
const nwEvIn=ms=>{const m=Math.max(1,Math.round(ms/MIN)),d=Math.floor(m/1440),h=Math.floor(m%1440/60);return d>=1?d+' '+(d===1?t('día','day'):t('días','days'))+(h?' '+h+' h':''):h>=1?h+' h '+pad(m%60)+' min':m+' min'};
function nwEvField(e){const L=(S.events||[]).slice().sort((a,b)=>b.s-a.s);return `<label class="full">${t('Tarjeta de evento (opcional): enlazar esta noticia con un evento','Event card (optional): link this news item to an event')}<select name="evid"><option value="">${t('No: noticia normal','No: regular news')}</option>${L.map(v=>`<option value="${esc(v.id)}"${e&&e.evid===v.id?' selected':''}>${esc(v.n)} · ${fd(v.s)}</option>`).join('')}</select></label>`}
function nwEvRead(d){const id=d.get('evid'),v=id&&(S.events||[]).find(x=>x.id===id);return v?{evid:id,evs:{n:v.n,s:v.s,e:v.e,ac:v.ac,red:v.red,x:v.x,rw:v.rw,rf:v.rf,rt:v.rt,h:v.h}}:{evid:undefined,evs:undefined}}
function nwEvCard(n){const e=nwEvOf(n);if(!e)return '';
  const live=(S.events||[]).some(x=>x.id===n.evid),now=Date.now(),ended=now>e.e,p=S.session?me():null,act=!!(p&&p.status==='Active'),joined=!!(live&&p&&(e.part||{})[p.id]),
    st=now<e.s?t('Empieza en ','Starts in ')+nwEvIn(e.s-now):ended?t('Finalizado','Finished'):t('En curso ahora','Happening now'),
    a=fd(e.s),b=fd(e.e),rw=e.rw&&(S.rew||[]).find(r=>r.id===e.rw),ty=e.ac&&(TYPES[e.ac]?TYPES[e.ac].mf+' '+TYPES[e.ac].n:e.ac),
    chips=[`📅 ${a===b?a:a+' → '+b}`,ty?`✈ ${esc(ty)}`:'',e.red?`🌐 ${esc(e.red)}`:'',e.x?`+${nf(e.x)} ${t('pts extra','extra pts')}`:'',rw?`🏅 ${esc(rw.n)}`:'',e.h?`🕒 ${esc(evHora(e))}`:'',e.rf&&e.rt?`🛫 ${esc(e.rf)} → ${esc(e.rt)}`:''].filter(Boolean),
    act_=ended||!live?'':joined?pill(t('Inscrito','Joined'),'acc'):act?btn(t('Apuntarme','Join'),'evjoin',e.id,'pri'):`<span class="muted">${t('Entra como piloto activo para apuntarte','Sign in as an active pilot to join')}</span>`;
  return `<div class="card nws nwev ${nwCls(n)}">${bnImg(n.banner||e.banner,n.n)}<div class="evb">${nwTag(n)}<span class="evtag">🎟 ${t('EVENTO','EVENT')}</span><h3>${esc(n.n)}</h3><p style="white-space:pre-line;margin:0">${esc(n.b)}</p><div class="evc">${chips.map(c=>`<span>${c}</span>`).join('')}</div><div class="evw"><b class="mono">${st}</b>${act_}${live&&!ended&&now>=e.s&&act&&e.rf&&e.rt?btn(t('Acceder al vuelo','Go to the flight'),'evgo',n.evid,'pri'):''}</div><span class="muted">${fd(n.ts)}</span></div></div>`}
