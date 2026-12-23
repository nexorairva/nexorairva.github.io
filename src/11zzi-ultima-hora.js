/* Noticias «Última hora»: la noticia se resalta entre dos fechas (inclusive) elegidas por el staff.
   Campos dentro de la propia noticia (S.news): urg:1, uf:'AAAA-MM-DD' (desde), ut:'AAAA-MM-DD' (hasta). Sin cambios de esquema. */
const nwDay=(off=0)=>{const d=new Date();d.setDate(d.getDate()+off);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const nwUrg=n=>{if(!n||!n.urg||!n.ut)return false;const h=nwDay();return (n.uf||h)<=h&&h<=n.ut};
const nwSort=l=>l.map((n,i)=>[n,i]).sort((a,b)=>(nwUrg(b[0])?1:0)-(nwUrg(a[0])?1:0)||a[1]-b[1]).map(x=>x[0]);
const nwDmy=s=>String(s||'').split('-').reverse().join('/');
const nwTag=n=>nwUrg(n)?`<span class="urgtag"><i></i>${t('Última hora','Breaking news')}</span>`:'';
const nwStaffMark=n=>{const h=nwDay(),tip=t('Resaltada del ','Highlighted ')+nwDmy(n.uf||h)+t(' al ',' to ')+nwDmy(n.ut);return nwUrg(n)?`<span class="urgtag st" title="${esc(tip)}"><i></i>${t('Última hora','Breaking news')}</span>`:`<span class="muted" title="${esc(tip)}">(${(n.uf||'')>h?t('Última hora programada','Breaking scheduled'):t('Última hora terminada','Breaking ended')})</span>`};
const nwFormFields=e=>`<label class="full" style="flex-direction:row;align-items:center;gap:8px"><input id="nnw-urg" type="checkbox" name="urg" ${e&&e.urg?'checked':''}> ${t('Última hora: resaltar esta noticia en Noticias entre las fechas que elijas','Breaking news: highlight this item in News between the dates you choose')}</label><label>${t('Resaltar desde','Highlight from')}<input id="nnw-uf" type="date" name="uf" value="${esc((e&&e.uf)||nwDay())}"></label><label>${t('Hasta (inclusive)','Until (inclusive)')}<input id="nnw-ut" type="date" name="ut" value="${esc((e&&e.ut)||nwDay(7))}"></label>`;
function nwRead(d){
  if(!d.get('urg'))return{urg:0,uf:undefined,ut:undefined};
  const uf=d.get('uf')||nwDay(),ut=d.get('ut');
  if(!ut||ut<uf){toast(t('Elige un rango de fechas válido para la última hora (la fecha final no puede ser anterior a la inicial).','Choose a valid date range (end date cannot be before the start date).'));return false}
  return{urg:1,uf,ut};
}
