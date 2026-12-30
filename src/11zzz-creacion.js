/* ===== Staff › Creación insignias y banners =====
   Junta las dos herramientas de diseño (antes una en Operaciones › Insignias y otra en Noticias). Abierta a todos los roles de staff (permiso vacío);
   «asignar» a una noticia, tour o evento sigue pidiendo el permiso de esa sección, y siempre se puede descargar el resultado. */
STF['s-creacion']=()=>head(t('Creación insignias y banners','Badge and banner creation'),t('Diseña insignias y banners en un solo sitio. Puedes descargar lo que crees; para asignarlo a una noticia, tour o insignia hace falta el permiso de esa sección.','Design badges and banners in one place. You can download what you create; assigning it to a news item, tour or badge needs that section\'s permission.'))+
  stSub('s-creacion',[['ins',['Insignias','Badges'],bdDisenador],['ban',['Banners','Banners'],bnCard]]);
SPERM['s-creacion']='';TABL['s-creacion']=['Creación insignias y banners','Badge and banner creation'];
{const i=SG.findIndex(g=>g[0]==='s-marca');SG.splice(i<0?SG.length:i,0,['s-creacion',t=>t('Creación insignias y banners','Badge and banner creation'),['s-creacion']])}
