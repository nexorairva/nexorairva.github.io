/* ----- Al crear un tour se publica solo una noticia pública (con su banner). El aviso a Discord lo hace el disparador de noticias (migración 022) ----- */
async function tourNews(x){
  try{
    if(!can('noticias')||(S.news||[]).some(n=>n.auto==='tour:'+x.id))return;   /* la noticia solo la puede publicar quien tiene permiso de Noticias; si no, fallaría el guardado */
    let bn=bnOk(x.banner)?x.banner:'';
    if(!bn){const c=await bnCanvas(tourBnO(x));if(c){const b=await bnBlob(c);if(b)bn=await bnStore(b)}}
    const per=x.type==='permanent'||(!x.from&&!x.to)?'':dRangeEs(x.from,x.to),per_en=x.type==='permanent'||(!x.from&&!x.to)?'':dRangeEn(x.from,x.to),
      ac=x.ac?acReqLab(x.ac):'',n=x.stages.length;
    const es='Ya está abierto el tour «'+x.n+'»: '+n+(n===1?' etapa':' etapas')+(per?' · '+per:'')+(ac?' · '+ac:'')+'. Inscríbete desde tu portal › Tours: +'+x.pts+' puntos y +'+x.xp+' XP al completarlo.',
      en='The tour “'+x.n+'” is now open: '+n+(n===1?' stage':' stages')+(per_en?' · '+per_en:'')+(ac?' · '+ac:'')+'. Enrol from your portal › Tours: +'+x.pts+' points and +'+x.xp+' XP when you complete it.';
    S.news.push({id:uid('n'),ts:Date.now(),n:'Nuevo tour: '+x.n,b:es+'\n\n'+en,aud:'public',rel:0,banner:bn||undefined,auto:'tour:'+x.id});
    aud('Publicó noticia',(S.news[S.news.length-1]).n+' (automática)');save();if(typeof render==='function')render();
  }catch(e){}
}
const dRangeEs=(a,b)=>{const f=ts=>fd(ts);return a&&b?'del '+f(a)+' al '+f(b):a?'desde el '+f(a):b?'hasta el '+f(b):''};
const dRangeEn=(a,b)=>{const f=ts=>fd(ts);return a&&b?f(a)+' → '+f(b):a?'from '+f(a):b?'until '+f(b):''};
(function(){const old=F.tb;F.tb=function(d,f){const ids=new Set((S.tours||[]).map(x=>x.id)),r=old.apply(this,arguments);const nw=(S.tours||[]).find(x=>!ids.has(x.id));if(nw)tourNews(nw);return r}})();
