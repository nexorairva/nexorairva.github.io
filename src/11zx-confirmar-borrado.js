/* ===== Confirmación antes de eliminar: si alguien pulsa la ✕ sin querer, se le pregunta antes ===== */
const CFM_={tbdel:id=>(TOURS.find(x=>x.id===id)||{}).n,chdel:id=>(S.chall.find(x=>x.id===id)||{}).n,evdel:id=>(S.events.find(x=>x.id===id)||{}).n,
  fdel:id=>id,flxdel:id=>'NXR'+id,flxall:()=>S.flights.length+' '+t('vuelos del horario','scheduled flights'),pdel:id=>(S.partners.find(x=>x.id===id)||{}).n,sodel:id=>(S.social.find(x=>x.id===id)||{}).n,rldel:id=>(S.roles.find(x=>x.id===id)||{}).n,
  mddel:id=>id,deluser:id=>{const p=S.pilots.find(x=>x.id===id);return p?p.name+' · '+id:id}};
const CFM_T={tbdel:['Eliminar tour','Delete tour'],chdel:['Eliminar reto','Delete challenge'],evdel:['Eliminar evento','Delete event'],fdel:['Eliminar aeronave','Delete aircraft'],flxdel:['Eliminar vuelo del horario','Delete scheduled flight'],flxall:['Eliminar todo el horario','Delete the whole schedule'],
  pdel:['Quitar colaboración','Remove partner'],sodel:['Quitar red social','Remove social network'],rldel:['Eliminar nivel','Delete level'],mddel:['Eliminar modelo','Delete model'],deluser:['Eliminar cuenta','Delete account']};
function cfmAsk(a,el){if(!CFM_[a]||el.dataset.cfm==='1')return false;let nm='';try{nm=CFM_[a](el.dataset.id)||''}catch(x){}
  ui.cfm={a,id:el.dataset.id};const T=CFM_T[a];
  modal(t(T[0],T[1]),`<div class="pad stack"><p style="margin:0">${nm?t('Vas a eliminar «','You are about to delete «')+'<b>'+esc(nm)+'</b>'+t('».','».'):t('Vas a eliminar este elemento.','You are about to delete this item.')}</p><p class="muted" style="margin:0">${t('Esta acción no se puede deshacer.','This cannot be undone.')}</p><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">${btn(t('Cancelar','Cancel'),'xm','','')} ${btn(t('Sí, eliminar','Yes, delete'),'cfmok','','bad')}</div></div>`);return true}
A.cfmok=()=>{const c=ui.cfm;ui.cfm=null;modal();if(c&&A[c.a])A[c.a](c.id,{dataset:{id:c.id,cfm:'1'}},null)};
