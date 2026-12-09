/* ----- Herramientas para pilotos (en «Enlaces de interés»): generador de squawk y pista en uso según el viento -----
   Squawk: se genera en el navegador (no hay API pública que dé códigos libres: los asigna cada ATC/red).
   Pista: pistas de airport-info.json (OurAirports) + METAR de la función «wx» (NOAA). Orientativo, no sustituye al ATIS ni al ATC. */
const SQ_BAD=new Set(['0000','1200','2000','1000','7000','7400','7500','7600','7700','7777']);
const sqOk=c=>!SQ_BAD.has(c)&&!/00$/.test(c)&&!/^7[5-7]/.test(c);
function sqGen(){const b=new Uint8Array(8);let c;do{crypto.getRandomValues(b);c=''+(b[0]&7)+(b[1]&7)+(b[2]&7)+(b[3]&7)}while(!sqOk(c));return c}
const sqS=()=>(ui.sq=ui.sq||{c:'',h:[]});
const SQ_REF=[['7500',['Interferencia ilícita (secuestro)','Unlawful interference (hijack)']],['7600',['Fallo de comunicaciones','Radio failure']],['7700',['Emergencia general','General emergency']],['2000',['IFR sin código asignado (Europa/Atlántico)','IFR with no code assigned (Europe/Atlantic)']],['7000',['VFR (Europa)','VFR (Europe)']],['1200',['VFR (EE. UU. y Canadá)','VFR (USA and Canada)']]];
function sqCard(){const s=sqS();
  return card(t('Generador de squawk','Squawk generator'),`<div class="pad stack"><p class="muted" style="margin:0">${t('Un código aleatorio válido (4 dígitos del 0 al 7) que evita los códigos reservados y emergencias. Úsalo si vuelas sin ATC; en VATSIM e IVAO el controlador te asigna el suyo.','A valid random code (4 digits, 0–7) that avoids reserved and emergency codes. Use it when flying without ATC; on VATSIM and IVAO the controller assigns yours.')}</p>
  <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div class="mono" id="sq-v" style="font-size:2.6rem;font-weight:800;letter-spacing:.14em;color:var(--lime);min-width:5.2ch">${s.c||'····'}</div>${btn(t('Generar','Generate'),'sqnew','','pri')}${s.c?btn(t('Copiar','Copy'),'sqcopy','','sm'):''}</div>
  ${s.h.length?`<p class="muted" style="margin:0">${t('Anteriores','Previous')}: ${s.h.map(x=>`<span class="mono">${x}</span>`).join(' · ')}</p>`:''}
  <details><summary class="muted" style="cursor:pointer">${t('Códigos especiales','Special codes')}</summary><div class="stack" style="margin-top:8px">${SQ_REF.map(x=>`<div><b class="mono">${x[0]}</b> · ${t(x[1][0],x[1][1])}</div>`).join('')}</div></details></div>`)}
/* ---- pista en uso ---- */
const rwS=()=>(ui.rw=ui.rw||{i:'',busy:0});
function rwEnds(info){const o=[];(info.r||[]).forEach(x=>{const P=String(x[0]).split('/');if(P.length<2)return;if(/WATER/.test(x[3]||''))return;
  const L=x[1]||0;P.forEach(d=>{const m=/^(\d{1,2})([LRC]?)$/.exec(d.trim());if(!m)return;let n=+m[1];if(!n||n>36)return;o.push({d:d.trim(),n,h:n*10,len:L,w:x[2]||0})})});return o}
function rwCalc(m,ends){const ws=+m.wspd||0,gs=+m.wgst||0,var0=m.wdir==='VRB'||m.wdir==null,wd=+m.wdir;
  if(var0||ws<=3)return{calm:true,best:null,rows:ends.slice().sort((a,b)=>b.len-a.len).map(e=>Object.assign({},e,{hw:null,cw:null}))};
  const rows=ends.map(e=>{const a=(wd-e.h)*Math.PI/180,hw=ws*Math.cos(a),cw=ws*Math.sin(a),gc=gs?gs*Math.sin(a):cw;return Object.assign({},e,{hw:Math.round(hw),cw:Math.round(cw),gcw:Math.round(Math.abs(gc))})});
  rows.sort((a,b)=>b.hw-a.hw||b.len-a.len);const top=rows[0];
  const grp=rows.filter(r=>r.n===top.n&&Math.abs(r.hw-top.hw)<=1);return{calm:false,best:grp,rows}}
function rwCard(){const s=rwS(),I=s.i,info=APINFO&&APINFO[I],c=WXC[I];apInfoLoad();
  const nx=typeof myRes==='function'&&S.session&&S.session.id?myRes(S.session.id)[0]:null,quick=nx?wxIds(nx):[];
  let out='';
  if(I){
    if(s.busy||(APINFO==null))out=`<span class="muted">${t('Consultando…','Looking up…')}</span>`;
    else if(!info||!rwEnds(info).length)out=`<span class="muted">${t('No hay datos de pistas de','No runway data for')} <b class="mono">${esc(I)}</b>.</span>`;
    else if(!c||c.err||!c.m)out=`<span class="muted">${(c&&c.err)||!(CL.on||window.WXDEMO)?t('No se pudo obtener el METAR de','Could not get the METAR for'):t('Sin METAR reciente en','No recent METAR at')} <b class="mono">${esc(I)}</b>.</span>`;
    else{const m=c.m,R=rwCalc(m,rwEnds(info)),nm=apName(I);
      const hdr=`<div class="wx-h"><b class="mono">${esc(I)}</b><span>${esc(nm)}</span></div>`;
      const raw=m.rawOb?`<p class="mono muted" style="margin:0;font-size:.82rem;word-break:break-word">${esc(m.rawOb)}</p>`:'';
      if(R.calm)out=hdr+`<div class="pill-row">${pill(t('Viento en calma o variable','Calm or variable wind'),'warn')}</div><p style="margin:0">${t('Con viento flojo se suele usar la pista preferente del aeropuerto (ruido, tráfico). La más larga es','With light wind the airport\'s preferred runway is usually used (noise, traffic). The longest is')} <b class="mono">${esc(R.rows[0].d)}</b>.</p>`+raw;
      else{const b=R.best,nmx=b.map(x=>x.d).join(' / '),h0=b[0];
        out=hdr+`<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><span class="muted">${t('Pista recomendada','Recommended runway')}</span><span class="mono" style="font-size:2.2rem;font-weight:800;color:var(--lime)">${esc(nmx)}</span></div>
        <p style="margin:0">${t('Viento','Wind')} ${m.wdir}° ${m.wspd} kt${m.wgst?' ('+t('ráfagas ','gusts ')+m.wgst+')':''}: ${t('de cara','headwind')} <b>${h0.hw>0?h0.hw:0} kt</b>, ${t('cruzado','crosswind')} <b>${Math.abs(h0.cw)} kt</b>${h0.gcw>Math.abs(h0.cw)?' ('+t('con ráfagas ','with gusts ')+h0.gcw+')':''}.</p>
        ${tbl([t('Pista','Runway'),t('Rumbo','Heading'),t('Viento de cara','Headwind'),t('Cruzado','Crosswind'),t('Longitud','Length')],R.rows.map(r=>{const tail=r.hw<0,xw=Math.abs(r.cw);return [`<b class="mono">${esc(r.d)}</b>`,r.h+'°',tail?`<span style="color:#FB7185">${t('cola','tail')} ${-r.hw} kt</span>`:r.hw+' kt',xw>=15?`<span style="color:#FBBF24">${xw} kt</span>`:xw+' kt',nf(Math.round(r.len*.3048))+' m']}))}`+raw}
    }}
  return card(t('Pista en uso','Active runway'),`<div class="pad stack"><p class="muted" style="margin:0">${t('Indica un aeropuerto (código OACI) y calcula qué pista da más viento de cara con el METAR actual. Es orientativo: el ATIS o el controlador mandan.','Enter an airport (ICAO code) to see which runway gives the most headwind with the current METAR. Indicative only: the ATIS or the controller decides.')}</p>
  <form data-f="rwy" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="rw-i" name="i" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="LEMD" value="${esc(I)}" style="width:7.5em;text-transform:uppercase" aria-label="ICAO"><button class="btn pri" type="submit">${t('Ver pista','Get runway')}</button>${quick.map(q=>btn(q,'rwgo',q,'sm')).join('')}</form>
  ${out}<p class="muted" style="margin:0;font-size:.78rem">${t('Pistas: OurAirports (dominio público). Meteorología: NOAA. Rumbo = número de pista × 10 (magnético aproximado); el viento del METAR es respecto al norte verdadero. Solo para simulación.','Runways: OurAirports (public domain). Weather: NOAA. Heading = runway number × 10 (approx. magnetic); METAR wind is relative to true north. Simulation only.')}</p></div>`)}
function rwRun(i){i=String(i||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);const s=rwS();s.i=i;if(i.length!==4){render();return}
  apInfoLoad();const c=WXC[i];if(c&&!c.busy&&!c.err&&Date.now()-c.ts<WXT.m){render();return}
  if(!window.WXDEMO&&!(CL.on&&CL.sb)){WXC[i]={ts:Date.now(),err:1};render();return}
  s.busy=1;render();WXC[i]=null;wxFetch([i]);let n=0;const iv=setInterval(()=>{const w=WXC[i];if(w&&!w.busy||++n>40){clearInterval(iv);s.busy=0;render()}},300)}
Object.assign(A,{
 sqnew:()=>{const s=sqS();if(s.c)s.h=[s.c].concat(s.h).slice(0,4);s.c=sqGen();render()},
 sqcopy:()=>{const c=sqS().c;if(!c)return;const ok=()=>toast(t('Squawk copiado: ','Squawk copied: ')+c);try{navigator.clipboard.writeText(c).then(ok,()=>toast(c))}catch(e){toast(c)}},
 rwgo:i=>rwRun(i)
});
Object.assign(F,{rwy:d=>rwRun(d.get('i'))});   /* «rwy» y no «rw»: «rw» es el formulario de insignias y lo pisaba */
const toolsBlock=()=>sqCard()+rwCard()+(typeof cklCard==='function'?cklCard():'');
