/* ===== Organigrama de la compañía =====
   Se guarda en S.brand.org (colección «brand»: lectura pública y escritura solo Admin), así no hace falta cambiar la base de datos.
   Cada persona: {id, area, n (nombre o ID NXR), r (cargo), ts}. Áreas fijas: Dirección, Operaciones, Recursos humanos, Comunicación y Técnico. */
const ORG_AREAS=[['dir','Dirección','Management'],['ops','Operaciones','Operations'],['rrhh','Recursos humanos','Human resources'],['com','Comunicación','Communication'],['tec','Técnico','Technical']];
const orgList=()=>Array.isArray(S.brand&&S.brand.org)?S.brand.org:[];
const orgBy=a=>orgList().filter(x=>x&&x.area===a).sort((x,y)=>(x.ts||0)-(y.ts||0));
const orgBox=(a,edit)=>{const m=orgBy(a[0]);
  return `<div class="org-box"><h3>${t(a[1],a[2])}</h3>${m.length?m.map(x=>`<div class="org-p"><div><b>${esc(x.n)}</b><span>${esc(x.r)}</span></div>${edit?`<span class="nw">${ico2('orgedit',x.id,t('Editar','Edit'),'✎')} ${ico2('orgdel',x.id,t('Eliminar','Delete'),'🗑','bad')}</span>`:''}</div>`).join(''):`<p class="muted org-v">${t('Puesto por cubrir','Open position')}</p>`}</div>`};
const orgChart=edit=>`<div class="org"><div class="org-top">${orgBox(ORG_AREAS[0],edit)}</div><div class="org-line" aria-hidden="true"></div><div class="org-row">${ORG_AREAS.slice(1).map(a=>orgBox(a,edit)).join('')}</div></div>`;
/* web pública: solo se muestra si ya hay personas */
const orgPublic=()=>orgList().length?`<div class="card pad stack"><h2>${t('Organigrama','Organization chart')}</h2><p class="muted">${t('El equipo que hace posible NEXORA AIR.','The team behind NEXORA AIR.')}</p>${orgChart(false)}</div>`:'';
function vSOrg(){const e=ui.org||null;
  return head(t('Organigrama','Organization chart'),t('Define quién ocupa cada puesto. Se muestra en la web pública, en «La compañía».','Define who holds each position. It is shown on the public site, in “The company”.'))+
  card(t('Vista previa','Preview'),`<div class="pad">${orgChart(true)}</div>`)+
  `<form data-f="org" class="card form pad"><h2 class="full">${e?t('Editar puesto','Edit position'):t('Añadir persona','Add person')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}${sel('org','area',t('Área','Area'),ORG_AREAS.map(a=>[a[0],t(a[1],a[2])]),e?e.area:'dir')}${fld('org','r',t('Cargo (p. ej. CEO, Chief Pilot)','Position (e.g. CEO, Chief Pilot)'),'text','required maxlength="50"',e?e.r:'')}${fld('org','n',t('Nombre o ID de piloto','Name or pilot ID'),'text','required maxlength="50"',e?e.n:'')}<div class="full err" id="org-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'orgcancel','','sm'):''}</div></form>`}
Object.assign(A,{
 orgedit:id=>{const x=orgList().find(y=>y.id===id);if(!x)return;ui.org=Object.assign({},x);render();scrollEnd()},orgcancel:()=>{ui.org=null;render()},
 orgdel:id=>{const x=orgList().find(y=>y.id===id);if(x)confirmModal(t('Quitar del organigrama','Remove from the chart'),t('Se quitará a «','«')+esc(x.n)+t('» del organigrama.','» from the chart.'),'orgdel',id)}
});
Object.assign(F,{
 org:d=>{if(!isAdmin(me()))return err('org-err',t('Solo el Admin puede editar el organigrama.','Only the Admin can edit the chart.'));
   const id=d.get('id'),area=d.get('area'),r=(d.get('r')||'').trim(),n=(d.get('n')||'').trim();
   if(!ORG_AREAS.some(a=>a[0]===area))return err('org-err',t('Elige un área.','Pick an area.'));
   if(!r||!n)return err('org-err',t('Indica el cargo y el nombre.','Enter the position and the name.'));
   if(!Array.isArray(S.brand.org))S.brand.org=[];const old=S.brand.org.find(x=>x.id===id);
   if(old)Object.assign(old,{area,r,n});else S.brand.org.push({id:uid('OG'),area,r,n,ts:Date.now()});
   ui.org=null;aud('Guardó un puesto del organigrama',r+' · '+n);done(t('Organigrama guardado','Chart saved'),1)},
 orgdel:d=>{S.brand.org=orgList().filter(x=>x.id!==d.get('id'));aud('Quitó a una persona del organigrama','');done(t('Quitado del organigrama','Removed from the chart'),1)}
});
STF['s-organigrama']=vSOrg;SPERM['s-organigrama']='admin';TABL['s-organigrama']=['Organigrama','Organization chart'];sgAdd('s-marca','s-organigrama');
