/* Tours y eventos de una sola red: campo «Red» (cualquiera / solo IVAO / solo VATSIM) dentro del propio tour o evento (sin cambios de esquema).
   - El remark lleva solo la etiqueta de esa red (IVAOVA/NXR o TEAM/VATSIM-ES) en lugar de las dos.
   - Solo cuentan las etapas / vuelos hechos en esa red (log.platform); si no se sabe la red del vuelo, cuenta como hasta ahora.
   - Staff → Tours → «¿Por qué no cuenta?» indica «voló en X y el tour es solo de Y». */
const redSel=(f,v)=>sel(f,'red',t('Red de vuelo','Flight network'),[['',t('Cualquiera (IVAO o VATSIM)','Any (IVAO or VATSIM)')],['IVAO',t('Solo IVAO','IVAO only')],['VATSIM',t('Solo VATSIM','VATSIM only')]],v||'');
const redPill=o=>o&&(o.red==='IVAO'||o.red==='VATSIM')?'<span class="chip" style="padding:2px 9px;border-color:var(--lime,#7ED321)">'+t('Solo '+o.red,o.red+' only')+'</span>':'';
