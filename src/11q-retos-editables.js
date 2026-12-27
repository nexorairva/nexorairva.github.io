/* Retos editables desde el staff (también los retos base). Todo se guarda en S.chall, que ya se sincroniza con la nube: no hace falta tocar Supabase. */
A.chedit=id=>{const c=ALLCH().find(x=>x.id===id);if(!c)return;const P=PERN_(),M=METN_();
  modal(t('Editar reto','Edit challenge')+' · '+esc(c.n),`<form data-f="ech" data-id="${esc(id)}" class="form pad">
  <p class="full muted">${c.base?t('Reto base: lo tienen todos los pilotos. ','Base challenge: every pilot has it. '):''}${t('Si cambias el objetivo, el periodo o lo que se mide, los puntos de los pilotos se recalculan: quien ya no cumpla lo nuevo los pierde y quien lo cumpla los recibe.','If you change the goal, period or what is measured, pilots’ points are recalculated: anyone who no longer meets it loses them and anyone who does receives them.')}</p>
  ${fld('ech','n',t('Nombre (español)','Name (Spanish)'),'text','required maxlength="60"',c.n)}${fld('ech','ne',t('Nombre (inglés)','Name (English)'),'text','maxlength="60"',c.ne||'')}
  ${fld('ech','d',t('Descripción (español)','Description (Spanish)'),'text','maxlength="160"',c.d||'')}${fld('ech','de',t('Descripción (inglés)','Description (English)'),'text','maxlength="160"',c.de||'')}
  ${sel('ech','m',t('Qué se mide','What is measured'),Object.keys(M).map(k=>[k,M[k]]),c.m)}${fld('ech','g',t('Objetivo (cantidad)','Goal (amount)'),'number','required min="1" max="1000000" step="any"',c.g)}
  ${sel('ech','per',t('Periodo','Period'),Object.keys(P).map(k=>[k,P[k]]),c.per)}${acReqSel('ech',c.ac||'')}${redSel('ech',c.red||'')}
  ${sel('ech','rw',t('Insignia','Badge'),rwOpts(),c.rw||'','data-rwsel="pts" data-rwxp="xp"')}${fld('ech','pts',t('Puntos de recompensa','Reward points'),'number','required min="0" max="10000"',c.pts)}${fld('ech','xp','XP','number','required min="0" max="10000"',c.xp)}
  <label class="full chk-l"><input type="checkbox" name="hid" ${c.hid?'checked':''}> ${t('Reto oculto (sorpresa): el piloto lo ve como «???» hasta que lo consigue','Hidden (surprise) challenge: pilots see it as “???” until they earn it')}</label>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Guardar','Save')}</button>${btn(t('Cancelar','Cancel'),'xm','','')}</div></form>`)};
F.ech=(d,f)=>{const id=f.dataset.id,c=ALLCH().find(x=>x.id===id);if(!c)return;
  const n=(d.get('n')||'').trim(),g=+d.get('g'),pts=+d.get('pts'),xp=+d.get('xp'),m=d.get('m'),per=d.get('per');
  if(!n||!(g>0)||!Object.keys(METN_()).includes(m)||!Object.keys(PERN_()).includes(per)||!(pts>=0)||!(xp>=0))return;
  const tx=k=>(d.get(k)||'').trim(),up={n,ne:tx('ne'),d:tx('d'),de:tx('de'),m,g,per,pts,xp,ac:d.get('ac')||undefined,red:['IVAO','VATSIM'].includes(d.get('red'))?d.get('red'):undefined,rw:d.get('rw')||undefined,hid:d.has('hid')?1:0};
  if(c.base){const nw=Object.assign({},c,up,{base:1}),i=S.chall.findIndex(x=>x.id===id);if(i>=0)S.chall[i]=nw;else S.chall.push(nw)}
  else Object.assign(S.chall.find(x=>x.id===id),up);
  syncCh();settle(true);aud('Editó reto',n);done(t('Reto actualizado','Challenge updated'))};
