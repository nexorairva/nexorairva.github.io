/* Staff › Operaciones › Vuelos: eliminar vuelos del horario (uno o todos). Las reservas y vuelos ya hechos no se tocan. */
A.flxdel=id=>{if(!S.flights.some(x=>x.no===id))return;S.flights=S.flights.filter(x=>x.no!==id);aud('Eliminó vuelo del horario','NXR'+id);done(t('Vuelo eliminado del horario','Flight removed from the schedule'))};
A.flxall=()=>{const n=S.flights.length;if(!n)return;S.flights=[];aud('Eliminó todo el horario',n+' vuelos');done(t('Horario eliminado','Schedule deleted'))};
