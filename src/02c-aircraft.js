/* ===== Catálogo de tipos de aeronave (designadores OACI, Doc 8643) =====
   [OACI, fabricante, modelo, alcance típico (nm), crucero (kt), asientos típicos]. Valores orientativos: el staff puede ajustarlos al añadir el modelo a mano. */
const ACAT=[
['A318','Airbus','A318',3100,440,107],['A319','Airbus','A319',3700,440,124],['A320','Airbus','A320ceo',3300,440,150],['A321','Airbus','A321ceo',3200,440,185],
['A19N','Airbus','A319neo',3750,440,140],['A20N','Airbus','A320neo',3300,440,180],['A21N','Airbus','A321neo',3800,440,220],
['BCS1','Airbus','A220-100',3400,447,120],['BCS3','Airbus','A220-300',3350,447,145],
['A306','Airbus','A300-600',4000,450,266],['A310','Airbus','A310',4800,450,220],
['A332','Airbus','A330-200',7250,470,250],['A333','Airbus','A330-300',6350,470,277],['A338','Airbus','A330-800',8150,470,257],['A339','Airbus','A330-900',7200,470,287],
['A342','Airbus','A340-200',7800,470,261],['A343','Airbus','A340-300',6700,470,295],['A345','Airbus','A340-500',9000,470,313],['A346','Airbus','A340-600',7500,470,380],
['A359','Airbus','A350-900',8100,488,315],['A35K','Airbus','A350-1000',8700,488,366],['A388','Airbus','A380-800',8000,490,525],
['B712','Boeing','717-200',2060,430,106],['B733','Boeing','737-300',2255,430,140],['B734','Boeing','737-400',2060,430,150],['B735','Boeing','737-500',2400,430,120],
['B736','Boeing','737-600',3200,440,110],['B737','Boeing','737-700',3010,440,128],['B738','Boeing','737-800',2900,435,189],['B739','Boeing','737-900',2900,440,180],
['B37M','Boeing','737 MAX 7',3850,440,138],['B38M','Boeing','737 MAX 8',3550,440,178],['B39M','Boeing','737 MAX 9',3550,440,193],['B3XM','Boeing','737 MAX 10',3100,440,204],
['B752','Boeing','757-200',3900,450,200],['B753','Boeing','757-300',3400,450,243],
['B762','Boeing','767-200',6600,460,214],['B763','Boeing','767-300',5990,470,250],['B764','Boeing','767-400',5625,470,245],
['B772','Boeing','777-200',7065,490,305],['B77L','Boeing','777-200LR',8555,490,301],['B773','Boeing','777-300',6030,490,368],['B77W','Boeing','777-300ER',7370,490,396],
['B788','Boeing','787-8',7305,488,242],['B789','Boeing','787-9',7000,490,296],['B78X','Boeing','787-10',6430,488,330],
['B744','Boeing','747-400',7260,490,416],['B748','Boeing','747-8',7730,490,410],
['E135','Embraer','ERJ-135',1750,410,37],['E145','Embraer','ERJ-145',1550,410,50],
['E170','Embraer','E170',2150,430,72],['E75S','Embraer','E175',2200,430,78],['E75L','Embraer','E175 (long wing)',2200,430,78],['E190','Embraer','E190',2450,430,100],['E195','Embraer','E195',2300,420,124],
['E290','Embraer','E190-E2',2800,440,106],['E295','Embraer','E195-E2',2600,440,132],
['AT43','ATR','ATR 42-300',700,265,48],['AT45','ATR','ATR 42-500',700,300,48],['AT72','ATR','ATR 72-500',800,275,70],['AT76','ATR','ATR 72-600',900,275,70],
['CRJ2','Bombardier','CRJ-200',1700,430,50],['CRJ7','Bombardier','CRJ-700',1550,430,70],['CRJ9','Bombardier','CRJ-900',1550,440,90],['CRJX','Bombardier','CRJ-1000',1650,440,100],
['DH8C','De Havilland Canada','Dash 8-300',800,285,50],['DH8D','De Havilland Canada','Dash 8 Q400',1100,360,78],
['F100','Fokker','100',1700,430,100],['MD11','McDonnell Douglas','MD-11',6800,480,293],['MD82','McDonnell Douglas','MD-82',2050,430,150],['MD83','McDonnell Douglas','MD-83',2900,430,150],['MD88','McDonnell Douglas','MD-88',2050,430,150],
['SF34','Saab','340',900,280,34],['SB20','Saab','2000',1300,360,50],['RJ85','BAe','Avro RJ85',1650,390,92],['SU95','Sukhoi','Superjet 100',2500,440,98],
['C208','Cessna','208 Caravan',1070,175,9],['PC12','Pilatus','PC-12',1800,270,9],['B350','Beechcraft','King Air 350',1800,300,9],['DHC6','De Havilland Canada','DHC-6 Twin Otter',770,150,19]
];
/* los modelos añadidos por el staff (S.types) se incorporan a TYPES, que usa todo el resto de la web */
const TYPES0=JSON.parse(JSON.stringify(TYPES));
/* TYPES = modelos base + cambios del staff (S.types): una entrada ajusta o añade un modelo; {k,del:true} quita uno base */
function rebuildTypes(){Object.keys(TYPES).forEach(k=>delete TYPES[k]);Object.keys(TYPES0).forEach(k=>TYPES[k]=Object.assign({},TYPES0[k]));
  (S.types||[]).forEach(x=>{if(!x||!x.k)return;if(x.del)delete TYPES[x.k];else TYPES[x.k]={mf:x.mf,n:x.n,r:+x.r||0,v:+x.v||0,seats:+x.seats||0}});
  /* quien no ha iniciado sesión no recibe los modelos del staff (S.types): los modelos de la flota que falten se completan con el catálogo OACI */
  const gone=new Set((S.types||[]).filter(x=>x&&x.del).map(x=>x.k));
  (S.fleet||[]).forEach(a=>{if(a&&a.type&&!TYPES[a.type]&&!gone.has(a.type)){const c=ACAT.find(x=>x[0]===a.type);if(c)TYPES[a.type]={mf:c[1],n:c[2],r:c[3],v:c[4],seats:c[5]}}})}
