/* ===== Mensajería interna: buzón con conversaciones, avisos masivos del staff, imagen, bloqueo y denuncia =====
   Nube: funciones nx_msg_* de Supabase (migración 027). Demo: todo en S.mbd (localStorage). Misma API en ambos modos. */
const MB={th:[],unread:0,blocks:[],msgs:[],mine:null,rep:[],sig:''};
const MB_ERR={blocked:['Este piloto no acepta mensajes tuyos.','This pilot does not accept messages from you.'],you_blocked:['Has bloqueado a este piloto: desbloquéalo para escribirle.','You blocked this pilot: unblock them to write.'],rate:['Vas muy rápido: espera un minuto.','Slow down: wait a minute.'],empty:['Escribe un mensaje o adjunta una imagen.','Write a message or attach an image.'],too_long:['Máximo 2000 caracteres.','Maximum 2000 characters.'],bad_image:['Imagen no válida o demasiado pesada.','Invalid or too large image.'],no_recipient:['Elige al menos un destinatario activo.','Choose at least one active recipient.'],too_many:['Máximo 12 destinatarios por mensaje.','Maximum 12 recipients per message.'],read_only:['Este aviso es solo de lectura.','This notice is read-only.'],no_perm:['No tienes permiso para esto.','You do not have permission.'],no_session:['Inicia sesión de nuevo.','Sign in again.'],no_thread:['Conversación no encontrada.','Conversation not found.']};
const mbErr=e=>{const raw=String((e&&e.message)||e||'');
  if(/nx_msg_delete|schema cache|does not exist|PGRST202|404/i.test(raw)&&/delete|nx_msg_delete/i.test(raw))return t('El servidor aún no tiene activado el borrado de mensajes: falta ejecutar la migración 031 en Supabase.','The server does not have message deletion enabled yet: migration 031 must be run in Supabase.');
  if(/nx_msg_leave/i.test(raw)&&/schema cache|does not exist|PGRST202|404/i.test(raw))return t('El servidor aún no tiene activado eliminar conversaciones: falta ejecutar la migración 068 en Supabase.','The server does not have conversation deletion enabled yet: migration 068 must be run in Supabase.');
  if(/no_msg/.test(raw))return t('No se puede eliminar: el mensaje no existe, ya estaba eliminado o no es tuyo.','Cannot delete: the message does not exist, was already deleted or is not yours.');
  const k=String((e&&e.message)||e||'').match(/(blocked|you_blocked|rate|empty|too_long|bad_image|no_recipient|too_many|read_only|no_perm|no_session|no_thread)/);return k?t(MB_ERR[k[1]][0],MB_ERR[k[1]][1]):t('No se pudo completar la acción.','Could not complete the action.')};
const mbCloud=()=>!!(CL.on&&CL.sb&&CL.uid);
const mbOk=()=>{const p=me();return !!p&&(p.status==='Active'||(!mbCloud()&&isStaff(p)))};
const mbImgOk=u=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u||'');
const mbName=c=>{const p=S.pilots.find(x=>x.id===c);return p?p.name:c};
const mbTime=ts=>{const n=Date.now();return new Date(ts).toISOString().slice(0,10)===new Date(n).toISOString().slice(0,10)?fz(ts):fd(ts)};
const mbClean=(b,i)=>{if(!String(b||'').trim()&&!i)throw new Error('empty');if(String(b||'').length>2000)throw new Error('too_long');if(i&&(!mbImgOk(i)||i.length>420000))throw new Error('bad_image')};
const mbD=()=>S.mbd||(S.mbd={th:[],blocks:{},rep:[]});
const mbRpc=async(fn,a)=>{const r=await CL.sb.rpc(fn,a||{});if(r.error)throw new Error(r.error.message||'error');return r.data};
/* ---- API (nube o demo) ---- */
const MBX={
 async inbox(arch){
  if(mbCloud())return((await mbRpc('nx_msg_inbox',{p_archived:!!arch}))||[]).filter(x=>x.last);
  const me0=me().id;return mbD().th.filter(x=>x.m[me0]&&!!x.m[me0].arch===!!arch).sort((a,b)=>b.last_at-a.last_at).map(x=>{const l=x.msgs[x.msgs.length-1];
   return{id:x.id,subject:x.subject,kind:x.kind,last_at:x.last_at,by:x.by===me0,members:Object.keys(x.m).map(c=>({code:c,name:mbName(c)})),last:l?{code:l.code,body:l.body.slice(0,140),img:!!l.img,ts:l.ts,del:!!l.del}:null,unread:x.msgs.filter(g=>!g.del&&g.ts>x.m[me0].read&&g.code!==me0).length}})},
 async thread(id){
  if(mbCloud())return await mbRpc('nx_msg_thread',{p_id:id})||[];
  const x=mbD().th.find(z=>z.id===id),c=me().id;if(!x||!x.m[c])return[];x.m[c].read=Date.now();save();return x.msgs.slice(-300)},
 async unread(){
  if(mbCloud()){const n=await mbRpc('nx_msg_unread');return +n||0}
  const c=me().id;return mbD().th.reduce((a,x)=>a+(x.m[c]&&!x.m[c].arch?x.msgs.filter(g=>!g.del&&g.ts>x.m[c].read&&g.code!==c).length:0),0)},
 async send(to,subject,body,img){
  if(mbCloud())return await mbRpc('nx_msg_send',{p_to:to,p_subject:subject||'',p_body:body||'',p_img:img||''});
  mbClean(body,img);const c=me().id,st=isStaff(me()),d=mbD(),now=Date.now();
  const rc=[...new Set(to)].filter(x=>x!==c&&S.pilots.some(p=>p.id===x&&p.status==='Active'));if(!rc.length)throw new Error('no_recipient');if(rc.length>12)throw new Error('too_many');
  if(d.th.reduce((a,x)=>a+x.msgs.filter(g=>g.code===c&&g.ts>now-60000).length,0)>=15)throw new Error('rate');
  if(!st){if(rc.some(r=>(d.blocks[r]||[]).includes(c)))throw new Error('blocked');if(rc.some(r=>(d.blocks[c]||[]).includes(r)))throw new Error('you_blocked')}
  let th=rc.length===1?d.th.find(x=>x.kind==='dm'&&Object.keys(x.m).length===2&&x.m[c]&&x.m[rc[0]]):null;
  if(!th){th={id:uid('T'),subject:String(subject||'').slice(0,120),kind:rc.length===1?'dm':'group',by:c,last_at:now,m:{},msgs:[]};th.m[c]={read:now,arch:false};rc.forEach(r=>th.m[r]={read:0,arch:false});d.th.push(th)}
  else Object.keys(th.m).forEach(k=>th.m[k].arch=false);
  th.msgs.push({id:uid('M'),code:c,body:String(body||'').trim(),img:img||'',ts:now});th.last_at=now;th.m[c].read=now;save();return th.id},
 async reply(id,body,img){
  if(mbCloud())return void await mbRpc('nx_msg_reply',{p_id:id,p_body:body||'',p_img:img||''});
  mbClean(body,img);const c=me().id,d=mbD(),th=d.th.find(x=>x.id===id),now=Date.now();if(!th||!th.m[c])throw new Error('no_thread');
  if(th.kind==='broadcast'&&th.by!==c&&!isStaff(me()))throw new Error('read_only');
  if(d.th.reduce((a,x)=>a+x.msgs.filter(g=>g.code===c&&g.ts>now-60000).length,0)>=15)throw new Error('rate');
  if(!isStaff(me())&&th.kind==='dm'&&Object.keys(th.m).some(k=>k!==c&&(d.blocks[k]||[]).includes(c)))throw new Error('blocked');
  th.msgs.push({id:uid('M'),code:c,body:String(body||'').trim(),img:img||'',ts:now});th.last_at=now;th.m[c].read=now;Object.keys(th.m).forEach(k=>{if(k!==c)th.m[k].arch=false});save()},
 async broadcast(scope,val,subject,body,img){
  if(mbCloud())return await mbRpc('nx_msg_broadcast',{p_scope:scope,p_val:val||'',p_subject:subject||'',p_body:body||'',p_img:img||''});
  if(!can('noticias'))throw new Error('no_perm');mbClean(body,img);const c=me().id,now=Date.now();
  const rc=S.pilots.filter(p=>p.status==='Active'&&p.id!==c&&!p.sys&&(scope==='all'||(scope==='hub'&&p.hub===val)||(scope==='staff'&&isStaff(p)))).map(p=>p.id);if(!rc.length)throw new Error('no_recipient');
  const th={id:uid('T'),subject:String(subject||'').trim().slice(0,120)||'Aviso del staff',kind:'broadcast',by:c,last_at:now,m:{},msgs:[{id:uid('M'),code:c,body:String(body||'').trim(),img:img||'',ts:now}]};th.m[c]={read:now,arch:false};rc.forEach(r=>th.m[r]={read:0,arch:false});mbD().th.push(th);save();return rc.length},
 async del(id){if(mbCloud())return void await mbRpc('nx_msg_delete',{p_id:id});const c=me().id;for(const th of mbD().th){const g=th.msgs.find(z=>z.id===id);if(g){if(g.code!==c)throw new Error('no_msg');th.msgs=th.msgs.filter(z=>z.id!==id);if(!th.msgs.length)mbD().th=mbD().th.filter(z=>z!==th);save();return}}throw new Error('no_msg')},
 async leave(id){if(mbCloud())return void await mbRpc('nx_msg_leave',{p_id:id});const d=mbD(),x=d.th.find(z=>z.id===id);if(!x||!x.m[me().id])throw new Error('no_thread');delete x.m[me().id];if(!Object.keys(x.m).length)d.th=d.th.filter(z=>z!==x);save()},
 async archive(id,on){if(mbCloud())return void await mbRpc('nx_msg_archive',{p_id:id,p_on:!!on});const x=mbD().th.find(z=>z.id===id);if(x&&x.m[me().id]){x.m[me().id].arch=!!on;save()}},
 async block(code,on){if(mbCloud())return void await mbRpc('nx_msg_block',{p_code:code,p_on:!!on});const p=S.pilots.find(x=>x.id===code);if(!p||isStaff(p)||code===me().id)return;const b=mbD().blocks,c=me().id;b[c]=(b[c]||[]).filter(x=>x!==code);if(on)b[c].push(code);save()},
 async blocks(){if(mbCloud())return await mbRpc('nx_msg_blocks')||[];return mbD().blocks[me().id]||[]},
 async report(msgId,reason){
  if(mbCloud())return void await mbRpc('nx_msg_report',{p_msg:msgId,p_reason:reason||''});
  const th=mbD().th.find(x=>x.m[me().id]&&x.msgs.some(g=>g.id===msgId));if(!th)throw new Error('no_thread');const g=th.msgs.find(z=>z.id===msgId);
  mbD().rep.push({id:uid('R'),msg_id:msgId,thread_id:th.id,reporter_code:me().id,reported_code:g.code,reason:String(reason||'').slice(0,300),excerpt:g.body.slice(0,300),ts:Date.now(),resolved:false});
  notifyStaff('soporte','Mensaje denunciado: '+me().id+' denuncia a '+g.code+'. Revisa Mensajes → Moderación.','Reported message: '+me().id+' reports '+g.code+'. See Messages → Moderation.','p-mensajes');save()},
 async reports(){if(mbCloud())return await mbRpc('nx_msg_reports')||[];return can('soporte')?mbD().rep.slice().sort((a,b)=>b.ts-a.ts):[]},
 async resolve(id){if(mbCloud())return void await mbRpc('nx_msg_resolve',{p_id:id});const r=mbD().rep.find(x=>x.id===id);if(r&&can('soporte')){r.resolved=true;save()}},
 async threadMod(id){if(mbCloud())return await mbRpc('nx_msg_thread_mod',{p_id:id})||[];if(!can('soporte'))return[];const x=mbD().th.find(z=>z.id===id);return x?x.msgs.slice(-100):[]}
};
/* ---- estado de interfaz ---- */
const mbU=()=>ui.mb||(ui.mb={tab:'in',sel:'',nw:null,rep:'',rsn:'spam',img:'',draft:'',mod:'',modMsgs:null});
const mbPoll=async()=>{if(!me()||!mbOk()||document.hidden)return;if(Date.now()-(CL.act||Date.now())>600000&&Date.now()-(MB.tp||0)<120000)return;MB.tp=Date.now();   /* sin actividad 10 min: cada 2 min en vez de 20 s */try{const n=await MBX.unread();if(n!==MB.unread){const up=n>MB.unread&&MB.seen;MB.unread=n;render0nav();if(up&&location.hash!=='#p-mensajes')toast(t('✉ Tienes un mensaje nuevo','✉ You have a new message'))}MB.seen=1
  if(location.hash==='#p-mensajes'&&!mbU().rep){const a=document.activeElement;if(!(a&&/TEXTAREA|INPUT|SELECT/.test(a.tagName)))await mbRefresh(true)}}catch(e){}};
/* botón de mensajes en la barra superior (visible, con contador) */
function mbTopBtn(){if(!mbOk())return '';const n=MB.unread|0;return `<a class="btn sm tb${n?' alert':''}" id="mbtop" href="#p-mensajes" title="${t('Mensajes','Messages')}"><span class="ti">✉</span>${n?`<span class="tcn">${n>99?'99+':n}</span>`:''}</a>`}
function mbTabT(){const n=(MB.unread|0)+(typeof S!=='undefined'&&me()?S.notes.filter(x=>x.to===me().id&&!x.read).length:0);const b=document.title.replace(/^\(\d+\+?\)\s*/,'');document.title=(n?'('+n+') ':'')+b}
function render0nav(){const tb=document.getElementById('mbtop');if(tb){const n=MB.unread|0;tb.classList.toggle('alert',n>0);let c=tb.querySelector('.tcn');if(n>0){if(!c){c=document.createElement('span');c.className='tcn';tb.appendChild(c)}c.textContent=n>99?'99+':n}else if(c)c.remove()}mbTabT();document.querySelectorAll('nav a[href="#p-mensajes"]').forEach(a=>{let b=a.querySelector('.nbdg');if(MB.unread>0){if(!b){b=document.createElement('span');b.className='nbdg';a.appendChild(b)}b.textContent=MB.unread>99?'99+':MB.unread}else if(b)b.remove()})}
setInterval(mbPoll,20000);setTimeout(mbPoll,2500);
async function mbRefresh(soft){const u=mbU();try{MB.th=await MBX.inbox(u.tab==='arch');MB.blocks=await MBX.blocks()}catch(e){if(!soft)toast(mbErr(e))}
  MB.unread=await MBX.unread().catch(()=>MB.unread);mbPaintList();render0nav();if(u.sel&&!u.nw)await mbLoadThread(u.sel,true);else mbPaintMain();if(can('soporte'))mbLoadMod()}
async function mbLoadThread(id,keep){const u=mbU();try{const m=await MBX.thread(id);MB.msgs=m;const sig=m.length+':'+(m[m.length-1]?m[m.length-1].id:'')+':'+m.filter(g=>g.del).length;const ch=sig!==MB.sig||!keep;MB.sig=sig;
  if(!keep||u.sel!==id)u.sel=id;if(ch)mbPaintMain();else mbPaintHead();const x=MB.th.find(z=>z.id===id);if(x&&x.unread){x.unread=0;mbPaintList()}MB.unread=await MBX.unread().catch(()=>MB.unread);render0nav()}catch(e){toast(mbErr(e))}}
/* ---- vistas ---- */
const mbTitle=x=>{const me0=me().id;if(x.kind==='dm'){const o=(x.members||[]).find(m=>m.code!==me0);return o?o.name:x.subject||t('Conversación','Conversation')}return x.subject||(x.kind==='broadcast'?t('Aviso del staff','Staff notice'):t('Grupo','Group'))};
const mbStaffPill=c=>isStaff(S.pilots.find(p=>p.id===c))?` <span class="pill acc">${t('Staff','Staff')}</span>`:'';
function mbListHtml(){const u=mbU();if(!MB.th.length)return`<p class="muted pad" style="margin:0">${u.tab==='arch'?t('No hay conversaciones archivadas.','No archived conversations.'):t('Todavía no tienes mensajes. Pulsa «Nuevo mensaje» para escribir a otro piloto o al staff.','No messages yet. Press “New message” to write to another pilot or to the staff.')}</p>`;
 return MB.th.map(x=>`<button class="mbi${x.id===u.sel&&!u.nw?' on':''}${x.unread?' un':''}" data-a="mbopen" data-id="${esc(x.id)}"><span class="mbi-t"><b>${esc(mbTitle(x))}</b>${x.kind==='broadcast'?` <span class="pill acc">${t('Aviso','Notice')}</span>`:x.kind==='group'?` <span class="pill">${t('Grupo','Group')}</span>`:''}<span class="muted mbi-d">${x.last?mbTime(x.last.ts):''}</span></span><span class="mbi-s muted">${x.kind==='dm'&&x.subject?esc(x.subject)+' · ':''}${x.last?(x.last.code===me().id?t('Tú: ','You: '):'')+(x.last.del?'🚫 '+t('Mensaje eliminado','Message deleted'):x.last.img&&!x.last.body?'📷 '+t('Imagen','Image'):esc(x.last.body)):''}</span>${x.unread?`<span class="nbdg">${x.unread}</span>`:''}</button>`).join('')}
function mbPaintList(){const e=document.getElementById('mb-list');if(e)e.innerHTML=mbListHtml()}
function mbBubble(g,th){const me0=me().id,mine=g.code===me0,u=mbU();
 if(g.del)return`<div class="mbm${mine?' me':''} mbm-del"><div class="mbm-h"><b>${mine?t('Tú','You'):esc(mbName(g.code))}</b> <span class="muted">${mbTime(g.ts)}</span></div><p class="muted"><i>🚫 ${t('Mensaje eliminado','Message deleted')}</i></p></div>`;
 return`<div class="mbm${mine?' me':''}"><div class="mbm-h"><b>${mine?t('Tú','You'):esc(mbName(g.code))}</b>${mine?'':mbStaffPill(g.code)} <span class="muted">${mbTime(g.ts)}</span>${mine?` <button class="mbm-d" data-a="mbdel" data-id="${esc(g.id)}" title="${t('Eliminar mensaje','Delete message')}">🗑 ${t('Eliminar','Delete')}</button>`:''}${mine?'':` <button class="mbm-r" data-a="mbrep" data-id="${esc(g.id)}" title="${t('Denunciar mensaje','Report message')}">⚑</button>`}</div>${g.body?`<p>${esc(g.body).replace(/\n/g,'<br>')}</p>`:''}${mbImgOk(g.img)?`<img class="mbm-i" src="${g.img}" alt="${t('Imagen adjunta','Attached image')}" loading="lazy">`:''}
  ${u.del===g.id?`<div class="mbm-rep"><span>${t('¿Eliminar este mensaje para todos? No se puede deshacer.','Delete this message for everyone? This cannot be undone.')}</span><button class="btn bad sm" data-a="mbdelok" data-id="${esc(g.id)}">${t('Eliminar','Delete')}</button><button class="btn ghost sm" data-a="mbdelx">${t('Cancelar','Cancel')}</button></div>`:''}
  ${u.rep===g.id?`<div class="mbm-rep"><label>${t('Motivo','Reason')}<select data-mbf="rsn">${[['spam','Spam'],['acoso',t('Acoso o insultos','Harassment or insults')],['inapropiado',t('Contenido inapropiado','Inappropriate content')],['otro',t('Otro','Other')]].map(o=>`<option value="${o[0]}" ${u.rsn===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label><button class="btn bad sm" data-a="mbrepsend" data-id="${esc(g.id)}">${t('Enviar denuncia','Send report')}</button><button class="btn ghost sm" data-a="mbrepx">${t('Cancelar','Cancel')}</button></div>`:''}</div>`}
function mbMsgsHtml(){return MB.msgs.length?MB.msgs.map(g=>mbBubble(g)).join(''):`<p class="muted">${t('Sin mensajes.','No messages.')}</p>`}
function mbHeadHtml(){const u=mbU(),x=MB.th.find(z=>z.id===u.sel);if(!x)return'';const me0=me().id,o=x.kind==='dm'?(x.members||[]).find(m=>m.code!==me0):null,blk=o&&MB.blocks.includes(o.code),op=o&&S.pilots.find(p=>p.id===o.code);
 return`<header class="mbh"><button class="btn ghost sm mb-back" data-a="mbback">‹ ${t('Volver','Back')}</button><div style="min-width:0"><h2>${esc(mbTitle(x))}${o?mbStaffPill(o.code):''}${x.kind==='broadcast'?` <span class="pill acc">${t('Aviso del staff','Staff notice')}</span>`:''}</h2><p class="muted" style="margin:0;font-size:.82rem">${x.subject&&x.kind==='dm'?esc(x.subject)+' · ':''}${x.kind!=='dm'?(x.members||[]).length+' '+t('participantes','participants')+' · ':''}${o?esc(o.code):''}</p></div><span class="mbh-a">${btn(u.tab==='arch'?t('Desarchivar','Unarchive'):t('Archivar','Archive'),'mbarch',x.id,'ghost sm')}${btn(t('Borrar conversación','Delete conversation'),'mbdth',x.id,'ghost sm')}${o&&op&&!isStaff(op)?btn(blk?t('Desbloquear','Unblock'):t('Bloquear','Block'),'mbblk',o.code,(blk?'ghost':'bad')+' sm'):''}</span></header>${u.dth===x.id?`<div class="mbm-rep" style="margin:8px 12px"><span>${t('¿Eliminar esta conversación? Dejarás de verla y no se puede deshacer. Las demás personas la conservan.','Delete this conversation? You will stop seeing it and this cannot be undone. Other people keep it.')}</span><button class="btn bad sm" data-a="mbdthok" data-id="${esc(x.id)}">${t('Eliminar conversación','Delete conversation')}</button><button class="btn ghost sm" data-a="mbdth" data-id="${esc(x.id)}">${t('Cancelar','Cancel')}</button></div>`:''}`}
function mbPaintHead(){const e=document.getElementById('mb-head');if(e)e.innerHTML=mbHeadHtml()}
function mbComposer(){const u=mbU(),x=MB.th.find(z=>z.id===u.sel);if(!x)return'';const ro=x.kind==='broadcast'&&!x.by&&!isStaff(me());if(ro)return`<p class="muted pad" style="margin:0">${t('Este es un aviso del staff y no admite respuestas. Si necesitas responder, escribe un mensaje nuevo al staff.','This is a staff notice and does not accept replies. To answer, send a new message to the staff.')}</p>`;
 return`<div class="mbc">${u.img?`<div class="mbc-p"><img src="${u.img}" alt=""><button class="btn ghost sm" data-a="mbimgrm">✕ ${t('Quitar imagen','Remove image')}</button></div>`:''}<textarea id="mb-txt" data-mbf="draft" rows="2" maxlength="2000" placeholder="${t('Escribe un mensaje… (Ctrl+Enter para enviar)','Write a message… (Ctrl+Enter to send)')}">${esc(u.draft)}</textarea><div class="mbc-b"><label class="btn ghost sm" style="cursor:pointer">📷 ${t('Imagen','Image')}<input id="mb-img" type="file" accept="image/png,image/jpeg,image/webp" hidden></label><button class="btn pri" data-a="mbsend">${t('Enviar','Send')}</button></div></div>`}
function mbNewHtml(){const n=mbU().nw,st=can('noticias'),hubs=Object.keys(S.ap||{}).filter(k=>S.ap[k][6]);
 const chips=n.to.map(c=>`<span class="pill acc mbchip">${esc(mbName(c))} <button data-a="mbrm" data-id="${esc(c)}" aria-label="${t('Quitar','Remove')}">✕</button></span>`).join(' ');
 return`<div class="pad stack"><h2 style="margin:0">${n.bc?t('Aviso masivo del staff','Staff broadcast'):t('Nuevo mensaje','New message')}</h2>
 ${st?`<label class="chk"><input type="checkbox" data-a="mbbc" ${n.bc?'checked':''}> ${t('Enviar como aviso masivo (solo lectura para los pilotos)','Send as broadcast notice (read-only for pilots)')}</label>`:''}
 ${n.bc?`<label>${t('Destinatarios','Recipients')}<select data-mbf="scope"><option value="all" ${n.scope==='all'?'selected':''}>${t('Todos los pilotos activos','All active pilots')}</option><option value="staff" ${n.scope==='staff'?'selected':''}>${t('Solo el staff','Staff only')}</option>${hubs.map(h=>`<option value="hub:${h}" ${n.scope==='hub:'+h?'selected':''}>${t('Pilotos del hub ','Pilots of hub ')}${h}</option>`).join('')}</select></label>`
 :`<div><label>${t('Para','To')}<input id="mb-q" data-mbf="q" type="text" placeholder="${t('Busca por nombre o ID (NXR…)','Search by name or ID (NXR…)')}" autocomplete="off" value="${esc(n.q||'')}"></label><div class="mbchips">${chips}</div><div id="mb-res" class="mbres">${mbResHtml()}</div></div>`}
 <label>${t('Asunto (opcional)','Subject (optional)')}<input data-mbf="subject" type="text" maxlength="120" value="${esc(n.subject||'')}"></label>
 <label>${t('Mensaje','Message')}<textarea id="mb-txt" data-mbf="draft" rows="5" maxlength="2000">${esc(mbU().draft)}</textarea></label>
 ${mbU().img?`<div class="mbc-p"><img src="${mbU().img}" alt=""><button class="btn ghost sm" data-a="mbimgrm">✕ ${t('Quitar imagen','Remove image')}</button></div>`:''}
 <div class="mbc-b"><label class="btn ghost sm" style="cursor:pointer">📷 ${t('Adjuntar imagen','Attach image')}<input id="mb-img" type="file" accept="image/png,image/jpeg,image/webp" hidden></label><span><button class="btn ghost" data-a="mbcancel">${t('Cancelar','Cancel')}</button> <button class="btn pri" data-a="mbsendnew">${n.bc?t('Enviar aviso','Send notice'):t('Enviar','Send')}</button></span></div></div>`}
function mbResHtml(){const n=mbU().nw;if(!n)return'';const q=(n.q||'').trim().toLowerCase();if(q.length<2)return`<span class="muted" style="font-size:.82rem">${t('Escribe al menos 2 letras.','Type at least 2 letters.')}</span>`;
 const me0=me().id,L=S.pilots.filter(p=>p.status==='Active'&&!p.sys&&p.id!==me0&&!n.to.includes(p.id)&&(String(p.name).toLowerCase().includes(q)||p.id.toLowerCase().includes(q))).slice(0,8);
 return L.length?L.map(p=>`<button class="mbres-i" data-a="mbadd" data-id="${esc(p.id)}"><b>${esc(p.name)}</b> <span class="muted">${esc(p.id)}</span>${mbStaffPill(p.id)}</button>`).join(''):`<span class="muted" style="font-size:.82rem">${t('Sin resultados.','No results.')}</span>`}
function mbMainHtml(){const u=mbU();if(u.nw)return`<div id="mb-nw">${mbNewHtml()}</div>`;
 if(!u.sel||!MB.th.some(z=>z.id===u.sel))return`<div class="pad stack mb-empty"><p class="muted" style="margin:0">${t('Elige una conversación de la lista o escribe un mensaje nuevo.','Choose a conversation from the list or write a new message.')}</p></div>`;
 return`<div id="mb-head">${mbHeadHtml()}</div><div id="mb-msgs" class="mbmsgs">${mbMsgsHtml()}</div><div id="mb-comp">${mbComposer()}</div>`}
function mbPaintMain(){const e=document.getElementById('mb-main');if(!e)return;e.innerHTML=mbMainHtml();const w=document.getElementById('mb-msgs');if(w)w.scrollTop=w.scrollHeight;document.querySelector('.mb')?.classList.toggle('open',!!(mbU().sel||mbU().nw))}
function vMensajes(){const u=mbU();if(!mbOk())return head(t('Mensajes','Messages'))+gateCard(t('Mensajería no disponible','Messaging unavailable'),t('La mensajería está disponible para las cuentas activas.','Messaging is available for active accounts.'));
 setTimeout(()=>mbRefresh(),0);
 const blk=MB.blocks.length;
 return head(t('Mensajes','Messages'),t('Escribe a otros pilotos y al staff. Respeta las normas de la comunidad: los mensajes pueden ser denunciados.','Write to other pilots and the staff. Follow the community rules: messages can be reported.'),`<button class="btn pri" data-a="mbnew">✉ ${t('Nuevo mensaje','New message')}</button>`)
 +`<div class="mb card${u.sel||u.nw?' open':''}"><aside class="mb-side"><div class="mb-tabs"><button data-a="mbtab" data-id="in" ${u.tab==='in'?'aria-current="true"':''}>${t('Recibidos','Inbox')}</button><button data-a="mbtab" data-id="arch" ${u.tab==='arch'?'aria-current="true"':''}>${t('Archivados','Archived')}</button></div><div id="mb-list" class="mb-list">${mbListHtml()}</div></aside><section id="mb-main" class="mb-main">${mbMainHtml()}</section></div>`
 +`<div id="mb-blk">${mbBlkHtml()}</div>`+(can('soporte')?`<div id="mb-mod">${mbModHtml()}</div>`:'')}
function mbBlkHtml(){if(!MB.blocks.length)return'';return card(t('Pilotos bloqueados','Blocked pilots'),`<div class="pad" style="display:flex;gap:8px;flex-wrap:wrap">${MB.blocks.map(c=>`<span class="pill mbchip">${esc(mbName(c))} (${esc(c)}) <button data-a="mbblk" data-id="${esc(c)}">${t('Desbloquear','Unblock')}</button></span>`).join('')}</div>`)}
function mbModHtml(){const R=MB.rep;const pend=R.filter(r=>!r.resolved);return card(t('Moderación de mensajes','Message moderation'),`<div class="pad stack">${!R.length?`<p class="muted" style="margin:0">${t('No hay denuncias.','No reports.')}</p>`:tbl([t('Fecha','Date'),t('Denuncia','Reporter'),t('Denunciado','Reported'),t('Motivo','Reason'),t('Extracto','Excerpt'),''],R.map(r=>[fdt(r.ts),esc(r.reporter_code),esc(r.reported_code)+(r.resolved?' ':''),esc(r.reason),esc(r.excerpt||''),`<span class="nw">${btn(t('Ver hilo','View thread'),'mbmod',r.thread_id,'ghost sm')} ${r.resolved?pill(t('Resuelta','Resolved'),'good'):btn(t('Marcar resuelta','Mark resolved'),'mbres',r.id,'good sm')}</span>`]))}
  ${mbU().modMsgs?`<div class="mbmodv"><b>${t('Hilo denunciado','Reported thread')}</b>${mbU().modMsgs.map(g=>`<div class="mbm"><div class="mbm-h"><b>${esc(mbName(g.code))}</b> <span class="muted">${esc(g.code)} · ${fdt(g.ts)}</span></div>${g.body?`<p>${esc(g.body).replace(/\n/g,'<br>')}</p>`:''}${mbImgOk(g.img)?`<img class="mbm-i" src="${g.img}" alt="">`:''}</div>`).join('')}</div>`:''}</div>`,pend.length?pill(pend.length+' '+t('pendientes','pending'),'warn'):'')}
async function mbLoadMod(){try{MB.rep=await MBX.reports();const e=document.getElementById('mb-mod');if(e)e.innerHTML=mbModHtml();const b=document.getElementById('mb-blk');if(b)b.innerHTML=mbBlkHtml()}catch(e){}}
/* ---- imagen ---- */
async function mbShrink(file){if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type))return'';const u=URL.createObjectURL(file);
 try{const im=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=u});let w=im.naturalWidth,h=im.naturalHeight;const k=Math.min(1,900/Math.max(w,h));w=Math.max(1,Math.round(w*k));h=Math.max(1,Math.round(h*k));
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);let q=.8,d=c.toDataURL('image/jpeg',q);while(d.length>380000&&q>.35){q-=.1;d=c.toDataURL('image/jpeg',q)}return d.length>400000?'':d}catch(e){return''}finally{URL.revokeObjectURL(u)}}
/* ---- eventos de entrada ---- */
document.addEventListener('input',e=>{const x=e.target,f=x&&x.dataset&&x.dataset.mbf;if(!f)return;const u=mbU();
 if(f==='draft')u.draft=x.value;else if(f==='rsn')u.rsn=x.value;else if(u.nw){u.nw[f]=x.value;if(f==='q'){const r=document.getElementById('mb-res');if(r)r.innerHTML=mbResHtml()}}});
document.addEventListener('change',async e=>{const x=e.target;if(!x)return;
 if(x.dataset&&x.dataset.mbf==='scope'&&mbU().nw){mbU().nw.scope=x.value;return}
 if(x.dataset&&x.dataset.mbf==='rsn'){mbU().rsn=x.value;return}
 if(x.dataset&&x.dataset.a==='mbbc'&&mbU().nw){mbU().nw.bc=x.checked;const m=document.getElementById('mb-main');if(m)m.innerHTML=mbMainHtml();return}
 if(x.id==='mb-img'&&x.files&&x.files[0]){const d=await mbShrink(x.files[0]);x.value='';if(!d)return toast(t('Solo se admiten imágenes PNG, JPG o WebP (máx. unos 400 KB tras reducirlas).','Only PNG, JPG or WebP images are accepted (max about 400 KB after resizing).'));mbU().img=d;
  const m=document.getElementById('mb-main');if(m){const tx=document.getElementById('mb-txt');if(tx)mbU().draft=tx.value;m.innerHTML=mbMainHtml()}}});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='mb-txt'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();const u=mbU();if(u.nw)A.mbsendnew();else A.mbsend()}});
/* ---- acciones ---- */
const mbBusy=async fn=>{if(mbBusy.b)return;mbBusy.b=1;try{await fn()}catch(e){toast(mbErr(e))}finally{mbBusy.b=0}};
Object.assign(A,{
 mbtab:id=>{const u=mbU();u.tab=id==='arch'?'arch':'in';u.sel='';u.nw=null;render()},
 mbnew:()=>{const u=mbU();u.nw={to:[],q:'',subject:'',bc:false,scope:'all'};u.sel='';u.draft='';u.img='';render()},
 mbcancel:()=>{const u=mbU();u.nw=null;u.draft='';u.img='';render()},
 mbopen:id=>{const u=mbU();u.nw=null;u.sel=id;u.draft='';u.img='';u.rep='';MB.sig='';mbPaintList();mbLoadThread(id)},
 mbback:()=>{const u=mbU();u.sel='';u.nw=null;render()},
 mbadd:id=>{const n=mbU().nw;if(n&&!n.to.includes(id)){n.to.push(id);n.q='';const m=document.getElementById('mb-main');if(m){const tx=document.getElementById('mb-txt');if(tx)mbU().draft=tx.value;m.innerHTML=mbMainHtml()}}},
 mbrm:id=>{const n=mbU().nw;if(n){n.to=n.to.filter(x=>x!==id);const m=document.getElementById('mb-main');if(m){const tx=document.getElementById('mb-txt');if(tx)mbU().draft=tx.value;m.innerHTML=mbMainHtml()}}},
 mbimgrm:()=>{const u=mbU();u.img='';const tx=document.getElementById('mb-txt');if(tx)u.draft=tx.value;const m=document.getElementById('mb-main');if(m)m.innerHTML=mbMainHtml()},
 mbsend:()=>mbBusy(async()=>{const u=mbU(),tx=document.getElementById('mb-txt');if(tx)u.draft=tx.value;if(!u.sel)return;await MBX.reply(u.sel,u.draft,u.img);u.draft='';u.img='';MB.sig='';await mbRefresh(true)}),
 mbsendnew:()=>mbBusy(async()=>{const u=mbU(),n=u.nw;if(!n)return;const tx=document.getElementById('mb-txt');if(tx)u.draft=tx.value;
  if(n.bc){const sc=n.scope==='all'?['all','']:n.scope==='staff'?['staff','']:['hub',n.scope.slice(4)];const c=await MBX.broadcast(sc[0],sc[1],n.subject,u.draft,u.img);toast(t('Aviso enviado a ','Notice sent to ')+c+t(' pilotos.',' pilots.'));u.nw=null;u.draft='';u.img='';u.tab='in';u.sel='';render();return}
  if(!n.to.length)return toast(t('Elige al menos un destinatario.','Choose at least one recipient.'));
  const id=await MBX.send(n.to,n.subject,u.draft,u.img);u.nw=null;u.draft='';u.img='';u.tab='in';u.sel=id;MB.sig='';toast(t('Mensaje enviado.','Message sent.'));render()}),
 mbdth:id=>{const u=mbU();u.dth=u.dth===id?'':id;mbPaintHead()},
 mbdthok:id=>mbBusy(async()=>{const u=mbU();await MBX.leave(id);u.dth='';u.sel='';MB.msgs=[];toast(t('Conversación eliminada.','Conversation deleted.'));await mbRefresh(true);render()}),
 mbarch:id=>mbBusy(async()=>{const u=mbU();await MBX.archive(id,u.tab!=='arch');u.sel='';toast(u.tab==='arch'?t('Conversación devuelta a Recibidos.','Conversation moved back to Inbox.'):t('Conversación archivada.','Conversation archived.'));await mbRefresh(true)}),
 mbblk:code=>mbBusy(async()=>{const on=!MB.blocks.includes(code);await MBX.block(code,on);MB.blocks=await MBX.blocks();toast(on?t('Piloto bloqueado: ya no podrá escribirte.','Pilot blocked: they can no longer write to you.'):t('Piloto desbloqueado.','Pilot unblocked.'));mbPaintHead();const b=document.getElementById('mb-blk');if(b)b.innerHTML=mbBlkHtml()}),
 mbdel:id=>{const u=mbU();u.del=u.del===id?'':id;u.rep='';const w=document.getElementById('mb-msgs');if(w)w.innerHTML=mbMsgsHtml()},
 mbdelx:()=>{mbU().del='';const w=document.getElementById('mb-msgs');if(w)w.innerHTML=mbMsgsHtml()},
 mbdelok:id=>mbBusy(async()=>{const u=mbU();await MBX.del(id);u.del='';MB.th=await MBX.inbox(u.tab==='arch');if(MB.th.some(z=>z.id===u.sel))await mbLoadThread(u.sel);else{u.sel='';MB.msgs=[];render()}mbPaintList();toast(t('Mensaje eliminado.','Message deleted.'))}),
 mbrep:id=>{const u=mbU();u.rep=u.rep===id?'':id;const w=document.getElementById('mb-msgs');if(w)w.innerHTML=mbMsgsHtml()},
 mbrepx:()=>{mbU().rep='';const w=document.getElementById('mb-msgs');if(w)w.innerHTML=mbMsgsHtml()},
 mbrepsend:id=>mbBusy(async()=>{const u=mbU();await MBX.report(id,u.rsn);u.rep='';const w=document.getElementById('mb-msgs');if(w)w.innerHTML=mbMsgsHtml();toast(t('Denuncia enviada al staff. Gracias.','Report sent to the staff. Thank you.'))}),
 mbmod:id=>mbBusy(async()=>{mbU().modMsgs=await MBX.threadMod(id);const e=document.getElementById('mb-mod');if(e)e.innerHTML=mbModHtml()}),
 mbres:id=>mbBusy(async()=>{await MBX.resolve(id);await mbLoadMod()})
});
Object.assign(TABL,{'p-mensajes':['Mensajes','Messages']});
Object.assign(POR,{'p-mensajes':vMensajes});
{const i=PTG.findIndex(g=>g[0]==='p-noticias');PTG.splice(i<0?PTG.length:i+1,0,['p-mensajes',t=>t('Mensajes','Messages'),['p-mensajes']])}
