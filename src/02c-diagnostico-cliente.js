/* ===== Diagnóstico: la web avisa a la base de datos de lo que le falla (migración 059) =====
   Errores de la página, promesas rechazadas, imágenes/scripts que no cargan y guardados o consultas rechazados. Solo se envía el texto técnico del error,
   la pantalla (sin parámetros), el código de piloto si hay sesión y el navegador resumido. Admin lo ve en Staff › Administración › Diagnóstico y herramientas › Errores. */
const DG={q:[],seen:new Set(),n:0,busy:false};
const dgRoute=()=>{try{return (location.pathname+(location.hash||'').split('?')[0]).slice(0,120)}catch(e){return ''}};
function dg(kind,msg,src){try{msg=String(msg==null?'':msg).replace(/\s+/g,' ').trim().slice(0,400);if(!msg||/^script error\.?$/i.test(msg)||/ResizeObserver loop/i.test(msg))return;
  const k=kind+'|'+msg+'|'+(src||'');if(DG.seen.has(k)||DG.n>=40)return;DG.seen.add(k);DG.n++;DG.q.push([kind,msg,String(src||'').slice(0,300),dgRoute()]);dgFlush()}catch(e){}}
async function dgFlush(){if(DG.busy||!DG.q.length)return;if(typeof CL==='undefined'||!CL.on||!CL.sb)return;DG.busy=true;
  try{const ua=(navigator.userAgent||'').replace(/^Mozilla\/5\.0 /,'').slice(0,160),pid=(typeof S!=='undefined'&&S.session&&S.session.id)||'';
    while(DG.q.length){const z=DG.q.shift(),r=await CL.sb.rpc('nx_diag_report',{p_kind:z[0],p_msg:z[1],p_src:z[2],p_route:z[3],p_pilot:pid,p_ua:ua});if(r.error){DG.q.length=0;break}}}catch(e){}
  DG.busy=false}
try{
  window.addEventListener('error',ev=>{try{const el=ev.target;
    if(el&&el!==window&&el.tagName){   /* recurso que no carga */
      const u=el.currentSrc||el.src||el.href||'';if(!u||/^data:|^blob:/i.test(u)||!/^(IMG|SCRIPT|LINK|SOURCE)$/.test(el.tagName))return;
      if(navigator.onLine===false)return;dg('recurso','No carga '+el.tagName.toLowerCase()+': '+u.slice(0,300),'recurso');return}
    const f=ev.filename||'';if(f&&f.indexOf(location.origin)!==0)return;   /* errores de extensiones del navegador u otros orígenes */
    dg('web',ev.message||(ev.error&&ev.error.message),f?(f.split('/').pop()+':'+ev.lineno):'')}catch(e){}},true);
  window.addEventListener('unhandledrejection',ev=>{try{const r=ev.reason;dg('promesa',(r&&r.message)||String(r),'')}catch(e){}});
  setInterval(dgFlush,10000)}catch(e){}
