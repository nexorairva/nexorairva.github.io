/* ===== Reportes de vuelos: editar y borrar (solo Admin) =====
   Editar: ruta, fecha/hora de salida (UTC), duración (min), distancia (NM) y remark del plan de vuelo (para ayudar a un piloto que olvidó ponerlo; si pertenece a un tour, sugiere el remark con su LEG). Se recalcula el apunte de puntos/XP del vuelo (ref «fl:<id>»), se avisa al piloto y queda en la auditoría con el motivo.
   Borrar: quita el vuelo y sus puntos (horas, millas y rango se recalculan solos), avisa al piloto y deja constancia en la auditoría con el motivo. */
const vAdm=()=>can('reportes',me());   /* admin siempre; otro nivel solo con el permiso «Reportes» */
const vIso=ts=>new Date(ts).toISOString();
const vTourSug=e=>{try{const tr=(typeof TOURS!=='undefined'?TOURS:[]).find(x=>(S.enroll[e.pilot]||{})[x.id]&&x.stages.some(s=>s.some(r=>sameRt(r,e.from,e.to))));if(!tr||typeof tourKey!=='function')return null;
  const g=tourProg(tr,e.pilot),i=tourLegOf(tr,e.from,e.to,g.done?0:g.st.filter(x=>x.id!==e.id).length);if(i<0)return null;
  const base=String(e.rmk||'').replace(/\s*\bLEG\s*\d+\b/gi,'').trim(),key=tourKey(tr),has=rmNorm(base).indexOf(key)>=0;
  const pre=[];if(!/IVAOVA\/NXR/.test(base))pre.push('IVAOVA/NXR');if(!/RADIO\/NEXO/.test(base))pre.push('RADIO/NEXO');
  return {n:tr.n,leg:i+1,txt:has?base+' LEG '+(i+1):[base].concat(pre,['RMK/'+key+' LEG '+(i+1)]).filter(Boolean).join(' ')}}catch(_){return null}};
Object.assign(A,{
 vsug:id=>{const e=S.log.find(x=>x.id===id),u=e&&vTourSug(e),i=document.getElementById('vedt-rmk');if(u&&i)i.value=u.txt},
 vedt:id=>{if(!vAdm())return;const e=S.log.find(x=>x.id===id);if(!e)return;const p=pilot(e.pilot)||{},iso=vIso(e.depTs||0);
  modal(t('Editar reporte ','Edit report ')+esc(e.cs||e.no),`<form data-f="vedt" class="form pad"><input type="hidden" name="id" value="${esc(e.id)}">
   <div class="full muted">${esc(p.name||e.pilot)} · <span class="mono">${esc(e.pilot)}</span>. ${t('Al guardar se recalculan sus horas, millas y puntos.','Saving recalculates their hours, miles and points.')}</div>
   ${fld('vedt','from',t('Origen (ICAO)','From (ICAO)'),'text','required maxlength="4" autocapitalize="characters"',icaoOf(e.from))}${fld('vedt','to',t('Destino (ICAO)','To (ICAO)'),'text','required maxlength="4" autocapitalize="characters"',icaoOf(e.to))}
   ${fld('vedt','d',t('Fecha de salida (UTC)','Departure date (UTC)'),'date','required',iso.slice(0,10))}${fld('vedt','h',t('Hora de salida (UTC)','Departure time (UTC)'),'time','required',iso.slice(11,16))}
   ${fld('vedt','mins',t('Duración (minutos)','Duration (minutes)'),'number','required min="1" max="2400" step="1"',String(Math.round(e.mins)))}${fld('vedt','nm',t('Distancia (NM)','Distance (NM)'),'number','required min="1" max="20000" step="1"',String(Math.round(e.nm||0)))}
   ${fld('vedt','rmk',t('Remark del plan de vuelo (campo 18)','Flight-plan remark (field 18)'),'text','maxlength="200" autocapitalize="characters" placeholder="IVAOVA/NXR RADIO/NEXO RMK/TOUR … LEG 1"',e.rmk||'')}
   ${(()=>{const u=vTourSug(e);return u?`<div class="full muted">${t('Está inscrito en el tour','Enrolled in the tour')} <b>${esc(u.n)}</b>: ${t('esta ruta es la etapa','this route is leg')} <b>LEG ${u.leg}</b>. ${btn(t('Rellenar con el remark del tour','Fill in the tour remark'),'vsug',e.id,'sm')}</div>`:''})()}
   ${fld('vedt','why',t('Motivo (queda en la auditoría)','Reason (kept in the audit log)'),'text','required maxlength="140"')}
   <label class="full" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="nt" value="1" checked> ${t('Avisar al piloto','Notify the pilot')}</label>
   <div class="full err" id="vedt-err" hidden></div><div class="full"><button class="btn pri" type="submit">${t('Guardar cambios','Save changes')}</button></div></form>`)},
 vdel:id=>{if(!vAdm())return;const e=S.log.find(x=>x.id===id);if(!e)return;const p=pilot(e.pilot)||{};
  modal(t('Borrar reporte ','Delete report ')+esc(e.cs||e.no),`<form data-f="vdel" class="form pad"><input type="hidden" name="id" value="${esc(e.id)}">
   <p class="full">${t('Se borrará el vuelo ','The flight will be deleted: ')}<b>${esc(e.cs||e.no)}</b> ${esc(icaoOf(e.from))} → ${esc(icaoOf(e.to))} (${fd(e.depTs||0)}, ${fh(e.mins)}, ${nf(e.nm||0)} NM) ${t('de ','of ')}<b>${esc(p.name||e.pilot)}</b>. ${t('Se le quitan las horas, millas y puntos de este vuelo. No se puede deshacer.','Its hours, miles and points are removed. This cannot be undone.')}</p>
   ${fld('vdel','why',t('Motivo (queda en la auditoría; se le indica al piloto si lo avisas)','Reason (kept in the audit log; shown to the pilot if notified)'),'text','required maxlength="140"')}
   <label class="full" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="nt" value="1" checked> ${t('Avisar al piloto','Notify the pilot')}</label>
   <div class="full err" id="vdel-err" hidden></div><div class="full"><button class="btn bad" type="submit">${t('Borrar definitivamente','Delete permanently')}</button> ${btn(t('Cancelar','Cancel'),'xm','','')}</div></form>`)}});
Object.assign(F,{
 vedt:d=>{if(!vAdm())return;const e=S.log.find(x=>x.id===d.get('id'));if(!e)return;
  const fr=norm(d.get('from')),to=norm(d.get('to')),mins=Math.round(+d.get('mins')),nm=Math.round(+d.get('nm')),why=(d.get('why')||'').trim(),ts=Date.parse(d.get('d')+'T'+d.get('h')+':00Z');
  if(!geo(fr))return err('vedt-err',t('El origen no es un aeropuerto conocido.','The origin is not a known airport.'));if(!geo(to))return err('vedt-err',t('El destino no es un aeropuerto conocido.','The destination is not a known airport.'));
  if(!isFinite(ts))return err('vedt-err',t('Fecha u hora no válidas.','Invalid date or time.'));if(!(mins>=1&&mins<=2400)||!(nm>=1&&nm<=20000))return err('vedt-err',t('Duración o distancia fuera de rango.','Duration or distance out of range.'));if(!why)return err('vedt-err',t('Indica el motivo.','Enter a reason.'));
  const rmk=(d.get('rmk')||'').trim().replace(/\s+/g,' ').toUpperCase(),oldRmk=String(e.rmk||'').trim(),old=icaoOf(e.from)+'→'+icaoOf(e.to)+' '+fd(e.depTs||0)+' '+fh(e.mins)+' '+nf(e.nm||0)+'nm'+(rmk!==oldRmk?' · remark: «'+oldRmk+'»':'');
  e.from=fr;e.to=to;if(rmk!==oldRmk)e.rmk=rmk;e.depTs=ts;e.mins=mins;e.arrTs=ts+mins*MIN;e.nm=nm;e.ed={by:me().id,ts:Date.now(),why};
  S.tx=S.tx.filter(x=>x.ref!=='fl:'+e.id);if(e.status==='Completado')flightTx(e);settle();
  aud('Editó reporte de vuelo',(e.cs||e.no)+' '+e.pilot+' · antes: '+old+' · '+why+(d.get('nt')?'':' · sin aviso al piloto'));
  if(d.get('nt'))notify(e.pilot,t('Tu vuelo ','Your flight ')+(e.cs||e.no)+t(' ha sido corregido por el staff ('+icaoOf(e.from)+' → '+icaoOf(e.to)+', '+fh(e.mins)+', '+nf(e.nm)+' NM). Motivo: '+why+(rmk!==oldRmk?' Remark: '+(rmk||'—'):''),' was corrected by staff ('+icaoOf(e.from)+' → '+icaoOf(e.to)+', '+fh(e.mins)+', '+nf(e.nm)+' NM). Reason: '+why+(rmk!==oldRmk?' Remark: '+(rmk||'—'):'')));
  done(t('Reporte actualizado y puntos recalculados','Report updated and points recalculated'))},
 vdel:d=>{if(!vAdm())return;const e=S.log.find(x=>x.id===d.get('id'));if(!e)return;const why=(d.get('why')||'').trim();if(!why)return err('vdel-err',t('Indica el motivo.','Enter a reason.'));
  S.log=S.log.filter(x=>x.id!==e.id);S.tx=S.tx.filter(x=>x.ref!=='fl:'+e.id);const r=(S.res||[]).find(x=>x.entryId===e.id);if(r){r.status='rejected';r.hidden=1}settle();
  aud('Borró reporte de vuelo',(e.cs||e.no)+' '+e.pilot+' · '+icaoOf(e.from)+'→'+icaoOf(e.to)+' '+fd(e.depTs||0)+' · '+why+(d.get('nt')?'':' · sin aviso al piloto'));
  if(d.get('nt'))notify(e.pilot,t('Tu vuelo ','Your flight ')+(e.cs||e.no)+t(' ha sido eliminado por el staff. Se han revertido sus horas, millas y puntos. Motivo: ',' was deleted by staff. Its hours, miles and points were reverted. Reason: ')+why);
  done(t('Reporte borrado y efectos revertidos','Report deleted and effects reverted'))}});
