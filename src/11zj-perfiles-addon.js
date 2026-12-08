/* ===== Perfiles de SimBrief de los desarrolladores de addons (PMDG, Fenix, FlyByWire, iniBuilds…) para cada aeronave =====
   SimBrief publica la lista en https://www.simbrief.com/api/inputs.airframes.json (tipo → airframes con airframe_internal_id).
   Si una aeronave tiene un perfil, a SimBrief se le manda ese ID en el parámetro «type» en lugar del código OACI. */
const SBV_URL='https://www.simbrief.com/api/inputs.airframes.json';
const sbvList=(j,k)=>{const o=[],seen=new Set();if(!j||typeof j!=='object')return o;
  Object.keys(j).forEach(ty=>{const v=j[ty],arr=Array.isArray(v&&v.airframes)?v.airframes:Object.values((v&&v.airframes)||{});arr.forEach(a=>{if(!a)return;const id=String(a.airframe_internal_id||''),lt=a.airframe_list_type||ty;if(lt!==k||!/^\d+_\d+$/.test(id)||seen.has(id))return;seen.add(id);o.push({id,n:String(a.airframe_comments||a.airframe_name||id).slice(0,80)})})});
  return o.sort((x,y)=>x.n.localeCompare(y.n))};
const sbvOpts=(k,cur)=>{const L=window.__sbAF?sbvList(window.__sbAF,k):[],map=window.__sbvN=window.__sbvN||{};L.forEach(x=>map[x.id]=x.n);
  const a=(S.fleet||[]).find(x=>x.sbv===cur);if(cur&&a&&a.sbvn)map[cur]=a.sbvn;
  const ids=L.map(x=>x.id);if(cur&&!ids.includes(cur))L.unshift({id:cur,n:map[cur]||cur});
  return`<option value="">${t('Estándar de SimBrief (tipo OACI)','SimBrief standard (ICAO type)')}</option>`+L.map(x=>`<option value="${esc(x.id)}" ${x.id===cur?'selected':''}>${esc(x.n)}</option>`).join('')};
const sbvField=d=>`<div class="full" id="sbv-box"><label>${t('Perfil de SimBrief (addon)','SimBrief profile (add-on)')}<select name="sbv" id="sbv-sel">${sbvOpts(d.type,(S.fleet.find(a=>a.reg===d.reg)||{}).sbv||'')}</select></label>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${btn(t('Cargar perfiles de SimBrief','Load SimBrief profiles'),'sbvload','','sm')}</div>
  <p class="muted" id="sbv-info" style="margin:6px 0 0">${t('Elige el perfil del desarrollador del addon (PMDG, Fenix, FlyByWire, iniBuilds…) para que SimBrief use sus pesos y rendimiento. Si no eliges ninguno, se usa el perfil estándar del tipo.','Pick the add-on developer profile (PMDG, Fenix, FlyByWire, iniBuilds…) so SimBrief uses its weights and performance. With none selected, the standard profile for the type is used.')}</p></div>`;
const sbvSave=(a,v)=>{if(v&&/^\d+_\d+$/.test(v)){a.sbv=v;a.sbvn=(window.__sbvN||{})[v]||a.sbvn||''}else{delete a.sbv;delete a.sbvn}};
function sbvApply(j){const D=ui.fd;if(!D)return;window.__sbAF=j;const sel=document.getElementById('sbv-sel'),inf=document.getElementById('sbv-info');if(!sel)return;
  const cur=sel.value,n=sbvList(j,D.type).length;sel.innerHTML=sbvOpts(D.type,cur);
  if(inf)inf.textContent=n?n+' '+(n===1?t('perfil','profile'):t('perfiles','profiles'))+' '+t('de SimBrief para','from SimBrief for')+' '+D.type+'.':t('SimBrief no tiene perfiles de addons para ','SimBrief has no add-on profiles for ')+D.type+'.'}
Object.assign(A,{sbvload:async()=>{const inf=document.getElementById('sbv-info');if(inf)inf.textContent=t('Cargando…','Loading…');
  try{const r=await fetch(SBV_URL,{cache:'no-store'});if(!r.ok)throw 0;sbvApply(await r.json())}
  catch(e){const b=document.getElementById('sbv-box');if(!b)return;const old=document.getElementById('sbv-paste');if(old)old.remove();
    const d=document.createElement('div');d.id='sbv-paste';d.innerHTML=`<p class="muted" style="margin:8px 0 4px">${t('El navegador no deja leer la lista directamente. Abre ','The browser does not let this page read the list directly. Open ')}<a href="${SBV_URL}" target="_blank" rel="noopener">${SBV_URL.replace('https://','')}</a>${t(', copia todo el texto (Ctrl+A, Ctrl+C) y pégalo aquí:',', copy all the text (Ctrl+A, Ctrl+C) and paste it here:')}</p><textarea id="sbv-ta" rows="3" style="width:100%" placeholder="{…}"></textarea><div style="margin-top:6px">${btn(t('Usar este texto','Use this text'),'sbvpaste','','sm')}</div>`;b.appendChild(d);if(inf)inf.textContent=''}},
 sbvpaste:()=>{const ta=document.getElementById('sbv-ta');try{const j=JSON.parse(ta.value);sbvApply(j);const p=document.getElementById('sbv-paste');if(p)p.remove()}catch(e){toast(t('El texto no es una lista válida de SimBrief.','That text is not a valid SimBrief list.'))}}});
