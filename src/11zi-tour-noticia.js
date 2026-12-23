/* ----- Noticias automáticas de tours: una al ABRIR (el día de inicio, nunca antes) y otra al CERRAR (al acabar el último día).
   Las publica el primer miembro del staff con permiso de Noticias que tenga la web abierta pasado ese momento (no hay servidor que lo haga solo).
   Marcas dentro del propio tour (sin cambios de esquema): pend=1 → noticia de apertura pendiente; cl=1 → cierre armado, cl=2 → noticia de cierre ya publicada.
   Cada noticia lleva `auto` ('tour:ID' apertura, 'tourend:ID:FIN' cierre) y un id fijo para que no se dupliquen. El aviso a Discord lo hace el disparador de noticias (migración 022) ----- */
const dRangeEs=(a,b)=>{const f=ts=>fd(ts);return a&&b?'del '+f(a)+' al '+f(b):a?'desde el '+f(a):b?'hasta el '+f(b):''};
const dRangeEn=(a,b)=>{const f=ts=>fd(ts);return a&&b?f(a)+' → '+f(b):a?'from '+f(a):b?'until '+f(b):''};
async function tourBn(x){let bn=bnOk(x.banner)?x.banner:'';if(!bn){const c=await bnCanvas(tourBnO(x));if(c){const b=await bnBlob(c);if(b)bn=await bnStore(b)}}return bn}
const tourPush=(mk,n,es,en,bn)=>{if((S.news||[]).some(q=>q.auto===mk))return false;S.news.push({id:'n-'+hs(mk),ts:Date.now(),n,b:es+'\n\n'+en,aud:'public',rel:0,banner:bn||undefined,auto:mk});aud('Publicó noticia',n+' (automática)');return true};
async function tourOpenNews(x){
  const per=x.type==='permanent'||(!x.from&&!x.to)?'':dRangeEs(x.from,x.to),per_en=x.type==='permanent'||(!x.from&&!x.to)?'':dRangeEn(x.from,x.to),
    ac=x.ac?acReqLab(x.ac):'',n=x.stages.length;
  const es='Ya está abierto el tour «'+x.n+'»: '+n+(n===1?' etapa':' etapas')+(per?' · '+per:'')+(ac?' · '+ac:'')+'. Inscríbete desde tu portal › Tours: +'+x.pts+' puntos y +'+x.xp+' XP al completarlo.',
    en='The tour “'+x.n+'” is now open: '+n+(n===1?' stage':' stages')+(per_en?' · '+per_en:'')+(ac?' · '+ac:'')+'. Enrol from your portal › Tours: +'+x.pts+' points and +'+x.xp+' XP when you complete it.';
  tourPush('tour:'+x.id,'Nuevo tour: '+x.n,es,en,await tourBn(x));
}
async function tourCloseNews(x){
  const es='El tour «'+x.n+'» ha finalizado'+(x.to?' (cerró el '+fd(x.to)+')':'')+'. Consulta en tu portal › Tours los que siguen abiertos.',
    en='The tour “'+x.n+'” has ended'+(x.to?' (closed on '+fd(x.to)+')':'')+'. Check your portal › Tours for the ones still open.';
  tourPush('tourend:'+x.id+':'+x.to,'Tour cerrado: '+x.n,es,en,await tourBn(x));
}
let _tnBusy=0;
async function tourSweep(){
  if(_tnBusy||!S.session||typeof can!=='function'||!can('noticias'))return;_tnBusy=1;
  try{
    const now=Date.now();let ch=0;
    for(const x of (S.tours||[])){
      if(x.pend&&(!x.from||x.from<=now)){await tourOpenNews(x);delete x.pend;ch=1}
      if(x.type!=='permanent'&&x.to){
        if(x.cl===undefined&&x.to>now){x.cl=1;ch=1}
        else if(x.cl===2&&x.to>now){x.cl=1;ch=1}   /* tour reabierto con otra fecha de fin */
        else if(x.cl===1&&x.to<=now){await tourCloseNews(x);x.cl=2;ch=1}
      }
    }
    if(ch){save();if(typeof render==='function')render()}
  }catch(e){}
  _tnBusy=0;
}
/* al guardar un tour: si es nuevo queda con la apertura pendiente; si se edita, conserva sus marcas (el guardado reconstruye el objeto) */
(function(){const old=F.tb;F.tb=function(d,f){const ids=new Set((S.tours||[]).map(x=>x.id)),D=ui.tb,prev=D&&D.id?(S.tours||[]).find(x=>x.id===D.id):null,pf=prev?{pend:prev.pend,cl:prev.cl}:null,r=old.apply(this,arguments);
  const nw=(S.tours||[]).find(x=>!ids.has(x.id));
  if(nw){nw.pend=1;save()}else if(pf){const x=(S.tours||[]).find(q=>q.id===D.id);if(x){if(pf.pend)x.pend=1;if(pf.cl!==undefined)x.cl=pf.cl}}
  setTimeout(tourSweep,300);return r}})();
setInterval(()=>{if(!document.hidden)tourSweep()},60000);setTimeout(tourSweep,6000);
