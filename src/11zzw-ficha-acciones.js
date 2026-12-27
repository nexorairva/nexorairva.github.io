/* ===== Ficha del piloto (staff): poner en ausente / volver a activo y eliminar cuenta =====
   Antes la ausencia solo la marcaba el propio piloto y «Eliminar cuenta» solo salía en la lista si había pedido la baja.
   Ahora la ficha lleva una sección «Ausencia y baja». La ausencia usa el mismo dato (p.away) que la del piloto, así que
   no hace falta migración. Eliminar sigue pidiendo confirmación (cfmAsk) y, en la nube, borra con remove_pilot. */
{const base=pilotFile;
pilotFile=function(id){const f=base(id);if(!f)return f;const p=P_(id);if(!p)return f;
  const adm=isAdmin(me()),mine=!!me()&&me().id===p.id,st=['Active','Inactive'].includes(p.status),B=[];
  if(can('pilotos')&&st&&!mine)B.push(p.away?btn(t('Volver a activo','Back to active'),'psawayoff',p.id,'sm'):btn(t('Poner en ausente','Set as away'),'psaway',p.id,'sm'));
  if(adm&&!mine)B.push(btn(t('Eliminar cuenta','Delete account'),'deluser',p.id,'bad sm'));
  const txt=[];
  if(can('pilotos')&&st&&!mine)txt.push(p.away?t('Está ausente: no reserva ni pasa a inactivo. «Volver a activo» lo reactiva.','Away: cannot book and is not marked inactive. “Back to active” reactivates the pilot.'):t('«Poner en ausente» pide un motivo y avisa al piloto. No pasa a inactivo mientras esté ausente.','“Set as away” asks for a reason and notifies the pilot. They are not marked inactive while away.'));
  if(adm&&!mine)txt.push(t('«Eliminar cuenta» borra el perfil, los datos y el acceso. Pide confirmación y no se puede deshacer.','“Delete account” removes the profile, data and login. It asks for confirmation and cannot be undone.'));
  else if(!adm)txt.push(t('Solo un administrador puede eliminar cuentas.','Only an administrator can delete accounts.'));
  /* Alta pendiente: los mismos botones Aprobar / Rechazar que la lista (A.ap / A.rj), al principio de la ficha */
  const pend=can('pilotos')&&!mine&&(p.status==='Pending'||(p.platform&&!p.netOk)||p.idPend);
  const alta=pend?`<div class="psec"><h3>${t('Alta pendiente','Pending sign-up')}</h3><p class="muted" style="margin:0 0 10px">${t('«Aprobar» activa la cuenta, valida la red y avisa al piloto. Cambiar solo el estado más abajo no hace ninguna de esas dos últimas cosas.','“Approve” activates the account, validates the network and notifies the pilot. Changing only the status below does neither of those last two.')}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${btn(t('Aprobar','Approve'),'ap',p.id,'good sm')}${p.status==='Pending'?' '+btn(t('Rechazar','Reject'),'rj',p.id,'bad sm'):''}</div></div>`:'';
  if(!B.length&&!txt.length&&!alta)return f;
  const top=x=>alta?(/^<div[^>]*>/.test(x)?x.replace(/^(<div[^>]*>)/,'$1'+alta):alta+x):x;
  const blk=`<div class="psec"><h3>${t('Ausencia y baja','Away and removal')}</h3><p class="muted" style="margin:0 0 10px">${txt.join(' ')}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${B.join(' ')}</div></div>`;
  return[f[0],top(f[1].replace(/<\/div>$/,blk+'</div>'))]};
Object.assign(A,{
  psaway:id=>{const p=P_(id);if(!p||!can('pilotos'))return;
    modal(t('Poner en ausente','Set as away')+' · '+p.id,`<form data-f="psaway" data-id="${esc(p.id)}" class="form pad"><p class="full muted">${esc(p.name)}. ${t('El piloto recibirá un aviso. Mientras esté ausente no puede reservar y no pasa a inactivo.','The pilot will be notified. While away they cannot book and are not marked inactive.')}</p>${fld('psaway','why',t('Motivo (mínimo 5 caracteres)','Reason (at least 5 characters)'),'text','required maxlength="300"')}${fld('psaway','until',t('Vuelta prevista (opcional)','Expected return (optional)'),'date','')}<div class="full err" id="psaway-err" hidden></div><div class="full" style="display:flex;gap:8px;justify-content:flex-end"><button class="btn sm" type="button" data-a="xm">${t('Cancelar','Cancel')}</button><button class="btn pri sm" type="submit">${t('Poner en ausente','Set as away')}</button></div></form>`)},
  psawayoff:id=>{const p=P_(id);if(!p||!p.away||!can('pilotos'))return;delete p.away;aud('Volvió a activo (por el staff)',p.id);notify(p.id,t('El staff te ha devuelto a activo. Ya puedes reservar.','Staff have set you back to active. You can book again.'));done(t('Vuelve a estar activo: ','Back to active: ')+p.id)}});
F.psaway=(d,f)=>{const p=P_(f.dataset.id);if(!p||!can('pilotos'))return;const w=(d.get('why')||'').trim();
  if(w.length<5)return err('psaway-err',t('Explica el motivo (mínimo 5 caracteres).','Explain the reason (at least 5 characters).'));
  if(!['Active','Inactive'].includes(p.status))return err('psaway-err',t('Esta cuenta no puede ponerse ausente ahora.','This account cannot be set as away now.'));
  p.away={why:w.slice(0,300),ts:Date.now(),until:d.get('until')||'',by:me().id};aud('Puso en ausente',p.id);
  notify(p.id,t('El staff te ha marcado como ausente: ','Staff have marked you as away: ')+w.slice(0,120)+t('. Puedes volver a estar activo desde tu perfil.','. You can go back to active from your profile.'));done(t('Ahora figura como ausente: ','Now shown as away: ')+p.id)};
}
