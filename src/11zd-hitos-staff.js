/* ----- Staff → Noticias → Hitos: la aerolínea añade sus propios «tal día como hoy» y puede ocultar los de serie -----
   Colección «hitos» (nx_docs): {id,m,d,y,es,en,ts} = hito propio; {id,off:1,k:'m-d-y'} = hito de serie oculto. */
const htD=()=>(ui.htE=ui.htE||null);
function htOne(m,d,y,es,en,extra){const mes=new Date(2024,m-1,1).toLocaleDateString(S.lang==='en'?'en-GB':'es-ES',{month:'short'});return `${d} ${mes}${y?' '+y:''}`}
function vSHitos(){const e=ui.htE||null,own=(S.hitos||[]).filter(o=>!o.off).sort((a,b)=>a.m-b.m||a.d-b.d),off=new Set((S.hitos||[]).filter(o=>o.off).map(o=>o.k)),
  bi=HITOS.map((x,i)=>[i,x]).sort((a,b)=>a[1][0]-b[1][0]||a[1][1]-b[1][1]),h=hitoHoy();
  const val=e&&e.m?`${e.y||2000}-${String(e.m).padStart(2,'0')}-${String(e.d).padStart(2,'0')}`:'';
  return head(t('Hitos «Tal día como hoy»','«On this day» milestones'),t('Aparecen en la portada pública y en el panel del piloto el día que corresponda. Añade los de la aerolínea (aniversario, vuelo número mil…) y oculta los de serie que no encajen.','They show on the public home and the pilot dashboard on the matching day. Add the airline\'s own (anniversary, 1,000th flight…) and hide built-in ones that don\'t fit.'))+
  card(own.length+' '+t('hitos propios','own milestones'),tbl([t('Fecha','Date'),t('Texto','Text'),''],own.map(o=>[`<span class="nw">${htOne(o.m,o.d,o.y)}</span>`,esc(o.es),`<span class="nw">${ico2('htedit',o.id,t('Editar','Edit'),'✎')} ${ico2('htdel',o.id,t('Eliminar','Delete'),'🗑','bad')}</span>`]),t('Aún no hay hitos propios.','No own milestones yet.')))+
  `<form data-f="ht" class="card form pad"><h2 class="full">${e?t('Editar hito','Edit milestone'):t('Nuevo hito','New milestone')}</h2>${e?`<input type="hidden" name="id" value="${esc(e.id)}">`:''}
  ${fld('ht','f',t('Fecha (el año es el del suceso; se repite cada año)','Date (the year is the event\'s; repeats every year)'),'date','required',val)}
  ${fld('ht','es',t('Texto en español','Text in Spanish'),'text','required maxlength="220"',e?e.es:'')}
  ${fld('ht','en',t('Texto en inglés (opcional)','Text in English (optional)'),'text','maxlength="220"',e?e.en||'':'')}
  <div class="full err" id="ht-err" hidden></div><div class="full" style="display:flex;gap:8px"><button class="btn pri" type="submit">${e?t('Guardar cambios','Save changes'):t('Añadir','Add')}</button>${e?btn(t('Cancelar','Cancel'),'htcancel','','sm'):''}</div></form>`+
  card(t('Hitos de serie','Built-in milestones')+' · '+(HITOS.length-off.size)+'/'+HITOS.length+' '+t('visibles','visible'),tbl([t('Fecha','Date'),t('Texto','Text'),''],bi.map(([i,x])=>{const k=hitoKey(x),o=off.has(k);return [`<span class="nw">${htOne(x[0],x[1],x[2])}</span>`,`<span style="${o?'opacity:.45;text-decoration:line-through':''}">${esc(S.lang==='en'?x[4]:x[3])}</span>`,btn(o?t('Mostrar','Show'):t('Ocultar','Hide'),'htoff',k,'sm')]}),''))}
Object.assign(A,{
 htedit:id=>{const x=(S.hitos||[]).find(y=>y.id===id);if(!x)return;ui.htE=Object.assign({},x);render();scrollEnd()},htcancel:()=>{ui.htE=null;render()},
 htdel:id=>{const x=(S.hitos||[]).find(y=>y.id===id);if(x)confirmModal(t('Eliminar hito','Delete milestone'),t('Se eliminará «','«')+esc(x.es.slice(0,80))+t('».','».'),'htdel',id)},
 htoff:k=>{if(!S.hitos)S.hitos=[];const o=S.hitos.find(y=>y.off&&y.k===k);if(o)delFrom('hitos',o.id);else S.hitos.push({id:uid('HO'),off:1,k,ts:Date.now()});aud('Cambió la visibilidad de un hito','');done('',1)}
});
Object.assign(F,{
 ht:d=>{const id=d.get('id'),f=(d.get('f')||'').trim(),es=(d.get('es')||'').trim(),en=(d.get('en')||'').trim(),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(f);
   if(!m||!es)return err('ht-err',t('Indica la fecha y el texto.','Enter the date and the text.'));
   const y=+m[1],mo=+m[2],da=+m[3],c=new Date(y,mo-1,da);if(c.getMonth()!==mo-1||c.getDate()!==da)return err('ht-err',t('La fecha no es válida.','The date is not valid.'));
   if(!S.hitos)S.hitos=[];const old=S.hitos.find(x=>x.id===id);
   if(old)Object.assign(old,{m:mo,d:da,y,es,en});else S.hitos.push({id:uid('HT'),m:mo,d:da,y,es,en,ts:Date.now()});
   ui.htE=null;aud('Guardó un hito',es.slice(0,60));done(t('Hito guardado','Milestone saved'),1)},
 htdel:d=>{delFrom('hitos',d.get('id'));aud('Eliminó un hito','');done(t('Hito eliminado','Milestone deleted'))}
});
STF['s-hitos']=vSHitos;SPERM['s-hitos']='noticias';TABL['s-hitos']=['Hitos','Milestones'];sgAdd('s-noticias','s-hitos');
