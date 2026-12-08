/* ----- Staff → Aeropuertos: aviso de aeropuertos sin coordenadas (comprobación del destino de los vuelos en red) -----
   Colección «apmiss» (nx_docs, la escribe el servidor): {id:ICAO, icao, cs, n, ts}. Al guardar las coordenadas, el RPC nx_airport_pos_set las añade y borra el aviso. */
function apDeg(s,lat){s=String(s||'').trim().replace(',','.');if(!s)return NaN;
  if(/^-?\d+(\.\d+)?$/.test(s))return Math.abs(+s)<=(lat?90:180)?+s:NaN;
  const m=s.replace(/[°º'′"″’”]/g,' ').replace(/\s+/g,' ').trim().match(/^(-?\d+(?:\.\d+)?)(?: (\d+(?:\.\d+)?))?(?: (\d+(?:\.\d+)?))?\s*([NSEWnsew])?$/);
  if(!m)return NaN;const h=(m[4]||'').toUpperCase();if(h&&(lat?!/[NS]/.test(h):!/[EW]/.test(h)))return NaN;
  const d=Math.abs(+m[1])+(m[2]?+m[2]/60:0)+(m[3]?+m[3]/3600:0),v=(+m[1]<0||h==='S'||h==='W')?-d:d;return Math.abs(v)<=(lat?90:180)?v:NaN}
function apMissCard(){const L=(S.apmiss||[]).slice().sort((a,b)=>(b.ts||0)-(a.ts||0));if(!L.length||!can('flota'))return '';
  return card('⚠ '+L.length+' '+(L.length===1?t('aeropuerto sin coordenadas','airport without coordinates'):t('aeropuertos sin coordenadas','airports without coordinates')),`<div class="pad stack"><p class="muted">${t('Son aeropuertos de planes de vuelo de la red cuyas coordenadas no tenemos. Mientras falten, no se puede comprobar que el vuelo acabe en su destino (y no se acusa al piloto). Escribe latitud y longitud en decimales (59.2783 / 38.0225) o tal como las da la Wikipedia (59°16′42″N 38°1′21″E).','These are airports from network flight plans whose coordinates we do not have. While missing, we cannot check that the flight ended at its destination (and the pilot is not flagged). Enter latitude and longitude as decimals (59.2783 / 38.0225) or as Wikipedia gives them (59°16′42″N 38°1′21″E).')}</p>`+
    tbl(['ICAO',t('Último vuelo','Last flight'),t('Veces','Times'),t('Coordenadas','Coordinates')],L.map(x=>[`<b class="mono">${esc(x.icao||x.id)}</b>`,esc(x.cs||'—')+(x.ts?`<div class="muted">${fd(x.ts)}</div>`:''),x.n||1,
      `<form data-f="apos" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><input type="hidden" name="icao" value="${esc(x.icao||x.id)}"><input name="lat" placeholder="${t('Latitud','Latitude')}" required style="width:130px"><input name="lon" placeholder="${t('Longitud','Longitude')}" style="width:130px"><button class="btn pri sm" type="submit">${t('Guardar','Save')}</button></form>`]))+`</div>`)}
Object.assign(F,{
 apos:d=>{const icao=String(d.get('icao')||'').toUpperCase();let a=String(d.get('lat')||'').trim(),b=String(d.get('lon')||'').trim();
   if(!b){const m=/^(.*?[NSns])[\s,;]+(.*[EWew])$/.exec(a);if(m){a=m[1];b=m[2]}}
   const la=apDeg(a,1),lo=apDeg(b,0);
   if(isNaN(la)||isNaN(lo))return toast(t('Coordenadas no válidas. Usa decimales (59.2783) o grados (59°16′42″N); la latitud va con N/S y la longitud con E/W.','Invalid coordinates. Use decimals (59.2783) or degrees (59°16′42″N); latitude takes N/S and longitude E/W.'));
   if(!CL.on||!CL.sb)return toast(t('Esta función solo está disponible con la nube activada.','This feature is only available with the cloud enabled.'));
   (async()=>{try{const r=await CL.sb.rpc('nx_airport_pos_set',{p_icao:icao,p_lat:Math.round(la*1e4)/1e4,p_lon:Math.round(lo*1e4)/1e4});if(r.error)throw r.error;
     S.apmiss=(S.apmiss||[]).filter(x=>(x.icao||x.id)!==icao);aud('Añadió las coordenadas de un aeropuerto',icao);done(t('Coordenadas guardadas: ','Coordinates saved: ')+icao,1)}
    catch(e){const m=String((e&&e.message)||e||'');toast(/no_perm/.test(m)?t('No tienes permiso para esto.','You do not have permission for this.'):/bad_data/.test(m)?t('Datos no válidos.','Invalid data.'):/nx_airport_pos_set|schema cache/.test(m)?t('Falta ejecutar la migración 037 en Supabase.','Migration 037 must be run in Supabase.'):t('No se pudieron guardar las coordenadas.','Could not save the coordinates.'))}})()}
});
