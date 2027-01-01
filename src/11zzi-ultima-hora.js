/* Noticias «Última hora»: la noticia se resalta entre dos fechas (inclusive) elegidas por el staff.
   Campos dentro de la propia noticia (S.news): urg:1, uf:'AAAA-MM-DD' (desde), ut:'AAAA-MM-DD' (hasta). Sin cambios de esquema. */
const nwDay=(off=0)=>{const d=new Date();d.setDate(d.getDate()+off);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const nwUrg=n=>{if(!n||!n.urg||!n.ut)return false;const h=nwDay();return (n.uf||h)<=h&&h<=n.ut};
const nwImp=n=>{if(!n||!n.imp)return false;if(!n.impt)return true;const h=nwDay();return (n.impf||h)<=h&&h<=n.impt};
const nwImpStaff=n=>{if(nwImp(n))return nwImpTag()+(n.impt?` <span class="muted">(${t('hasta el ','until ')}${nwDmy(n.impt)})</span>`:'');const h=nwDay();return `<span class="muted">(${(n.impf||'')>h?t('Importante programada','Important scheduled'):t('Importante terminada','Important ended')})</span>`};
const nwRank=n=>nwUrg(n)?2:nwImp(n)?1:0;
const nwSort=l=>l.map((n,i)=>[n,i]).sort((a,b)=>nwRank(b[0])-nwRank(a[0])||a[1]-b[1]).map(x=>x[0]);
const nwCls=n=>nwUrg(n)?'urg':nwImp(n)?'imp':'';
const nwDmy=s=>String(s||'').split('-').reverse().join('/');
const nwImpTag=()=>`<span class="imptag">★ ${t('Importante','Important')}</span>`;
const nwTag=n=>(nwUrg(n)||nwImp(n))?`<span class="nwtags">${nwUrg(n)?`<span class="urgtag"><i></i>${t('Última hora','Breaking news')}</span>`:''}${nwImp(n)?nwImpTag():''}</span>`:'';
const nwStaffMark=n=>{const h=nwDay(),tip=t('Resaltada del ','Highlighted ')+nwDmy(n.uf||h)+t(' al ',' to ')+nwDmy(n.ut);return nwUrg(n)?`<span class="urgtag st" title="${esc(tip)}"><i></i>${t('Última hora','Breaking news')}</span>`:`<span class="muted" title="${esc(tip)}">(${(n.uf||'')>h?t('Última hora programada','Breaking scheduled'):t('Última hora terminada','Breaking ended')})</span>`};
const nwFormFields=e=>`<label class="full" style="flex-direction:row;align-items:center;gap:8px"><input id="nnw-imp" type="checkbox" name="imp" ${e&&e.imp?'checked':''}> ${t('Importante: marcar esta noticia como importante (siempre, hasta que desmarques la casilla)','Important: mark this item as important (always, until you untick the box)')}</label><label class="full" style="flex-direction:row;align-items:center;gap:8px"><input id="nnw-impd" type="checkbox" name="impd" ${e&&e.impt?'checked':''}> ${t('Importante solo entre fechas (marca esta casilla y elige las fechas; no hace falta marcar la de arriba)','Important only between dates (tick this and choose the dates; no need to tick the one above)')}</label><label>${t('Importante desde','Important from')}<input id="nnw-impf" type="date" name="impf" value="${esc((e&&e.impf)||nwDay())}"></label><label>${t('Importante hasta (inclusive)','Important until (inclusive)')}<input id="nnw-impt" type="date" name="impt" value="${esc((e&&e.impt)||nwDay(7))}"></label><label class="full" style="flex-direction:row;align-items:center;gap:8px"><input id="nnw-urg" type="checkbox" name="urg" ${e&&e.urg?'checked':''}> ${t('Última hora: resaltar esta noticia en Noticias entre las fechas que elijas','Breaking news: highlight this item in News between the dates you choose')}</label><label>${t('Resaltar desde','Highlight from')}<input id="nnw-uf" type="date" name="uf" value="${esc((e&&e.uf)||nwDay())}"></label><label>${t('Hasta (inclusive)','Until (inclusive)')}<input id="nnw-ut" type="date" name="ut" value="${esc((e&&e.ut)||nwDay(7))}"></label>`;
function nwRead(d){
  const imp=(d.get('imp')||d.get('impd'))?1:0;let impf,impt;
  if(imp&&d.get('impd')){impf=d.get('impf')||nwDay();impt=d.get('impt');if(!impt||impt<impf){toast(t('Elige un rango de fechas válido para «Importante» (la fecha final no puede ser anterior a la inicial).','Choose a valid date range for «Important» (end date cannot be before the start date).'));return false}}
  if(!d.get('urg'))return{imp,impf,impt,urg:0,uf:undefined,ut:undefined};
  const uf=d.get('uf')||nwDay(),ut=d.get('ut');
  if(!ut||ut<uf){toast(t('Elige un rango de fechas válido para la última hora (la fecha final no puede ser anterior a la inicial).','Choose a valid date range (end date cannot be before the start date).'));return false}
  return{imp,impf,impt,urg:1,uf,ut};
}
