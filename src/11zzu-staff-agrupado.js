/* ===== Staff: pestañas agrupadas =====
   Menos pestañas en Administración: varias páginas pasan a ser subpestañas de una sola. Las direcciones antiguas (#s-copias, #s-herramientas,
   #s-auditorias, #s-guia, #s-acal) siguen funcionando: redirigen a la página nueva y abren la subpestaña que toca. Cada subpestaña conserva
   su permiso (todas las de aquí son de Admin). */
const STAL={'s-copias':['s-diagnostico','copias'],'s-herramientas':['s-diagnostico','estado'],'s-auditorias':['s-auditoria','redes'],'s-guia':['s-normativa','guia'],'s-acal':['s-organigrama','acal']};
const stSubOn=(key,def)=>(ui.sub&&ui.sub[key])||def;
/* subs: [[id,[es,en],vista]]; devuelve la barra de subpestañas + la vista activa */
function stSub(key,subs){const cur=(subs.find(x=>x[0]===stSubOn(key,subs[0][0]))||subs[0])[0];
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px">${subs.map(x=>btn(t(x[1][0],x[1][1]),'stsub',key+'|'+x[0],'sm'+(x[0]===cur?' pri':''))).join('')}</div>`+subs.find(x=>x[0]===cur)[2]()}
A.stsub=v=>{const [k,i]=String(v).split('|');ui.sub=ui.sub||{};ui.sub[k]=i;render()};

/* Diagnóstico y herramientas */
function vSMant(){return head(t('Mantenimiento','Maintenance'),t('Herramientas que cambian datos: se usan de vez en cuando y siempre piden confirmación o muestran antes el resultado.','Tools that change data: used now and then, always with a confirmation or a preview.'))+imgCard()+ncCard()+
  card(t('Aeropuertos sin coordenadas','Airports without coordinates'),`<div class="pad stack"><p class="muted" style="margin:0">${t('Se gestionan en la página de Aeropuertos (arriba del todo).','They are managed on the Airports page (at the top).')}</p><div><a class="btn sm" href="#s-aeropuertos">${t('Abrir Aeropuertos','Open Airports')}</a></div></div>`)}
{const err=STF['s-diagnostico'],cop=STF['s-copias'];
 STF['s-diagnostico']=()=>stSub('s-diagnostico',[
  ['estado',['Estado y pruebas','Status and checks'],()=>head(t('Estado y pruebas','Status and checks'),t('Comprueba que todo responde y vigila lo que descarga la web de Supabase.','Checks that everything responds and watches what the web downloads from Supabase.'))+hcCard()+ldCard()],
  ['errores',['Errores','Errors'],err],
  ['redes',['Redes','Networks'],()=>head(t('Seguimiento de las redes','Network tracking'),t('Lo que el servidor ve de VATSIM e IVAO cada minuto.','What the server sees from VATSIM and IVAO every minute.'))+netDiagCard()],
  ['copias',['Copias de seguridad','Backups'],cop],
  ['mant',['Mantenimiento','Maintenance'],vSMant]]);
 TABL['s-diagnostico']=['Diagnóstico y herramientas','Diagnostics and tools']}
/* Auditorías (registro del staff + redes) */
{const a=STF['s-auditoria'],b=STF['s-auditorias'];STF['s-auditoria']=()=>stSub('s-auditoria',[['staff',['Registro del staff','Staff log'],a],['redes',['Redes (VATSIM / IVAO)','Networks (VATSIM / IVAO)'],b]]);TABL['s-auditoria']=['Auditorías','Audits']}
/* Normativa y guía */
{const a=STF['s-normativa'],b=STF['s-guia'];STF['s-normativa']=()=>stSub('s-normativa',[['normativa',['Normativa','Rules'],a],['guia',['Editar guía','Edit guide'],b]]);TABL['s-normativa']=['Normativa y guía','Rules and guide']}
/* Organización (organigrama + calendario administrativo) */
{const a=STF['s-organigrama'],b=STF['s-acal'];STF['s-organigrama']=()=>stSub('s-organigrama',[['org',['Organigrama','Organization chart'],a],['acal',['Calendario administrativo','Admin calendar'],b]]);TABL['s-organigrama']=['Organización','Organization']}
/* Menú: Administración con 8 pestañas y un grupo «Comunicación» (noticias, redes y descargas) */
{const adm=SG.find(g=>g[0]==='s-marca');if(adm)adm[2]=['s-marca','s-roles','s-normativa','s-integraciones','s-auditoria','s-organigrama','s-diagnostico','s-efb'];
 const iN=SG.findIndex(g=>g[0]==='s-noticias');['s-redes','s-descargas'].forEach(k=>{const i=SG.findIndex(g=>g[0]===k);if(i>=0)SG.splice(i,1)});
 const n=SG.find(g=>g[0]==='s-noticias');if(n){n[1]=t=>t('Comunicación','Communication');n[2]=['s-noticias','s-notam','s-enlaces','s-hitos','s-redes','s-descargas']}
 if(!TABL['s-redes'])TABL['s-redes']=['Redes sociales','Social networks'];if(!TABL['s-descargas'])TABL['s-descargas']=['Descargas','Downloads']}
