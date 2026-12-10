/* ===== Carné de piloto: brillo holográfico que sigue al puntero y descarga como imagen ===== */
/* Brillo + ligera inclinación solo con ratón (hover) y sin «reducir animaciones» */
(function(){let on=null;const ok=()=>{try{return matchMedia('(hover:hover)').matches&&!matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
  document.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!ok())return;const c=e.target.closest&&e.target.closest('.idc');if(!c){if(on){on.style.removeProperty('--mx');on.style.removeProperty('--my');on.style.removeProperty('--tx');on.style.removeProperty('--ty');on=null}return}
    on=c;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--mx',(x*100).toFixed(1)+'%');c.style.setProperty('--my',(y*100).toFixed(1)+'%');c.style.setProperty('--tx',((y-.5)*-6).toFixed(2)+'deg');c.style.setProperty('--ty',((x-.5)*8).toFixed(2)+'deg')});
  document.addEventListener('pointerleave',()=>{if(on){on.style.removeProperty('--mx');on.style.removeProperty('--my');on.style.removeProperty('--tx');on.style.removeProperty('--ty');on=null}},true)})();
/* Imagen PNG del carné (1080×680) dibujada en un canvas: sin librerías */
const cdImg=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
const cdRR=(X,x,y,w,h,r)=>{X.beginPath();X.moveTo(x+r,y);X.arcTo(x+w,y,x+w,y+h,r);X.arcTo(x+w,y+h,x,y+h,r);X.arcTo(x,y+h,x,y,r);X.arcTo(x,y,x+w,y,r);X.closePath()};
async function carnetPng(p){const s=stats(p.id),W=1080,H=680,c=document.createElement('canvas');c.width=W;c.height=H;const X=c.getContext('2d');
  let g=X.createLinearGradient(0,0,W,H);g.addColorStop(0,'#06231A');g.addColorStop(.62,'#0B5E3B');g.addColorStop(1,'#3F8A0C');cdRR(X,0,0,W,H,44);X.fillStyle=g;X.fill();X.save();cdRR(X,0,0,W,H,44);X.clip();
  g=X.createLinearGradient(0,0,W,H);g.addColorStop(.3,'rgba(255,255,255,0)');g.addColorStop(.46,'rgba(126,211,33,.16)');g.addColorStop(.52,'rgba(255,255,255,.14)');g.addColorStop(.7,'rgba(255,255,255,0)');X.fillStyle=g;X.fillRect(0,0,W,H);X.restore();
  X.strokeStyle='rgba(255,255,255,.14)';X.lineWidth=2;cdRR(X,1,1,W-2,H-2,44);X.stroke();
  const mk=await cdImg('img/brand-mark.png');if(mk)X.drawImage(mk,52,40,50,50);
  X.fillStyle='#fff';X.font='800 34px Inter,system-ui,sans-serif';X.textBaseline='alphabetic';X.fillText('NEXORA AIR',112,78);
  X.textAlign='right';X.font='600 22px ui-monospace,Menlo,monospace';X.fillStyle='#D7EEDF';X.fillText(t('CARNÉ DE PILOTO','PILOT ID CARD').split('').join(String.fromCharCode(8202)),W-52,76);X.textAlign='left';
  X.strokeStyle='rgba(255,255,255,.2)';X.beginPath();X.moveTo(52,108);X.lineTo(W-52,108);X.stroke();
  /* foto / avatar */
  const bx=52,by=134,bw=270,bh=360;X.save();cdRR(X,bx,by,bw,bh,26);X.fillStyle='rgba(255,255,255,.09)';X.fill();X.clip();
  const v=typeof avOk==='function'?avOk(p.avatar):null;let im=null;
  if(p.photo)im=await cdImg(p.photo);
  if(im){const k=Math.max(bw/im.width,bh/im.height),w=im.width*k,h=im.height*k;X.drawImage(im,bx+(bw-w)/2,by+(bh-h)/2,w,h)}
  else if(v&&v.n){const a=await cdImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(AVN.nxSvg(v.n,256)));if(a)X.drawImage(a,bx+7,by+(bh-256)/2,256,256)}
  else if(v&&v.i){const a=await cdImg(v.i);if(a){X.save();X.beginPath();X.arc(bx+bw/2,by+bh/2,120,0,7);X.clip();X.drawImage(a,bx+bw/2-120,by+bh/2-120,240,240);X.restore()}}
  else if(v&&v.e){X.font='150px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';X.fillStyle='#fff';X.textAlign='center';X.textBaseline='middle';X.fillText(v.e,bx+bw/2,by+bh/2);X.textAlign='left';X.textBaseline='alphabetic'}
  else{X.fillStyle='rgba(255,255,255,.28)';X.beginPath();X.arc(bx+bw/2,by+150,62,0,7);X.fill();X.beginPath();X.moveTo(bx+20,by+bh);X.bezierCurveTo(bx+20,by+250,bx+90,by+222,bx+bw/2,by+222);X.bezierCurveTo(bx+bw-90,by+222,bx+bw-20,by+250,bx+bw-20,by+bh);X.fill()}
  X.restore();
  /* datos */
  const L=(txt,x,y)=>{X.font='600 18px ui-monospace,Menlo,monospace';X.fillStyle='#B8DCC6';X.fillText(txt.split('').join(String.fromCharCode(8202)),x,y)};
  L(t('NOMBRE','NAME'),360,160);let fs=52,nm=String(p.name||'');X.font='800 '+fs+'px Inter,system-ui,sans-serif';while(X.measureText(nm).width>668&&fs>28){fs-=2;X.font='800 '+fs+'px Inter,system-ui,sans-serif'}X.fillStyle='#fff';X.fillText(nm,360,216);
  L(t('ID DE PILOTO','PILOT ID'),360,262);X.font='800 58px ui-monospace,Menlo,monospace';X.fillStyle='#E9FFC9';X.fillText(String(p.id),360,322);
  L(t('RANGO','RANK'),360,372);X.font='700 34px Inter,system-ui,sans-serif';X.fillStyle='#fff';X.fillText(s.rank.n,360,414);
  L(t('MIEMBRO DESDE','MEMBER SINCE'),360,456);X.font='600 28px Inter,system-ui,sans-serif';X.fillStyle='#fff';X.fillText(p.joined?fd(p.joined):'—',360,490);
  const ep=await cdImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(epau(s.rank.i,200).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')));if(ep)X.drawImage(ep,W-52-200,140,200,100);
  /* cifras */
  X.fillStyle='rgba(255,255,255,.1)';[[nd(s.h),'h'],[String(s.fl),t('vuelos','flights')],[nf(s.nm),'nm'],[nf(s.pts),'pts']].forEach((q,i)=>{const x=52+i*249;cdRR(X,x,524,233,76,16);X.fillStyle='rgba(255,255,255,.1)';X.fill();X.fillStyle='#fff';X.font='800 36px Inter,system-ui,sans-serif';X.fillText(q[0],x+18,570);const w=X.measureText(q[0]).width;X.font='600 20px Inter,system-ui,sans-serif';X.fillStyle='#B8DCC6';X.fillText(q[1],x+26+w,570)});
  /* código de barras */
  let h=7;String(p.id).split('').forEach(ch=>{h=(h*31+ch.charCodeAt(0))>>>0});X.fillStyle='rgba(255,255,255,.85)';let x=52;for(let i=0;i<46;i++){h=(h*1103515245+12345)>>>0;const w=1+(h>>>16)%4;X.fillRect(x,624,w,32);x+=w+2+((h>>>8)%3)}
  X.font='500 16px Inter,system-ui,sans-serif';X.fillStyle='#D7EEDF';X.textAlign='right';X.fillText(t('Solo simulación. No válido para vuelo real.','Simulation only. Not valid for real flight.'),W-52,646);X.textAlign='left';
  return c}
Object.assign(A,{cdl:async()=>{const p=me();if(!p)return;try{const c=await carnetPng(p);c.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='NEXORA-'+String(p.id).replace(/[^A-Za-z0-9_-]/g,'')+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast(t('Carné descargado','Card downloaded'))},'image/png')}catch(e){toast(t('No se pudo crear la imagen','Could not create the image'))}}});
