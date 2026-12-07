/* Fecha de nacimiento (dato privado) y felicitación de cumpleaños de NEXORA AIR */
const BD_MIN_AGE=16;
const bdMax=()=>{const d=new Date();d.setFullYear(d.getFullYear()-BD_MIN_AGE);return d.toISOString().slice(0,10)};
function bdOk(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v||''))return false;const d=new Date(v+'T00:00:00Z');if(isNaN(d)||d.toISOString().slice(0,10)!==v)return false;return v>='1900-01-01'&&v<=bdMax()}
const bdFmt=v=>v?v.split('-').reverse().join('/'):'';
/* ¿cumple años hoy? (el 29 de febrero se celebra el 28 en los años no bisiestos) */
function bdMD(v,now){now=now||new Date();const [y,m,d]=v.split('-').map(Number),Y=now.getFullYear();let dd=d;if(m===2&&d===29&&!(Y%4===0&&(Y%100!==0||Y%400===0)))dd=28;return{m,d:dd}}
function bdDays(v,now){now=now||new Date();const b=bdMD(v,now),t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());let n=new Date(now.getFullYear(),b.m-1,b.d);if(n<t0)n=new Date(now.getFullYear()+1,b.m-1,b.d);return Math.round((n-t0)/864e5)}
/* días desde el último cumpleaños (0 = hoy) y año de ese cumpleaños; la felicitación se guarda hasta que el piloto abre la web (máx. BD_KEEP días) */
const BD_KEEP=30;
function bdSince(v,now){now=now||new Date();const b=bdMD(v,now),t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());let d=new Date(now.getFullYear(),b.m-1,b.d);if(d>t0)d=new Date(now.getFullYear()-1,b.m-1,b.d);return{n:Math.round((t0-d)/864e5),y:d.getFullYear(),d}}
const bdOk0=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'');
/* Pantalla obligatoria: sin fecha de nacimiento no se sigue usando el portal */
function bdGate(){try{
  const p=S.session&&typeof me==='function'?me():null;if(!p||(CL.on&&!CL.loaded))return;
  const h=location.hash.replace('#','');if(!/^(p-|portal|s-)/.test(h))return;
  const m=document.getElementById('modal');if(!m)return;
  if(!bdOk0(p.born)){if(m.querySelector('#bday-born'))return;
    m.innerHTML=`<div class="bg"><div class="modal" role="dialog" aria-modal="true"><header><h2>🎂 ${t('Completa tu perfil','Complete your profile')}</h2></header><form data-f="bday" class="form pad"><p class="full">${t('Necesitamos tu fecha de nacimiento para poder felicitarte el día de tu cumpleaños de parte de NEXORA AIR.','We need your date of birth so NEXORA AIR can congratulate you on your birthday.')}</p>${fld('bday','born',t('Fecha de nacimiento','Date of birth'),'date',`required min="1900-01-01" max="${bdMax()}"`,'')}<p class="full muted" style="font-size:.85em">${t('Es un dato privado: solo lo ve el staff autorizado y no se muestra en la web pública. Hay que tener '+BD_MIN_AGE+' años o más.','This is private data: only authorised staff can see it and it is not shown on the public site. You must be '+BD_MIN_AGE+' or older.')}</p><div class="full err" id="bday-err" hidden></div><div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" type="submit">${t('Guardar','Save')}</button><button class="btn ghost" type="button" data-a="logout">${t('Cerrar sesión','Log out')}</button></div></form></div></div>`;return}
  /* felicitación: una vez al año por dispositivo */
  const bs=bdOk0(p.born)?bdSince(p.born):null;if(bs&&bs.n<=BD_KEEP&&!m.innerHTML.trim()){const Y=bs.y,k='nx-bd-'+p.id;let seen='';try{seen=localStorage.getItem(k)}catch(e){}if(String(seen)===String(Y))return;
    const nm=esc(String(p.name||'').split(' ')[0]||p.id);
    m.innerHTML=`<div class="bg" data-a="bdx"><div class="modal bday" role="dialog" aria-modal="true"><div class="pad stack" style="text-align:center;padding:28px 24px"><div class="bd-cake">🎂</div><h2 style="margin:0">${t('¡Feliz cumpleaños, ','Happy birthday, ')}${nm}!</h2>${bs.n?`<p class="muted" style="margin:0">${t('Fue el '+bdFmt(p.born).slice(0,5)+': te lo hemos guardado hasta que volvieras a la web.','It was on '+bdFmt(p.born).slice(0,5)+': we kept it for you until you came back.')}</p>`:''}<p>${t('Todo el equipo de NEXORA AIR te desea un día fantástico. Gracias por volar con nosotros y por hacer crecer esta aerolínea.','The whole NEXORA AIR team wishes you a fantastic day. Thank you for flying with us and helping this airline grow.')}</p><p class="muted">${t('¡Que tengas cielos despejados y viento de cola todo el año! ✈','Clear skies and tailwinds all year! ✈')}</p><p class="mono" style="color:var(--lime)">— NEXORA AIR</p><div><button class="btn pri" data-a="bdx">${t('¡Gracias!','Thank you!')}</button></div></div></div></div>`}
}catch(e){}}
A.bdx=()=>{const p=me();try{localStorage.setItem('nx-bd-'+p.id,String(bdSince(p.born).y))}catch(e){}modal()};
F.bday=d=>{const v=(d.get('born')||'').trim();if(!bdOk(v))return err('bday-err',t('Indica una fecha válida (debes tener '+BD_MIN_AGE+' años o más).','Enter a valid date (you must be '+BD_MIN_AGE+' or older).'));
  me().born=v;save();modal();toast(t('Fecha de nacimiento guardada.','Date of birth saved.'));render()};
/* panel del staff: cumpleaños de hoy y de los próximos 7 días */
function bdCard(){if(!can('pilotos'))return '';const L=S.pilots.filter(p=>p.status==='Active'&&bdOk0(p.born)).map(p=>({p,n:bdDays(p.born)})).filter(x=>x.n<=7).sort((a,b)=>a.n-b.n);if(!L.length)return '';
  return card('🎂 '+t('Cumpleaños','Birthdays'),`<div class="list">${L.map(x=>`<div><span>${esc(x.p.name||x.p.id)} <span class="muted mono">${esc(x.p.id)}</span></span><span>${x.n===0?pill(t('Hoy','Today'),'good'):x.n===1?pill(t('Mañana','Tomorrow'),'warn'):'<span class="muted">'+t('en '+x.n+' días','in '+x.n+' days')+'</span>'} <span class="mono muted">${bdFmt(x.p.born).slice(0,5)}</span></span></div>`).join('')}</div>`)}
