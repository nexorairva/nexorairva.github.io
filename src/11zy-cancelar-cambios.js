/* ===== Cancelar al crear o editar un tour o un evento: siempre se pide confirmación antes de descartar los cambios ===== */
const CXL_={};
A.cxl=(id,el)=>{const box=el.closest('.cxl');if(!box)return;CXL_[id]=box.innerHTML;
  box.innerHTML=`<span style="display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap"><span>${t('¿Seguro que quieres cancelar? Se perderán los cambios.','Cancel for sure? Your changes will be lost.')}</span>${btn(t('Sí, cancelar','Yes, cancel'),'cxlok',id,'bad sm')}${btn(t('No, seguir editando','No, keep editing'),'cxlno',id,'sm')}</span>`};
A.cxlno=(id,el)=>{const box=el.closest('.cxl');if(box&&CXL_[id]!=null)box.innerHTML=CXL_[id]};
A.cxlok=id=>{delete CXL_[id];if(id==='evd'){modal();return}ui.tb=id==='tb'?null:ui.tb;render()};
