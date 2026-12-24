/* Papá Noel y los Reyes Magos cruzando el mapa de vuelos (mapa plano). Cada uno tiene su casilla y sus fechas en
   Staff › Configuración de la página › Decoración de Navidad (S.brand.xmas: santa/sf/st y kings/kf/kt). Sin cambios de esquema.
   Se mueven con <animateMotion> sincronizada con el reloj, así que no se reinician cuando el mapa se redibuja. */
const xmVis=k=>{const c=xmCfg();if(c.mode==='off'||!c[k])return false;if(window.__xmPrev&&Date.now()<window.__xmPrev)return true;if(c.mode==='on')return true;const h=nwDay(),a=k==='santa'?c.sf:c.kf,b=k==='santa'?c.st:c.kt;return a<=h&&h<=b};
const xmPath=pts=>pts.map((q,i)=>{const p=px(q[0],q[1]);return(i?'L':'M')+p[0]+','+p[1]}).join(' ');
const xmSleigh='<g transform="translate(-6 0)"><g fill="none" stroke="#8a5a3a" stroke-width="1.3" stroke-linecap="round"><path d="M-16,3 L-18,9 M-12,3 L-13,9 M-7,3 L-6,9 M-3,3 L-1,9"/></g><ellipse cx="-10" cy="0" rx="8" ry="3.8" fill="#8a5a3a"/><circle cx="-19" cy="-4" r="2.9" fill="#8a5a3a"/><circle cx="-21.6" cy="-3.6" r="1.2" fill="#ff3b30"/><path d="M-19,-6 L-21,-12 M-20,-9 L-17,-10 M-19,-6 L-16,-11" fill="none" stroke="#c9a064" stroke-width="1.1" stroke-linecap="round"/></g>'+
 '<path d="M-4,1 L6,5" stroke="#ffd36b" stroke-width=".9"/><path d="M7,3 Q9,-5 17,-6 L24,-6 Q25,5 15,9 L6,9 Z" fill="#d8332a"/><path d="M3,12 L22,12 Q29,12 29,5" fill="none" stroke="#ffd36b" stroke-width="1.7" stroke-linecap="round"/><path d="M8,9 L7,12 M20,9 L21,12" stroke="#ffd36b" stroke-width="1.1"/><circle cx="24" cy="-8" r="4.6" fill="#7a4a2a"/><circle cx="14" cy="-6" r="4.8" fill="#d8332a"/><circle cx="14" cy="-12" r="3" fill="#f6c7a0"/><circle cx="14" cy="-9.8" r="2.5" fill="#fff"/><path d="M11,-13.6 L17,-13.6 L15,-20 Z" fill="#d8332a"/><circle cx="15.5" cy="-20.3" r="1.5" fill="#fff"/><rect x="10.5" y="-13.9" width="7" height="1.6" rx=".8" fill="#fff"/>';
const xmKing=(x,c)=>'<g transform="translate('+x+' 0)"><g stroke="#b88a4f" stroke-width="1.2" stroke-linecap="round"><path d="M-5,3 L-6,9 M-2,3 L-2,9 M3,3 L3,9 M6,3 L7,9"/></g><ellipse cx="0" cy="0" rx="7.5" ry="3.3" fill="#c9a064"/><circle cx="-2.2" cy="-3.4" r="2.5" fill="#c9a064"/><circle cx="3" cy="-3.6" r="2.3" fill="#c9a064"/><path d="M-6,-1 Q-10,-5 -9.5,-8" fill="none" stroke="#c9a064" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="-10.4" cy="-8.6" rx="2.4" ry="1.5" fill="#c9a064"/><path d="M-3,-3 Q0,-12 4,-3 Z" fill="'+c+'"/><circle cx="0.6" cy="-10.5" r="1.9" fill="#d9a77a"/><path d="M-1.2,-12 L-.6,-14.2 L.1,-12.6 L.8,-14.4 L1.4,-12.6 L2.3,-14 L2.4,-12 Z" fill="#ffd36b"/></g>';
const xmKings='<g>'+xmKing(-26,'#8e44ad')+xmKing(0,'#2e86de')+xmKing(26,'#d63031')+'</g><text x="-30" y="-17" font-size="11" fill="#ffd36b" style="filter:drop-shadow(0 0 3px #ffd36b)">★</text>';
function xmMapLayer(V){try{
  const sa=xmVis('santa'),ki=xmVis('kings');if(!sa&&!ki)return'';
  const m=document.querySelector('.lmap'),cw=(m&&m.clientWidth)||Math.min(innerWidth,1200),sc=(44*360/(70*cw)).toFixed(4),k=V.w/360,sw=(0.4*k).toFixed(3),now=Date.now()/1000;
  const one=(path,dur,body,col)=>{const ph=(now%dur).toFixed(2);return'<g class="xmm" pointer-events="none"><path d="'+path+'" fill="none" stroke="'+col+'" stroke-opacity=".38" stroke-width="'+sw+'" stroke-dasharray="'+(1.5*k).toFixed(3)+' '+(3*k).toFixed(3)+'"/><g><animateMotion dur="'+dur+'s" repeatCount="indefinite" begin="-'+ph+'s" path="'+path+'"/><g style="transform:scale(calc(var(--k)*'+sc+'));transform-origin:0 0">'+body+'</g></g></g>'};
  let o='';
  if(sa){const pts=[];for(let lo=178;lo>=-178;lo-=6)pts.push([+(38+14*Math.sin(lo*Math.PI/55)).toFixed(2),lo]);o+=one(xmPath(pts),55,xmSleigh,'#ffd36b')}
  if(ki)o+=one(xmPath([[33,44],[31.5,35],[33,22],[36,8],[38.5,-2],[40.4,-3.7]]),70,xmKings,'#ffd36b');
  return o}catch(e){return''}}

/* Globo 3D: mismos recorridos y mismo reloj que en el mapa plano (la posición coincide en ambos). */
const xmSanP=lo=>38+14*Math.sin(lo*Math.PI/55);
const xmKP=[[33,44],[31.5,35],[33,22],[36,8],[38.5,-2],[40.4,-3.7]];
const xmImg={};
function xmPic(k,vb,body){let i=xmImg[k];if(!i){i=xmImg[k]=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'" width="'+vb.split(' ')[2]*4+'" height="'+vb.split(' ')[3]*4+'">'+body+'</svg>')}return i.complete&&i.naturalWidth?i:null}
function xmGlobeDraw(X,pr,R,pass){try{
  if(pass)return;
  const sa=xmVis('santa'),ki=xmVis('kings');if(!sa&&!ki)return;const now=Date.now()/1000;
  const at=(f,u)=>{let la,lo;if(f==='s'){lo=178-356*u;la=xmSanP(lo)}else{const n=xmKP.length-1,x=u*n,i=Math.min(n-1,Math.floor(x)),w=x-i;la=xmKP[i][0]+(xmKP[i+1][0]-xmKP[i][0])*w;lo=xmKP[i][1]+(xmKP[i+1][1]-xmKP[i][1])*w}return[la,lo]};
  const one=(f,dur,img,wpx,hpx)=>{
    X.save();X.strokeStyle='rgba(255,211,107,.35)';X.lineWidth=1;X.setLineDash([2,5]);X.beginPath();let on=false;
    for(let i=0;i<=120;i++){const q=at(f,i/120),p=pr(q[0],q[1],1.04);if(p[2]<.03){on=false;continue}on?X.lineTo(p[0],p[1]):X.moveTo(p[0],p[1]);on=true}X.stroke();X.restore();
    const u=(now%dur)/dur,a=at(f,u),b=at(f,Math.min(1,u+.01)),P=pr(a[0],a[1],1.07),P2=pr(b[0],b[1],1.07);if(P[2]<.06||!img)return;
    const fl=P2[0]>P[0]?-1:1,s=Math.max(.7,Math.min(1.6,R/260)),gl=X.createRadialGradient(P[0],P[1],0,P[0],P[1],26*s);gl.addColorStop(0,'rgba(255,211,107,.45)');gl.addColorStop(1,'rgba(255,211,107,0)');
    X.fillStyle=gl;X.beginPath();X.arc(P[0],P[1],26*s,0,7);X.fill();
    X.save();X.translate(P[0],P[1]);X.scale(fl,1);X.globalAlpha=Math.min(1,(P[2]-.06)*6);X.drawImage(img,-wpx*s/2,-hpx*s/2,wpx*s,hpx*s);X.restore()};
  if(sa)one('s',55,xmPic('s','-26 -22 58 36',xmSleigh),50,31);
  if(ki)one('k',70,xmPic('k','-42 -24 84 38',xmKings),66,30);
}catch(e){}}
