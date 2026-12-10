/* Flota: «Volar este avión» filtra la lista de vuelos por el tipo de aeronave y lleva a ella (portal si hay sesión, web pública si no). */
Object.assign(A,{flyac:id=>{ui.fl.type=id;go(S.session?'p-vuelos':'operaciones')}});
