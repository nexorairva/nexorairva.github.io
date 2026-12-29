/* ----- Iconos de aviación para el diseñador de insignias -----
   Dibujados aquí en vectores (viewBox 24×24, trazo y relleno blancos), distintos de los emojis que eligen los pilotos para su avatar.
   Se ven igual en cualquier sistema y salen bien al exportar a PNG. Clave → [español, inglés, SVG interior]. */
const bdF=d=>`<path d="${d}" stroke="none"/>`,bdS_=d=>`<path d="${d}" fill="none"/>`,bdE=d=>`<path d="${d}" stroke="none" fill-rule="evenodd"/>`;
const BD_PLANE='M12 2L13.7 8.4 22 13.2V15.2L13.5 12.8 13.1 18 16 20V22L12 21 8 22V20L10.9 18 10.5 12.8 2 15.2V13.2L10.3 8.4Z';
const BD_ICO={
 avion:['Avión','Airplane',bdF(BD_PLANE)],
 jet:['Avión de línea','Airliner',bdF('M2 13.4C2 11.8 4 10.8 7 10.6H19.6L22 12.4V13.4C22 14.2 21 14.6 19.4 14.6H6.6C3.6 14.6 2 14.4 2 13.4Z')+bdF('M17 10.6L20 4.6H22.4L21.6 10.6Z')+bdF('M9.2 12.6H14.2L17.8 19.6H14.8Z')],
 despegue:['Despegue','Take-off',`<g transform="translate(1.5 -1.5) rotate(45 12 12) scale(.82) translate(2.6 2.6)">${bdF(BD_PLANE)}</g>`+bdS_('M3 21.2H14')],
 aterrizaje:['Aterrizaje','Landing',`<g transform="translate(-1 -3) rotate(115 12 12) scale(.8) translate(3 3)">${bdF(BD_PLANE)}</g>`+bdS_('M7 21.2H21')],
 torre:['Torre de control','Control tower',bdE('M6.5 3H17.5L19.5 8.5H4.5ZM8 5.2V6.8H16V5.2Z')+bdF('M10.2 8.5H13.8L15 20.5H9Z')+bdF('M6.5 20.5H17.5V22H6.5Z')],
 radar:['Radar','Radar',bdS_('M12 3A9 9 0 1 0 12 21 9 9 0 1 0 12 3Z')+bdS_('M12 8A4 4 0 1 0 12 16 4 4 0 1 0 12 8Z')+bdS_('M12 12L18.4 5.6')+bdF('M12 10.6A1.4 1.4 0 1 0 12 13.4 1.4 1.4 0 1 0 12 10.6Z')+bdF('M16.5 14A1.1 1.1 0 1 0 16.5 16.2 1.1 1.1 0 1 0 16.5 14Z')],
 manga:['Manga de viento','Windsock',bdS_('M4.5 21V3')+bdF('M5.5 4.6L9.2 5.3V12.7L5.5 13.4Z')+bdF('M10.4 5.5L14 6.2V11.8L10.4 12.5Z')+bdF('M15.2 6.4L19 7V11L15.2 11.6Z')],
 pista:['Pista','Runway',bdS_('M9.2 3H14.8L21 21H3Z')+bdS_('M12 5.5V8M12 10.5V14M12 16.5V21')],
 helice:['Hélice','Propeller',[0,120,240].map(a=>`<ellipse cx="12" cy="6.4" rx="2.5" ry="5" stroke="none" transform="rotate(${a} 12 12)"/>`).join('')+bdF('M12 9.6A2.4 2.4 0 1 0 12 14.4 2.4 2.4 0 1 0 12 9.6Z')],
 motor:['Motor a reacción','Jet engine',bdS_('M12 3A9 9 0 1 0 12 21 9 9 0 1 0 12 3Z')+bdF('M12 9.4A2.6 2.6 0 1 0 12 14.6 2.6 2.6 0 1 0 12 9.4Z')+[0,45,90,135].map(a=>`<path d="M12 5.2V9.4" fill="none" stroke-width="1.4" transform="rotate(${a} 12 12)"/><path d="M12 14.6V18.8" fill="none" stroke-width="1.4" transform="rotate(${a} 12 12)"/>`).join('')],
 alas:['Alas de piloto','Pilot wings',['','translate(24 0) scale(-1 1)'].map(tr=>`<g${tr?` transform="${tr}"`:''}>`+bdF('M10.4 9L2 6.6 3.6 9.6 10.4 11.4Z')+bdF('M10.4 12.2L3 12.4 5.2 15 10.4 14Z')+bdF('M10.4 14.8L5.8 17.6 8.2 19.2 10.4 16.4Z')+`</g>`).join('')+bdF('M12 8.6L12.9 10.6 15 10.8 13.4 12.2 13.9 14.3 12 13.2 10.1 14.3 10.6 12.2 9 10.8 11.1 10.6Z')],
 auric:['Auriculares','Headset',bdS_('M5 14V12A7 7 0 0 1 19 12V14')+bdF('M3.6 13.2H7.4V19.2H3.6Z')+bdF('M16.6 13.2H20.4V19.2H16.6Z')+bdS_('M19.4 19.4Q19.4 21.6 14.5 21.6')],
 gorra:['Gorra de piloto','Pilot cap',bdE('M4 12.6Q4 5.8 12 5.8 20 5.8 20 12.6ZM11 8.6A1 1 0 1 0 13 8.6 1 1 0 1 0 11 8.6Z')+bdF('M2.8 14H21.2Q21.2 18.6 12 18.6 2.8 18.6 2.8 14Z')],
 horizonte:['Horizonte artificial','Attitude indicator',bdS_('M12 3A9 9 0 1 0 12 21 9 9 0 1 0 12 3Z')+`<path d="M3 12A9 9 0 0 1 21 12Z" stroke="none" fill-opacity=".4"/>`+bdS_('M3 12H21')+bdS_('M7 15.5H10.4M13.6 15.5H17')+bdF('M12 14.4A1.2 1.2 0 1 0 12 16.8 1.2 1.2 0 1 0 12 14.4Z')],
 dial:['Velocímetro','Speed dial',bdS_('M12 3A9 9 0 1 0 12 21 9 9 0 1 0 12 3Z')+[-120,-80,-40,0,40,80,120].map(a=>`<path d="M12 5.3V7" fill="none" stroke-width="1.4" transform="rotate(${a} 12 12)"/>`).join('')+bdS_('M12 12L16.6 7.6')+bdF('M12 10.4A1.6 1.6 0 1 0 12 13.6 1.6 1.6 0 1 0 12 10.4Z')],
 ruta:['Ruta','Route',bdS_('M5 19C7 5 14 20 19 6')+'<path d="M5 19C7 5 14 20 19 6" fill="none" stroke="#000" stroke-opacity="0" />'+bdF('M3.4 19A1.8 1.8 0 1 0 6.6 19 1.8 1.8 0 1 0 3.4 19Z')+bdF('M16.6 7.2L20.8 3.4 21.4 9.2Z')],
 pin:['Destino','Destination',bdE('M12 21.5C8.2 17 6 13.6 6 10A6 6 0 0 1 18 10C18 13.6 15.8 17 12 21.5ZM12 7.7A2.3 2.3 0 1 0 12 12.3 2.3 2.3 0 1 0 12 7.7Z')],
 meta:['Bandera de meta','Chequered flag',bdS_('M6 22V3')+[0,1,2,3].map(i=>[0,1,2].map(j=>(i+j)%2===0?bdF(`M${7+i*3} ${4+j*3}h3v3h-3Z`):'').join('')).join('')],
 arena:['Reloj de arena','Hourglass',bdF('M6.2 3H17.8V5.2L13.6 12 17.8 18.8V21H6.2V18.8L10.4 12 6.2 5.2Z')],
 trofeo:['Trofeo','Trophy',bdF('M8 3H16V10.2A4 4 0 0 1 8 10.2Z')+bdS_('M8 5H5V7.2A3 3 0 0 0 8 10.2')+bdS_('M16 5H19V7.2A3 3 0 0 1 16 10.2')+bdF('M11 14H13V17.6H11Z')+bdF('M8 17.6H16V20.6H8Z')],
 estrella:['Estrella','Star',bdF('M12 2.4L14.8 8.8 21.6 9.4 16.4 14 18 20.6 12 17.1 6 20.6 7.6 14 2.4 9.4 9.2 8.8Z')],
 rayo:['Tormenta','Storm',bdF('M13.4 2L5 13.6H10.8L9.4 22 19 9.4H13Z')],
 nube:['Nube','Cloud',bdF('M7 18.4A4.2 4.2 0 0 1 7 10 5.6 5.6 0 0 1 17.6 9 4.7 4.7 0 0 1 17 18.4Z')],
 hangar:['Hangar','Hangar',bdE('M3 21V11Q12 3 21 11V21ZM8 21H16V14H8Z')],
 paracaidas:['Paracaídas','Parachute',bdF('M3 11A9 8 0 0 1 21 11Q16.5 8.6 12 11 7.5 8.6 3 11Z')+bdS_('M3.4 11.4L12 19M12 11.2V19M20.6 11.4L12 19')+bdF('M10.4 20.4A1.6 1.6 0 1 0 13.6 20.4 1.6 1.6 0 1 0 10.4 20.4Z')],
 globo:['Globo aerostático','Hot-air balloon',bdF('M12 2.5C7.6 2.5 5 6 5 9.5 5 12.6 7.6 14.6 9 15.2H15C16.4 14.6 19 12.6 19 9.5 19 6 16.4 2.5 12 2.5Z')+bdS_('M9.2 15.4L10.4 19M14.8 15.4L13.6 19')+bdF('M9.8 19H14.2V21.6H9.8Z')]
};
const bdIcoSvg=(k,x,y,s)=>BD_ICO[k]?`<g transform="translate(${x} ${y}) scale(${s/24})" fill="#fff" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${BD_ICO[k][2]}</g>`:'';
const bdIcoPick=cur=>`<div class="full"><span class="muted" style="font-size:.9rem">${t('…o un icono de aviación (se ven igual en cualquier equipo)','…or an aviation icon (looks the same on every device)')}</span><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${Object.keys(BD_ICO).map(k=>`<button type="button" class="btn sm" data-a="bdico" data-id="${k}" title="${esc(t(BD_ICO[k][0],BD_ICO[k][1]))}" aria-label="${esc(t(BD_ICO[k][0],BD_ICO[k][1]))}" aria-pressed="${cur===k}" style="width:46px;height:46px;padding:5px;display:grid;place-items:center;${cur===k?'outline:2px solid var(--lime,#7ED321);background:#0b3d22':''}"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill="#fff" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${BD_ICO[k][2]}</svg></button>`).join('')}</div></div>`;
