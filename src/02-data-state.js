/* ===== util ===== */
const DAY=864e5,H=36e5,MIN=6e4,KEY='nexora-va-v3';
let S={};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dUTC=ts=>{const d=new Date(ts);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())};
const iso=ts=>new Date(ts).toISOString().slice(0,10);
const fz=ts=>{const d=new Date(ts);return pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+'z'};
const fd=ts=>{const d=new Date(ts);return pad(d.getUTCDate())+'/'+pad(d.getUTCMonth()+1)+'/'+d.getUTCFullYear()};
const fdt=ts=>fd(ts)+' '+fz(ts);
/* periodos con día de inicio y de fin (eventos y tours), en UTC */
const dIso=ts=>ts?new Date(ts).toISOString().slice(0,10):'';
const dayS=s=>s?Date.parse(s+'T00:00:00Z'):0,dayE=s=>s?Date.parse(s+'T23:59:59Z'):0;
const perSt=(a,b)=>{const n=Date.now();return a&&n<a?'soon':b&&n>b?'ended':'open'};
const dRange=(a,b)=>a&&b?fd(a)+' → '+fd(b):a?t('Desde ','From ')+fd(a):b?t('Hasta ','Until ')+fd(b):'';
const perPill=st=>st==='soon'?pill(t('Próximamente','Coming soon'),'warn'):st==='ended'?pill(t('Finalizado','Ended')):pill(t('Abierto','Open'),'good');
const fh=m=>Math.floor(m/60)+'h '+pad(Math.round(m%60))+'m';
const loc=()=>S.lang==='en'?'en-US':'es-ES';
const nf=n=>Math.round(n).toLocaleString(loc());
const nd=n=>(Math.round(n*10)/10).toLocaleString(loc());
const t=(es,en)=>S.lang==='en'?en:es;
const hs=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let x=Math.imul(a^a>>>15,1|a);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};
const uid=p=>p+(++S.seq)+'-'+Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,5);  /* único también entre navegadores/nube: nunca coincide con una reserva histórica */

/* ===== static data ===== */
const TYPES={A20N:{mf:'Airbus',n:'A320neo',r:3300,v:440,seats:180},A21N:{mf:'Airbus',n:'A321neo',r:3800,v:440,seats:220},B738:{mf:'Boeing',n:'737-800',r:2900,v:435,seats:189},B789:{mf:'Boeing',n:'787-9',r:7000,v:490,seats:296},E195:{mf:'Embraer',n:'E195',r:2300,v:420,seats:124}};
const RANKS=[['Cadete','Cadet',0],['Primer Oficial','First Officer',25],['Capitán','Captain',75],['Capitán Sénior','Senior Captain',150],['Comandante','Commander',300]];
const AP0={LEMD:['MAD','Madrid','ES',40.4936,-3.5668,'Europe/Madrid','primary','Adolfo Suárez Madrid-Barajas'],LEBL:['BCN','Barcelona','ES',41.2971,2.0785,'Europe/Madrid','secondary','Josep Tarradellas Barcelona-El Prat'],
LEPA:['PMI','Palma de Mallorca','ES',39.5517,2.7388,'Europe/Madrid','','Palma de Mallorca'],LEMG:['AGP','Málaga','ES',36.6749,-4.4991,'Europe/Madrid','','Málaga-Costa del Sol'],LEVC:['VLC','Valencia','ES',39.4893,-.4816,'Europe/Madrid','','Valencia'],
LEZL:['SVQ','Sevilla','ES',37.418,-5.8931,'Europe/Madrid','','Sevilla'],GCLP:['LPA','Gran Canaria','ES',27.9319,-15.3866,'Atlantic/Canary','','Gran Canaria'],GCTS:['TFS','Tenerife Sur','ES',28.0445,-16.5725,'Atlantic/Canary','','Tenerife Sur'],
LPPT:['LIS','Lisboa','PT',38.7813,-9.1359,'Europe/Lisbon','','Humberto Delgado'],LFPG:['CDG','París','FR',49.0097,2.5479,'Europe/Paris','','Charles de Gaulle'],EGLL:['LHR','Londres','GB',51.47,-.4543,'Europe/London','','Heathrow'],
EDDF:['FRA','Fráncfort','DE',50.0379,8.5622,'Europe/Berlin','','Frankfurt Main'],EHAM:['AMS','Ámsterdam','NL',52.3086,4.7639,'Europe/Amsterdam','','Schiphol'],LIRF:['FCO','Roma','IT',41.8003,12.2389,'Europe/Rome','','Fiumicino'],
KJFK:['JFK','Nueva York','US',40.6413,-73.7781,'America/New_York','','John F. Kennedy'],KMIA:['MIA','Miami','US',25.7959,-80.287,'America/New_York','','Miami'],SBGR:['GRU','São Paulo','BR',-23.4356,-46.4731,'America/Sao_Paulo','','Guarulhos']};
const FL0=[['101','LEMD','LEBL','06:30','A20N',8],['102','LEBL','LEMD','08:10','A20N',8],['103','LEMD','LEBL','11:45','B738',10],['104','LEBL','LEMD','14:20','B738',6],['105','LEMD','LEBL','18:05','A21N',8],['106','LEBL','LEMD','20:40','A21N',6],
['111','LEMD','LEPA','07:15','A20N',6],['112','LEPA','LEMD','09:30','A20N',6],['113','LEBL','LEPA','12:00','E195',4],['121','LEMD','LEMG','09:00','A21N',8],['122','LEMG','LEMD','11:20','A21N',8],['131','LEMD','LEVC','13:10','E195',5],['132','LEVC','LEMD','15:00','E195',5],
['141','LEMD','LEZL','16:30','E195',5],['142','LEZL','LEMD','18:20','E195',5],['201','LEMD','LPPT','10:10','A20N',6],['202','LPPT','LEMD','12:35','A20N',6],['301','LEMD','GCLP','08:50','A21N',8],['302','GCLP','LEMD','13:40','A21N',8],
['311','LEMD','GCTS','14:55','B738',8],['312','GCTS','LEMD','19:20','B738',8],['401','LEMD','LFPG','07:40','A20N',6],['402','LFPG','LEMD','10:30','A20N',6],['411','LEMD','EGLL','12:15','A21N',8],['412','EGLL','LEMD','15:25','A21N',8],
['421','LEMD','EDDF','09:45','B738',6],['422','EDDF','LEMD','13:05','B738',6],['431','LEMD','LIRF','17:10','A20N',6],['441','LEMD','EHAM','19:00','A21N',6],['442','EHAM','LEMD','21:45','A21N',6],
['801','LEMD','KJFK','10:00','B789',6],['802','KJFK','LEMD','20:30','B789',6],['811','LEMD','KMIA','11:30','B789',6],['812','KMIA','LEMD','17:00','B789',6],['821','LEMD','SBGR','22:00','B789',6],['822','SBGR','LEMD','09:20','B789',6]];
const TOURS0=[];   // sin tours de ejemplo: los crea el staff
let TOURS=TOURS0;
let CHALL=[],MISS=[],BASE=[];   // retos creados por el staff (S.chall): desafíos (k:'ch') y misiones (k:'ms')
function syncCh(){S.chall=S.chall||[];const ov={};S.chall.forEach(c=>{if(c.base)ov[c.id]=c});BASE=LGR.map(d=>ov[d.id]?Object.assign({},d,ov[d.id]):d);CHALL=S.chall.filter(c=>c.k!=='ms'&&!c.base);MISS=S.chall.filter(c=>c.k==='ms')}   /* los retos base se editan desde el staff: la copia editada vive en S.chall con el mismo id */
/* Retos base (antes «logros»): de por vida, vienen hechos y el staff puede concederlos a mano (p.man) si falla un reporte de vuelos u horas */
const LGR=[['b1','Primer vuelo','First flight','Completa tu primer vuelo.','Complete your first flight.','flights',1],['b2','Diez vuelos','Ten flights','Completa 10 vuelos.','Complete 10 flights.','flights',10],['b3','50 horas','50 hours','Acumula 50 horas de vuelo.','Log 50 flight hours.','hours',50],
 ['b4','Cinco aeropuertos','Five airports','Visita 5 aeropuertos distintos.','Visit 5 different airports.','airports',5],['b5','Tres modelos','Three models','Vuela 3 modelos de avión distintos.','Fly 3 different aircraft models.','types',3],
 ['h1','Noctámbulo','Night owl','Despega entre las 00:00z y las 05:00z.','Depart between 00:00z and 05:00z.','night',1,1],['h2','Doblete','Double','Haz dos vuelos el mismo día.','Fly twice on the same day.','double',1,1],
 ['h3','Cruce oceánico','Ocean crossing','Un vuelo de más de 3.000 nm.','A flight of over 3,000 nm.','long',1,1]].map(x=>({id:'lg-'+x[0],base:1,leg:x[0],k:'ch',n:x[1],ne:x[2],d:x[3],de:x[4],m:x[5],g:x[6],hid:x[7]||0,per:'all',pts:30,xp:20}));
BASE=LGR;
const ALLCH=()=>[...BASE,...CHALL,...MISS];
/* Motivos de baja que elige el piloto al solicitar la eliminación (para que el staff sepa qué mejorar) */
const DELWHY=[['time','Falta de tiempo','Lack of time'],['content','Poco contenido o poca variedad de vuelos','Not enough content or flight variety'],['tech','Problemas técnicos o de uso de la web','Technical or usability problems'],['comm','La comunicación o la atención del staff','Staff communication or support'],['other_va','Me paso a otra aerolínea virtual','Moving to another virtual airline'],['sim','Dejo la simulación','Leaving flight simulation'],['priv','Privacidad o protección de datos','Privacy or data protection'],['none','Prefiero no decirlo','I prefer not to say'],['other','Otro motivo','Other reason']];
const delWhyLab=k=>{const x=DELWHY.find(y=>y[0]===k);return x?t(x[1],x[2]):k};
const GALL=['img/livery.jpg','img/front.jpg','img/rear.jpg','img/winglet.jpg','img/engine.jpg','img/top.jpg'];
const DESC={A20N:'Avión de pasillo único de nueva generación, base de la red de corto y medio radio de NEXORA AIR.',A21N:'Versión alargada del A320neo con más capacidad para rutas de alta demanda.',B738:'Reactor de pasillo único, fiable y versátil, para rutas europeas e islas.',B772:'Bimotor de fuselaje ancho y gran capacidad, referente del largo radio: cabina espaciosa y motores muy potentes para rutas intercontinentales.',B789:'Bimotor de fuselaje ancho para los vuelos de largo radio y transoceánicos.',E195:'Jet regional para rutas cortas y aeropuertos de menor tamaño.'};
const STAFFB=['Fundador','Embajador','Instructor'];   /* títulos honoríficos que el staff puede dar a mano */
/* Remarks en formato ICAO (campo 18). {DOF}=fecha UTC AAMMDD del día en que se copia; {REG}=matrícula de la reserva (sin guion) */
const REM_BASE='DOF/{DOF} REG/{REG} IVAOVA/NXR RADIO/NEXO OPR/NEXORA AIR TEAM/VATSIM-ES';
const REM_DEF={flight:REM_BASE,ff:REM_BASE+' RMK/CHARTER',tour:REM_BASE+' RMK/TOUR',event:REM_BASE+' RMK/EVENTO',special:REM_BASE+' RMK/ESPECIAL'};
const REM_OLD={ff:'NEXORA AIR VA | FREE FLIGHT | NXR',flight:'NEXORA AIR VA | NXR | VUELO OFICIAL',tour:'NEXORA AIR VA | NXR | TOUR',event:'NEXORA AIR VA | NXR | EVENTO',special:'NEXORA AIR VA | NXR | ESPECIAL'};
/* plantilla vigente: si el staff aún tiene el texto antiguo de fábrica, se usa el formato nuevo */
/* plantilla vigente: cualquier texto guardado que no siga el formato nuevo (sin DOF/) se sustituye por el de fábrica; el staff puede personalizar siempre que conserve DOF/{DOF} */
const remFull=(x,k)=>x&&/DOF\//.test(x)&&!/OPR\/NEXORA AIR VA/.test(x)?x:REM_DEF[k];
/* remark de un tour o evento: basta escribir un nombre (p. ej. «EUROPA IFR») y el resto (fecha, matrícula, IVAOVA, radio, operador) sale solo; si trae una plantilla completa con DOF/ se respeta */
const remName=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ñ/g,'n').replace(/Ñ/g,'N').toUpperCase().replace(/[^A-Z0-9 -]/g,'').replace(/\s+/g,' ').trim().slice(0,40);
const remFix=(x,k)=>{if(x&&!/DOF\//.test(x)&&(k==='tour'||k==='event')){const n=remName(x);if(n)return REM_BASE+' RMK/'+(k==='tour'?'TOUR':'EVENTO')+' '+n}return remFull(x,k)};
const remTpl=k=>remFull((S.remarks||{})[k],k);
const DOCN={norm:['Normativa','Rules'],terms:['Términos de uso','Terms of Use'],priv:['Política de privacidad','Privacy Policy']};

/* ===== geo / calc ===== */
let APX={},ICX={};
function applyApo(){_ik.t=0;try{Object.keys(S.apo||{}).forEach(k=>{APX[k]=S.apo[k]})}catch(e){}}   /* ediciones del staff sobre el catálogo de aeropuertos */
const rebuildIx=()=>{ICX={};Object.keys(S.ap).forEach(k=>ICX[S.ap[k][0]]=k)};
/* código OACI de un aeropuerto (las reservas guardan el código del catálogo, que puede ser IATA; las redes de vuelo usan OACI) */
const icaoOf=c=>{c=String(c||'').trim().toUpperCase();if(c.length===4)return c;const a=APX[c];return a&&a[5]?a[5]:c};
/* una ruta [a,b] de etapa/reserva es la misma que from→to aunque unos lleven código IATA del catálogo y otros OACI (p. ej. ARN y ESSA) */
const sameRt=(r,a,b)=>icaoOf(r[0])===icaoOf(a)&&icaoOf(r[1])===icaoOf(b);
/* OACI (4 letras) -> clave del catálogo (IATA) */
let _ik={m:null,n:-1,t:0};const icaoKey=c=>{const now=Date.now();if(now-_ik.t>250||!_ik.m){const n=Object.keys(APX).length;_ik.t=now;if(_ik.n!==n||!_ik.m){_ik={m:{},n,t:now};Object.keys(APX).forEach(k=>{if(APX[k][5])_ik.m[APX[k][5]]=k})}}return _ik.m[c]};   /* el recuento de claves cuesta O(n): se comprueba como mucho cada 250 ms */
const norm=c=>{c=String(c||'').trim().toUpperCase();if(c.length===3&&ICX[c])return ICX[c];if(c.length===4&&!S.ap[c]){const k=icaoKey(c);if(k)return k}return c};
const geo=c=>{c=norm(c);if(S.ap[c])return[S.ap[c][3],S.ap[c][4]];const a=APX[c];return a?[a[0],a[1]]:null};
const apStands=c=>{c=norm(c);const a=S.ap[c];if(a)return a[8]?{n:a[9]||''}:null;const x=APX[c];return x&&x[7]?{n:x[8]||''}:null};
const apName=c=>{c=norm(c);return S.ap[c]?S.ap[c][1]:APX[c]?APX[c][2]:c};
const apKnown=c=>!!geo(c);
const dist=(a,b)=>{const A=geo(a),B=geo(b);if(!A||!B)return null;const r=x=>x*Math.PI/180,dp=r(B[0]-A[0]),dl=r(B[1]-A[1]);
  const h=Math.sin(dp/2)**2+Math.cos(r(A[0]))*Math.cos(r(B[0]))*Math.sin(dl/2)**2;return Math.round(2*3440.065*Math.asin(Math.sqrt(h)))};
const cmins=(nm,ty)=>Math.round(nm/TYPES[ty].v*60+25);
const win=(p,ts=Date.now())=>{const d=new Date(ts),Y=d.getUTCFullYear(),M=d.getUTCMonth();
  if(p==='day'){const a=dUTC(ts);return[a,a+DAY]}
  if(p==='week'){const a=dUTC(ts)-((d.getUTCDay()+6)%7)*DAY;return[a,a+7*DAY]}
  if(p==='month')return[Date.UTC(Y,M,1),Date.UTC(Y,M+1,1)];
  if(p==='year')return[ts-365*DAY,ts+1];
  if(p==='all')return[0,ts+DAY];
  return[Date.UTC(Y,0,1),Date.UTC(Y+1,0,1)]};
const metric=(L,m)=>m==='flights'?L.length:m==='hours'?L.reduce((a,e)=>a+e.mins,0)/60:m==='miles'?L.reduce((a,e)=>a+e.nm,0):m==='airports'?new Set(L.flatMap(e=>[icaoOf(e.from),icaoOf(e.to)])).size:m==='long'?L.filter(e=>e.nm>=3000).length:m==='night'?L.filter(e=>new Date(e.depTs).getUTCHours()<5).length:m==='double'?L.length-new Set(L.map(e=>iso(e.depTs))).size:m==='types'?new Set(L.map(e=>e.type)).size:m==='cats'?new Set(L.flatMap(e=>acTags(e.type).filter(x=>['UL','L','M','H','J'].indexOf(x)>=0))).size:0;
/* un reto puede exigir una aeronave o categoría (c.ac): solo cuentan los vuelos que la cumplen */
const chL=(c,L)=>c.ac?L.filter(e=>acReqOk(c.ac,e.type)):L;
const inW=(L,w)=>L.filter(e=>e.depTs>=w[0]&&e.depTs<w[1]);
const pilot=id=>S.pilots.find(p=>p.id===id)||{id,name:id,status:'?'};
const me=()=>S.session&&pilot(S.session.id);
const lE=(pid)=>S.log.filter(e=>e.pilot===pid&&e.status==='Completado');
/* política de seguridad editable por los admin (S.secCfg); valores de fábrica si no hay */
const secCfg=()=>Object.assign({pw:8,att:5,lock:10},S.secCfg||{});
/* horas mínimas de cada rango: las del staff (S.rankCfg.h) si existen, si no las de fábrica */
const rkMin=k=>k===0?0:(S.rankCfg&&Array.isArray(S.rankCfg.h)&&S.rankCfg.h[k]!=null&&!isNaN(+S.rankCfg.h[k])?+S.rankCfg.h[k]:RANKS[k][2]);
/* hombrera aeronáutica del rango: 1 a 4 barras doradas; el rango máximo suma una estrella */
function epau(i,w=72){const n=Math.min(4,i+1),h=Math.round(w*.5),bars=[...Array(n)].map((_,k)=>`<rect x="${16+k*9}" y="0" width="5" height="32" fill="#d9b44a"/>`).join('');
  return `<svg class="epau" width="${w}" height="${h}" viewBox="0 0 72 36" role="img" aria-label="${t(RANKS[i][0],RANKS[i][1])}"><rect x=".5" y="2" width="71" height="32" rx="4" fill="#0b1f3a" stroke="#d9b44a" stroke-opacity=".55"/><g transform="translate(0 2)">${bars}</g>${i>=4?'<path d="m58 9 2.4 5 5.5.8-4 3.9.9 5.5-4.8-2.6-4.8 2.6.9-5.5-4-3.9 5.5-.8z" fill="#d9b44a"/>':''}<circle cx="6" cy="18" r="2.2" fill="#d9b44a"/></svg>`}
const rkTag=(s,w=40)=>`<span class="rk-t">${epau(s.rank.i,w)}<span>${esc(s.rank.n)}</span></span>`;
function rankOf(h){let i=0;RANKS.forEach((r,k)=>{if(h>=rkMin(k))i=k});const nx=RANKS[i+1];return{i,n:t(RANKS[i][0],RANKS[i][1]),next:nx?{n:t(nx[0],nx[1]),min:rkMin(i+1)}:null,min:rkMin(i)}}
function stats(pid){const L=lE(pid),pp=!L.length?(S.pubph||{})[pid]:null,hl=pp?(+pp.m||0)/60:metric(L,'hours'),ad=+((S.pilots.find(p=>p.id===pid)||{}).hAdj)||0,h=Math.max(0,hl+ad);const tx=S.tx.filter(x=>x.pilot===pid);const xp=tx.reduce((a,x)=>a+x.xp,0);
  return{L,h,hl,ad,fl:pp?(+pp.f||0):L.length,nm:metric(L,'miles'),pts:tx.reduce((a,x)=>a+x.pts,0)-(S.redeem||[]).filter(x=>x.pilot===pid&&x.st!=='Rechazado').reduce((a,x)=>a+x.cost,0),xp,lvl:Math.floor(Math.sqrt(xp/50))+1,rank:rankOf(h)}}
/* ----- Tours: el remark del plan de vuelo identifica el tour y la etapa -----
   Cada tour tiene su remark (RMK/TOUR <nombre>) y cada etapa añade «LEG N» (N = posición de la etapa, desde 1): RMK/TOUR OPERACION NAVIDAD LEG 3.
   Una etapa cuenta si el vuelo tiene la ruta de la etapa Y el remark real (log.rmk, leído de IVAO/VATSIM) lleva el remark del tour y LEG N.
   Los vuelos anteriores a TOUR_RMK_DESDE se siguen contando solo por ruta, para no quitar etapas ni certificados ya logrados. */
const TOUR_RMK_DESDE=Date.UTC(2026,11,12,23,0,0);   /* 13/12/2026 00:00 (Madrid) */
const rmNorm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9 \/-]/g,' ').replace(/\s+/g,' ').trim();
/* Red exclusiva (tr.red / ev.red = 'IVAO' | 'VATSIM'): el remark lleva solo la etiqueta de esa red (marcador {NET:..} que remD() consume) y solo cuentan los vuelos hechos en esa red */
const netMark=o=>o&&(o.red==='IVAO'||o.red==='VATSIM')?' {NET:'+o.red+'}':'';
const netOk=(o,x)=>!o||!o.red||!x.platform||x.platform===o.red;
const tourRem=tr=>{let x=remFix(tr.remark,'tour');if(/\bRMK\/TOUR\s*$/.test(x))x+=' '+remName(tr.n);return x+netMark(tr)};   /* sin nombre propio, usa el nombre del tour */
const tourKey=tr=>{const m=rmNorm(tourRem(tr).replace(/\s*\{NET:[A-Z]+\}/,'')).match(/RMK\/(.*)$/);return m?m[1].trim():''};
const tourLegOf=(tr,from,to,after)=>{const ix=[];tr.stages.forEach((s,i)=>{if(s.some(r=>sameRt(r,from,to)))ix.push(i)});if(!ix.length)return -1;const n=ix.find(i=>i>=after);return n===undefined?ix[0]:n};
const hasWord=(h,w)=>{if(!w)return false;let i=h.indexOf(w);while(i>=0){const a=h[i-1],b=h[i+w.length];if(!(a&&/[A-Z0-9]/.test(a))&&!(b&&/[A-Z0-9]/.test(b)))return true;i=h.indexOf(w,i+1)}return false};
/* El remark se lee sin distinguir mayúsculas, acentos, espacios ni signos: «LEG3», «LEG 3», «LEG-3», «LEG: 3», «LEG Nº3», «L E G 3» o «ETAPA 3» valen igual,
   y el nombre del tour vale con espacios o guiones distintos («TOUR-OPERACION-NAVIDAD») y con o sin la palabra TOUR delante. */
const rmCmp=x=>rmNorm(x).replace(/[^A-Z0-9]/g,'');
const rmLegs=x=>[...rmNorm(x).replace(/[\/\-_.:#]/g,' ').replace(/\s+/g,' ').matchAll(/(?:^| )(?:L ?E ?G|ETAPA|STAGE|TRAMO)(?: ?(?:N|NO|NUM|NUMERO))? ?0*(\d+)(?!\d)/g)].map(m=>+m[1]);
function tourRmkOk(tr,e,i){return e.depTs<TOUR_RMK_DESDE||tourRmkExp(tr,e,i)}
/* el remark del plan lleva el tour y «LEG n» (sin mirar la fecha) */
function tourRmkExp(tr,e,i){const real=rmCmp(e.rmk),key=rmCmp(tourKey(tr));if(!real||!key)return false;
  const k2=key.replace(/^TOUR/,''),has=real.includes(key)||(k2.length>=4&&real.includes(k2));
  return has&&rmLegs(e.rmk).includes(i+1)}
/* Las etapas se cuentan en orden (LEG 1, 2, 3…). Un vuelo con remark «LEG n» volado antes de tiempo no se pierde: queda guardado como «fuera de orden»
   (g.fuera) y pasa a contar solo en cuanto se completan las etapas anteriores. Los vuelos anteriores al corte de los remarks cuentan solo por ruta, también fuera de orden. Cuenta cualquier vuelo desde el inicio del tour (tr.from), aunque el piloto se haya inscrito después; sin fecha de inicio, desde la inscripción. */
function tourProg(tr,pid){const en=(S.enroll[pid]||{})[tr.id];if(!en)return{en:0,done:false,st:[],fuera:[]};
  const L=lE(pid).sort((a,b)=>a.depTs-b.depTs),n=tr.stages.length,used=new Set(),st=[],fuera=[];let i=0;
  const ok=(x,j)=>x.depTs>=(tr.from||en)&&(!tr.from||x.depTs>=tr.from)&&(!tr.to||x.depTs<=tr.to)&&tr.stages[j].some(r=>sameRt(r,x.from,x.to))&&acReqOk(stReq(tr,j),flAc(x))&&stFrOk(tr,x,j)&&netOk(tr,x)&&tourRmkOk(tr,x,j)&&(x.kind!=='free'||tourRmkExp(tr,x,j));
  for(;i<n;i++){const e=L.find(x=>!used.has(x.id)&&ok(x,i));if(!e)break;used.add(e.id);st.push(e)}
  for(let j=i+1;j<n;j++){const e=L.find(x=>!used.has(x.id)&&ok(x,j));if(e){used.add(e.id);fuera.push({i:j,e})}}
  return{en,st,fuera,done:st.length===n}}

/* ===== state ===== */
function load(){try{const r=localStorage.getItem(KEY);if(r){const s=JSON.parse(r);if(s&&s.v===3){if(!DEMO&&(s.pilots||[]).some(p=>p.id==='NXR102'&&p.name==='Alex Demo'))return null;   /* datos de ejemplo guardados antes: se descartan */
    return s}}}catch(e){}return null}
function save(){if(CL.on){cloudSaveSoon();return}try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!save.w){save.w=1;setTimeout(()=>toast('No hay espacio en el navegador: las imágenes grandes no se guardarán.'),0)}}}
function notify(pid,text){S.notes.push({id:uid('N'),to:pid,text,ts:Date.now(),read:false})}
/* avisa a todo el staff que tenga el permiso indicado; en=texto en inglés, go=sección a la que lleva el botón Revisar */
function notifyStaff(perm,text,en,go){S.pilots.forEach(p=>{if(isStaff(p)&&can(perm,p))S.notes.push({id:uid('N'),to:p.id,text,en:en||text,ts:Date.now(),read:false,go:go||''})})}
function aud(a,tg){S.audit.push({ts:Date.now(),who:me()?me().name:'sistema',a,tg:tg||''})}
/* nombre de la insignia de un tour/evento/reto/vuelo: sale del catalogo (S.rew); 'badge' es solo herencia de datos antiguos */
function bgOf(o){const r=o&&o.rw&&(S.rew||[]).find(x=>x.id===o.rw);return r?r.n:(o&&o.badge)||undefined}
function flightTx(e){const b=80+e.nm/8,f=e.kind==='free',sf=e.sched?S.flights.find(x=>x.no===e.sched):null,bo=sf&&!f?(sf.pts||0):0;S.tx.push({id:uid('X'),pilot:e.pilot,bg:sf&&bgOf(sf)||undefined,rw:sf&&sf.rw||undefined,pts:Math.round(f?b*.3:b)+bo,xp:Math.round((e.mins*.5+15)*(f?.5:1)),why:(f?'Charter ':'Vuelo ')+e.no+' '+e.from+'-'+e.to,ref:'fl:'+e.id,ts:e.depTs})}
function addEntry(R,pid,f,depTs,plat,o){const nm=dist(f.from,f.to),mins=cmins(nm,f.type)+Math.round((R()-.4)*6);
  const e=Object.assign({id:uid('L'),pilot:pid,no:pid,kind:'official',from:f.from,to:f.to,type:f.type,platform:plat,depTs,arrTs:depTs+mins*MIN,mins,nm,status:'Completado',session:'S-'+(hs(pid+depTs)%1e6).toString(36).toUpperCase(),sb:'ok',an:[]},o||{});
  S.log.push(e);if(e.status==='Completado')flightTx(e);return e}
const findF=(a,b)=>S.flights.find(f=>sameRt([f.from,f.to],a,b));
const fm=f=>{const[h,m]=f.m.split(':');return(+h)*60+(+m)};
function instances(){const out=[],now=Date.now(),d0=dUTC(now);
  for(let k=0;k<=2;k++)for(const f of S.flights){const ts=d0+k*DAY+fm(f)*MIN;if(ts<now+15*MIN)continue;const id='NXR'+f.no+'-'+iso(ts);
    const nm=dist(f.from,f.to),used=S.res.filter(r=>r.instId===id&&r.status!=='cancelled').length;const sl=TYPES[f.type].seats,booked=used;
    out.push({id,f,no:'NXR'+f.no,ts,from:f.from,to:f.to,type:f.type,nm,mins:cmins(nm,f.type),slots:sl,free:sl-booked,blocked:!!f.blocked,delay:!!f.delay})}
  return out}
/* El modo demostración (datos de ejemplo) ya no existe para los usuarios: solo se activa a propósito con ?demo=1 para pruebas. */
const DEMO=(()=>{try{return /[?&]demo=1/.test(location.search)||localStorage.getItem('nx-demo')==='1'}catch(e){return false}})();
function seed(){
  const now=Date.now(),Y=new Date(now).getUTCFullYear(),R=mul(2026),D=n=>now-n*DAY;
  S={v:3,lang:'es',session:null,seq:100,pidSeq:113,ap:JSON.parse(JSON.stringify(AP0)),flights:FL0.map(x=>({no:x[0],from:x[1],to:x[2],m:x[3],type:x[4],slots:x[5],blocked:x[0]==='431'})),
   fleet:[['EC-NXA','A20N','Alhambra'],['EC-NXB','A20N','Giralda'],['EC-NXC','A20N','Montjuïc'],['EC-NXD','A21N','Teide'],['EC-NXE','A21N','Sierra Nevada'],['EC-NXF','B738','Cibeles'],['EC-NXG','B738','Retiro'],['EC-NXJ','B789','Quijote'],['EC-NXK','B789','Atlántico'],['EC-NXL','E195','Duero']].map(x=>({reg:x[0],type:x[1],name:x[2],desc:DESC[x[1]],img:x[1]==='A20N'?GALL.slice():[]})),tours:JSON.parse(JSON.stringify(TOURS0)),
   pilots:[],log:[],tx:[],res:[],enroll:{},prefs:{},accept:[],notes:[],audit:[],tickets:[],inc:[],incSeq:{},news:[],groups:[],events:[],cal:[],sec:[],maint:false,delReq:[],revReq:[],att:{},routeCodes:{},
   intg:[],notam:[],rew:[],redeem:[],guide:[],acal:[],tut:[],lnk:[],types:[],
   remarks:{ff:REM_DEF.ff,flight:REM_DEF.flight,tour:REM_DEF.tour,event:REM_DEF.event,special:REM_DEF.special},
   docs:{norm:{v:'1.0',ts:D(300),text:'Los pilotos vuelan con respeto a la red, a los controladores y a la comunidad. Una cuenta por persona. Los vuelos se reservan antes de realizarse y se completan con la plataforma elegida.'},
    terms:{v:'1.0',ts:D(300),text:'NEXORA AIR VA es un servicio de simulación sin ánimo de lucro. El uso de la plataforma implica aceptar estas condiciones y la normativa vigente.'},
    priv:{v:'1.0',ts:D(300),text:'Tratamos los datos necesarios para operar tu cuenta: identificación, plataformas de vuelo, actividad y comunicaciones. Puedes solicitar la eliminación de tu cuenta desde tu perfil.'}}};
  TOURS=S.tours;syncCh();rebuildIx();
  if(!DEMO){S.events=[];S.cal=[];S.chall=[];S.partners=[];S.apo={};S.dl=[];S.news=[];syncCh();save();return}
  const mk=(id,name,k,user,plat,hub,status,ago,x)=>S.pilots.push(Object.assign({id,name,country:k,user,email:user+'@example.com',pass:null,platform:plat,vatsim:plat==='VATSIM'?String(1300000+hs(id)%90000):'',ivao:plat==='IVAO'?String(600000+hs(id)%90000):'',simbrief:String(100000+hs(id)%800000),netOk:true,hub,status,joined:D(ago),fav:[],favT:[],badges:[]},x||{}));
  mk('NXR101','Admin NEXORA','ES','admin','VATSIM','LEMD','Active',400,{sys:true});mk('NXR102','Alex Demo','ES','piloto','VATSIM','LEMD','Active',150);mk('NXR103','Ana Ruiz','ES','ana','VATSIM','LEMD','Active',320);
  mk('NXR104','Jorge Salas','MX','jorge','IVAO','LEBL','Active',280);mk('NXR105','Marta Ibáñez','ES','marta','IVAO','LEMD','Active',200);mk('NXR106','Luca Ferri','IT','luca','VATSIM','LEMD','Active',360);
  mk('NXR107','Pablo Nieto','ES','pablo','VATSIM','LEBL','Active',40);mk('NXR108','Sofía Marín','AR','sofia','IVAO','LEMD','Active',260);mk('NXR109','Iván Costa','PT','ivan','VATSIM','LEMD','Active',120);
  mk('NXR110','Nerea Gil','ES','nerea','IVAO','LEBL','Inactive',300);mk('NXR111','Hugo Lasa','ES','hugo','VATSIM','LEMD','Pending',2,{netOk:false});
  mk('NXR112','Clara Méndez','ES','clara','IVAO','LEMD','Suspended',90,{susp:{reason:'Conducta inadecuada en frecuencia',until:now+10*DAY,ended:false}});mk('NXR113','Tomás Ortega','CL','tomas','VATSIM','LEBL','Active',60);
  const N={NXR103:70,NXR104:34,NXR105:20,NXR106:90,NXR107:8,NXR108:50,NXR109:24,NXR110:5,NXR112:12,NXR113:16,NXR102:12};
  Object.keys(N).forEach(pid=>{const p=pilot(pid),span=pid==='NXR110'?[150,290]:[2,Math.min(280,Math.round((now-p.joined)/DAY)-1)];
    for(let i=0;i<N[pid];i++){const f=S.flights[Math.floor(R()*S.flights.length)];let k=span[0]+Math.floor(R()*(span[1]-span[0]));let ts=dUTC(now)-k*DAY+fm(f)*MIN;if(ts>now-H)ts-=DAY;
      addEntry(R,pid,f,ts,R()<.85?p.platform:(p.platform==='VATSIM'?'IVAO':'VATSIM'))}});
  {const f=findF('LEMD','LEBL');addEntry(R,'NXR103',f,D(1),'VATSIM',{mins:7,arrTs:D(1)+7*MIN,status:'En revisión',an:['Duración anormalmente corta'],session:'S-R3V1EW'})}
  S.docs&&['norm','terms','priv'].forEach(d=>S.pilots.filter(p=>p.status!=='Pending').forEach(p=>S.accept.push({pid:p.id,doc:d,v:'1.0',ts:p.joined+H})));
  const nx=instances().find(i=>i.ts>now+3*H&&i.ts<now+30*H&&i.free>0&&i.type!=='B789');
  if(nx)S.res.push({id:uid('R'),pilot:'NXR102',kind:'official',no:'NXR102',sched:nx.no,instId:nx.id,from:nx.from,to:nx.to,type:nx.type,depTs:nx.ts,mins:nx.mins,nm:nx.nm,platform:'VATSIM',status:'reserved',created:now-H,simbrief:null,checkin:null,session:'S-DEMO01',log:[{ts:now-H,text:'Reserva creada; caso operacional abierto'}]});
  S.events=[];S.cal=[];S.chall=[];S.partners=[];S.apo={};S.dl=[];syncCh();
  S.news=[];
  S.tickets=[{id:'T-0001',pilot:'NXR103',subject:'No se importa mi OFP de SimBrief',st:'Open',last:D(2),msgs:[{from:'pilot',text:'Mi OFP no aparece en el caso operacional.',ts:D(2),files:[]}]}];
  S.inc=[{id:'NXR-INC-'+Y+'-000001',pilot:'NXR106',subject:'Desconexión en ruta NXR801',detail:'Se detectó una desconexión de 12 minutos sobre el Atlántico. Indica qué ocurrió.',st:'Abierta',created:now-2*H,deadline:now+46*H,responded:false,msgs:[]}];S.incSeq[Y]=1;
  S.sec=[{ts:D(1),txt:'3 intentos fallidos de acceso para el usuario "marta"',sev:'media'}];
  S.audit=[{ts:D(4),who:'Admin NEXORA',a:'Publicó la normativa v1.0',tg:''},{ts:D(2),who:'Admin NEXORA',a:'Aprobó la plataforma IVAO',tg:'NXR108'}];
  settle(true);save()}
function settle(silent){(S.res||[]).forEach(r=>{if(!r.fromI&&S.session&&r.pilot===S.session.id&&['reserved','checkedin','flying'].includes(r.status)){r.fromI=icaoOf(r.from);r.toI=icaoOf(r.to)}});   /* reservas anteriores: se completa el OACI para que el servidor las compare bien */
  S.pilots.forEach(p=>{if(S.session&&p.id!==S.session.id&&!can('revision|reportes'))return;   /* sin permiso de revisión solo se recalculan los puntos propios: los de otros pilotos los escribe quien tiene ese permiso (si no, el guardado entero falla en la base de datos) */
  const L=lE(p.id),want={};
  TOURS.forEach(tr=>{if(tourProg(tr,p.id).done)want['tour:'+tr.id]={pts:tr.pts,xp:tr.xp,why:'Tour: '+tr.n,rw:tr.rw}});
  [...BASE,...CHALL].forEach(c=>{const w=win(c.per);if(metric(chL(c,inW(L,w)),c.m)>=c.g||(p.man&&p.man[c.id]))want['ch:'+c.id+':'+iso(w[0])]={pts:c.pts,xp:c.xp,why:(c.base?'Reto: ':'Desafío: ')+c.n,bg:bgOf(c),rw:c.rw,leg:c.leg}});
  MISS.forEach(c=>{const w=win(c.per);if(metric(chL(c,inW(L,w)),c.m)>=c.g||(p.man&&p.man[c.id]))want['ms:'+c.id+':'+iso(w[0])]={pts:c.pts,xp:c.xp,why:'Misión: '+c.n,bg:bgOf(c),rw:c.rw}});
  S.events.forEach(ev=>{const l=(ev.part[p.id]||[]).filter(id=>S.log.some(e=>e.id===id&&e.status==='Completado'&&netOk(ev,e)));if(l.length)want['ev:'+ev.id]={pts:ev.x,xp:60,why:'Evento: '+ev.n,bg:bgOf(ev),rw:ev.rw}});
  /* Retos/misiones con periodo (día, semana, mes): el reto del periodo anterior ya cerrado se sigue evaluando (solo el inmediato) y nunca se borra, para no perder puntos ni certificados cuando empieza un periodo nuevo */
  const pastW=c=>{const w=win(c.per);return w[0]>0&&c.per!=='all'&&c.per!=='year'?win(c.per,w[0]-1):null};
  [...BASE,...CHALL].forEach(c=>{const w=pastW(c);if(w&&!(c.id+'').startsWith('lg-')&&(metric(chL(c,inW(L,w)),c.m)>=c.g))want['ch:'+c.id+':'+iso(w[0])]={pts:c.pts,xp:c.xp,why:(c.base?'Reto: ':'Desafío: ')+c.n,bg:bgOf(c),rw:c.rw}});
  MISS.forEach(c=>{const w=pastW(c);if(w&&metric(chL(c,inW(L,w)),c.m)>=c.g)want['ms:'+c.id+':'+iso(w[0])]={pts:c.pts,xp:c.xp,why:'Misión: '+c.n,bg:bgOf(c),rw:c.rw}});
  const cur=new Set([...BASE,...CHALL].map(c=>'ch:'+c.id+':'+iso(win(c.per)[0])).concat(MISS.map(c=>'ms:'+c.id+':'+iso(win(c.per)[0]))));
  const leg=new Set(S.tx.filter(x=>x.pilot===p.id&&/^bd:/.test(x.ref)).map(x=>x.ref.slice(3)));   /* logros antiguos: se conservan sin avisar de nuevo */
  S.tx=S.tx.filter(x=>x.pilot!==p.id||!/^(tour|ch|ms|bd|ev):/.test(x.ref)||want[x.ref]||(/^(ch|ms):/.test(x.ref)&&!cur.has(x.ref)&&/:\d{4}-\d\d-\d\d$/.test(x.ref)));   /* los de periodos ya cerrados se conservan */
  Object.keys(want).forEach(k=>{if(!S.tx.some(x=>x.pilot===p.id&&x.ref===k)){const w0=Object.assign({},want[k]),old=w0.leg&&leg.has(w0.leg);delete w0.leg;S.tx.push(Object.assign({id:uid('X'),pilot:p.id,ref:k,ts:Date.now()},w0));if(!silent&&!old)notify(p.id,t('Has obtenido: ','Earned: ')+want[k].why+' (+'+want[k].pts+' '+t('puntos','points')+')'+(/^(tour|ev|ch):(?!lg-)/.test(k)?t(' · Certificado disponible en Descargas','  · Certificate available in Downloads'):''))}})})}
