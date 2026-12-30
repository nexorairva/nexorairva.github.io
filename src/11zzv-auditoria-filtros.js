/* ===== Staff · Auditorías · Registro del staff: resumen, filtros, paginación y CSV =====
   Sustituye la tabla larga por una vista manejable. No toca datos: solo lee S.audit (ts, who, a, tg). */
const AUP=25;
const auS=()=>(ui.au=ui.au||{p:0,who:'',q:'',from:'',to:''});
const auDay=(s,end)=>{if(!s)return null;const d=new Date(s+(end?'T23:59:59.999':'T00:00:00'));return isNaN(d)?null:d.getTime()};
function auList(){const o=auS(),f=auDay(o.from),h=auDay(o.to,1),q=(o.q||'').trim().toLowerCase();
  return (S.audit||[]).filter(a=>(!o.who||a.who===o.who)&&(f==null||a.ts>=f)&&(h==null||a.ts<=h)&&(!q||((a.a||'')+' '+(a.tg||'')+' '+(a.who||'')).toLowerCase().includes(q))).slice().sort((x,y)=>y.ts-x.ts)}
function vAudLog(){const o=auS(),all=S.audit||[],L=auList(),pages=Math.max(1,Math.ceil(L.length/AUP));if(o.p>=pages)o.p=pages-1;if(o.p<0)o.p=0;
  const now=Date.now(),d0=new Date();d0.setHours(0,0,0,0);const hoy=all.filter(a=>a.ts>=d0.getTime()).length,sem=all.filter(a=>a.ts>=now-7*864e5);
  const cnt={};sem.forEach(a=>{cnt[a.who]=(cnt[a.who]||0)+1});const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>esc(x[0])+' ('+x[1]+')').join(', ')||'—';
  const quien=[...new Set(all.map(a=>a.who))].sort((a,b)=>String(a).localeCompare(String(b)));
  const chip=(n,l)=>`<div style="flex:1 1 130px;border:1px solid var(--line,#2a3a2f);border-radius:10px;padding:10px 12px"><div style="font-size:22px;font-weight:700">${n}</div><div class="muted" style="font-size:12px">${l}</div></div>`;
  const resumen=`<div style="display:flex;gap:10px;flex-wrap:wrap;margin:0 0 12px">${chip(hoy,t('Acciones hoy','Actions today'))}${chip(sem.length,t('Últimos 7 días','Last 7 days'))}${chip(all.length,t('Total en el registro','Total in log'))}</div><p class="muted" style="margin:0 0 12px">${t('Más activos (7 días)','Most active (7 days)')}: ${top}</p>`;
  const form=`<form data-f="audf" class="form" style="margin:0 0 12px"><label>${t('Persona','Person')}<select name="who"><option value="">${t('Todas','All')}</option>${quien.map(w=>`<option value="${esc(w)}"${o.who===w?' selected':''}>${esc(w)}</option>`).join('')}</select></label>
  <label>${t('Buscar en acción u objetivo','Search action or target')}<input name="q" value="${esc(o.q)}" maxlength="60"></label>
  <label>${t('Desde','From')}<input type="date" name="from" value="${esc(o.from)}"></label><label>${t('Hasta (inclusive)','Until (inclusive)')}<input type="date" name="to" value="${esc(o.to)}"></label>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Filtrar','Filter')}</button>${btn(t('Limpiar','Clear'),'audclr','','sm')}${btn(t('Descargar CSV','Download CSV'),'audcsv','','sm')}</div></form>`;
  const pg=L.slice(o.p*AUP,o.p*AUP+AUP),ini=L.length?o.p*AUP+1:0,fin=o.p*AUP+pg.length;
  const nav=`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0 0">${o.p>0?btn('← '+t('Más recientes','Newer'),'audpg',String(o.p-1),'sm'):`<button class="btn sm" disabled>← ${t('Más recientes','Newer')}</button>`}<span class="muted">${ini}–${fin} ${t('de','of')} ${L.length} · ${t('página','page')} ${o.p+1}/${pages}</span>${o.p<pages-1?btn(t('Más antiguos','Older')+' →','audpg',String(o.p+1),'sm'):`<button class="btn sm" disabled>${t('Más antiguos','Older')} →</button>`}</div>`;
  const filt=(o.who||o.q||o.from||o.to)?' · '+t('filtrado','filtered'):'';
  return head(t('Registro del staff','Staff log'),t('Retención de 1 año.','1-year retention.'))+card(t('Acciones','Actions')+' · '+L.length+filt,'<div style="padding:14px 16px 0">'+resumen+form+'</div>'+tbl([t('Fecha','Date'),t('Quién','Who'),t('Acción','Action'),t('Objetivo','Target')],pg.map(a=>[fdt(a.ts),esc(a.who),esc(a.a),esc(a.tg)]),t('Sin resultados con estos filtros.','No results for these filters.'))+'<div style="padding:0 16px 14px">'+nav+'</div>')}
F.audf=d=>{const o=auS();['who','q','from','to'].forEach(k=>o[k]=String(d.get(k)||''));o.p=0;render()};
Object.assign(A,{
  audpg:v=>{auS().p=+v||0;render()},
  audclr:()=>{ui.au={p:0,who:'',q:'',from:'',to:''};render()},
  audcsv:()=>{if(!isAdmin(me()))return;const L=auList();csvDownload('auditoria-staff',['Fecha','Quién','Acción','Objetivo'],L.map(a=>[fdt(a.ts),a.who,a.a,a.tg]))}});
{const b=STF['s-auditorias'];STF['s-auditoria']=()=>stSub('s-auditoria',[['staff',['Registro del staff','Staff log'],vAudLog],['redes',['Redes (VATSIM / IVAO)','Networks (VATSIM / IVAO)'],b]])}
