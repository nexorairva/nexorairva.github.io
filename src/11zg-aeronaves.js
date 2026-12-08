/* ----- «Aeronave propia»: al pulsar un código de la lista de ayuda se rellena el recuadro y se deja vacía la aeronave de la flota ----- */
Object.assign(A,{
 acpick:(k,el)=>{const f=el&&el.closest('form');if(!f)return;const o=f.querySelector('[name=own]'),r=f.querySelector('[name=reg]'),i=acInfo(k);if(!o||!i)return;
   o.value=k+' · '+i.mf+' '+i.n;if(r)r.value='';const d=el.closest('details');if(d)d.open=false;o.focus();toast(t('Aeronave propia: ','Own aircraft: ')+k)}
});
