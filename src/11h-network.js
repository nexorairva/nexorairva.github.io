/* ----- Seguimiento en VATSIM / IVAO -----
   Solo se reconocen los vuelos que el SERVIDOR (supabase/schema.sql) ve en el listado público de VATSIM o IVAO con
   indicativo NXR… y cuyo ID de red pertenece a un piloto de nuestra base de datos. La web no consulta ninguna red
   ni crea vuelos por su cuenta: un vuelo realizado fuera de esos listados no se reconoce. */
const kmNm=(a,b,c,d)=>{const R=3440.065,r=x=>x*Math.PI/180,h=Math.sin(r(c-a)/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(r(d-b)/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const netId=(p,plat)=>plat==='VATSIM'?p.vatsim:p.ivao;
function netCard(r){const p=pilot(r.pilot),cs='NXR'+String(r.no).replace(/\D/g,'').slice(0,4),pl=r.platform||'',nets=pl?[pl]:['IVAO','VATSIM'],ids=nets.map(n=>[n,netId(p,n)]),has=ids.some(x=>x[1]),nm=pl||'IVAO / VATSIM';
  const sv=!CL.on?t('El seguimiento de vuelos solo funciona con la base de datos conectada.','Flight tracking only works with the database connected.'):
    !has?t('Añade tu ID de '+nm+' en Mi perfil para que podamos seguir tu vuelo.','Add your '+nm+' ID in My profile so we can track your flight.'):
    r.status==='flying'?t('En vuelo: NEXORA AIR te sigue en '+nm+' desde el servidor.','Flying: NEXORA AIR is tracking you on '+nm+' from the server.'):
    t('Conéctate en '+(pl||'IVAO o VATSIM')+' con indicativo '+cs+' y plan de vuelo '+icaoOf(r.from)+' → '+icaoOf(r.to)+'. NEXORA AIR detecta tu conexión automáticamente, aunque no tengas esta web abierta, y cierra el vuelo cuando te desconectes. Solo se reconocen los vuelos vistos en '+nm+' con indicativo NXR.','Log on to '+(pl||'IVAO or VATSIM')+' with callsign '+cs+' and flight plan '+r.from+' → '+r.to+'. NEXORA AIR detects your connection automatically, even with this site closed, and closes the flight when you disconnect. Only flights seen on '+nm+' with an NXR callsign are recognised.');
  return card(t('Seguimiento en '+nm,'Tracking on '+nm),`<div class="pad stack"><p>${ids.map(x=>`<b>${x[0]}</b> · ID ${x[1]?(x[0]==='IVAO'?ivaoLink(x[1]):esc(String(x[1]))):'—'}`).join(' &nbsp; ')}</p><p>${sv}</p></div>`)}
Object.assign(A,{
 sbgen:id=>{const r=S.res.find(x=>x.id===id&&S.session&&x.pilot===S.session.id);if(!r){toast(t('No se encontró tu reserva. Vuelve a abrirla desde Mis reservas.','Your booking was not found. Reopen it from My bookings.'));return}const first=!r.sbGen;r.sbGen=r.sbGen||Date.now();if(first){rlog(r,t('Briefing generado con SimBrief','Briefing generated with SimBrief'));save();render();toast(t('Briefing preparado. SimBrief se abrirá al hacer el check-in.','Briefing ready. SimBrief will open when you check in.'))}else{save();window.open(sbLink(r),'_blank','noopener');render()}}});
