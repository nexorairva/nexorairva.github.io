
## IDs de piloto y ficha de piloto

- Formato **NXR + 3 cifras**, desde **NXR101**, contando hacia arriba desde la primera alta. Al asignar uno nuevo el sistema comprueba que no lo use ningún otro piloto (si el staff ha puesto a mano uno más alto, lo salta). Pasados NXR999 sigue con 4 cifras.
- El staff con permiso **Pilotos** puede cambiar el ID de cualquier piloto (Staff → Pilotos → Ficha). Se actualizan en cascada sus vuelos, reservas, tickets, tours y demás registros; no se permiten duplicados.
- La **ficha** muestra todos los datos del piloto. Solo un **Admin** puede editarlos.
- **Base de datos ya creada:** ejecuta de nuevo `supabase/schema.sql` y después **una vez** `supabase/migrations/001_ids_nxr.sql`, que renombra los códigos antiguos (`NX0001`…) a `NXR101`… y actualiza todos los documentos que los mencionan. Haz antes una copia de seguridad.

## Aviso de altas pendientes

Cada vez que alguien se registra, todo el staff con permiso **Pilotos** (Admin y los niveles que lo incluyan) recibe una notificación en la campana: «Nueva alta pendiente de revisión: nombre (ID)», con un botón **Revisar** que abre Staff → Pilotos. En la nube lo crea el disparador `handle_new_user` de `supabase/schema.sql` (vuelve a ejecutarlo para activarlo). No se envía correo: haría falta una función de servidor.

## Rechazo de altas y ajuste de horas
- **Rechazar** una solicitud (o eliminar una cuenta) la borra por completo: perfil, datos y, en modo nube, también el usuario de acceso. La persona tendrá que volver a darse de alta y ya no reaparece al refrescar. En modo nube hay que volver a ejecutar `supabase/schema.sql` (añade la función `remove_pilot`).
- **Horas de vuelo (solo Admin):** en la ficha del piloto, "Ajustar horas de vuelo". Es un ajuste auditable (±, con motivo) que se suma a las horas reales: cambia el total y el rango, pero no los rankings mensuales/de temporada. Queda en auditoría y el piloto recibe un aviso. En la base de datos solo un admin puede modificar `profiles.h_adj`.

## Sin datos de ejemplo, retos y textos legales
- La app arranca **sin tours, eventos, retos, calendario ni noticias de ejemplo**. En modo demo se limpian solos una vez; en modo nube ejecuta `supabase/migrations/002_limpiar_ejemplos.sql`.
- **Staff → Operaciones → Eventos y retos:** formulario "Crear reto" (desafío o misión; mide vuelos, horas, millas, aeropuertos o vuelos largos; periodo, objetivo y recompensa). Los retos y eventos se pueden eliminar. Colección `chall` (reejecutar `schema.sql`).
- **Normativa / términos / privacidad:** texto de hasta 60.000 caracteres o archivo adjunto `.txt`, `.md`, `.html`, `.docx` (se convierte en texto de la web) o `.pdf` (se muestra incrustado, máx. 2 MB).
- **Staff → Administración → Marca:** logos y, debajo, "Fondo de la web" (color claro/oscuro, imagen y velo).
- El mapa del panel del piloto solo muestra su vuelo en curso; al terminarlo queda limpio.

## Aeropuertos, rutas, códigos de vuelo, tema y pie de página
- **Aeropuertos y rutas** (`public/airports.csv`, `public/routes.csv`: es la carpeta que se publica; `data/` solo guarda el original). `tools/build_airports.py` completa el listado con todos los aeropuertos con IATA de OpenFlights (6.737 con coordenadas) y `tools/build_routes.py` descarta las rutas con algún extremo sin coordenadas (quedan 37.406). Regenerar: `python3 tools/build_airports.py airports-extended.dat && python3 tools/build_routes.py data/routes_original.csv`.
- **Código de vuelo = ID del piloto** que reserva (oficial, ruta/charter o libre): `NXR104`, etc. La referencia de la programación se guarda aparte (`sched`).
- **Noticias:** en Staff → Noticias, iconos ✎ (editar) y 🗑 (eliminar, con confirmación).
- **Tema:** arranca en oscuro; el botón ☀/🌙 de la cabecera permite cambiarlo y se recuerda en el navegador.
- **Configuración → Colaboradores:** logos (hasta 12, con enlace opcional) que aparecen en el pie de todas las páginas, sobre «© año NEXORA AIR». Colección `partners` (reejecutar `schema.sql`).

## Menú staff unificado, aeropuertos y presentación
- **Staff → Operaciones → Tours, eventos y retos:** una sola pestaña con sub-pestañas Tours / Eventos / Retos / Remarks. Cada tour y cada evento tiene su propio campo **Remark** (si se deja vacío se usa el general). El calendario se gestiona en Eventos.
- **ID en el alta (opcional):** el piloto puede elegir su ID NXR (3 o 4 cifras, comprobado en vivo) o dejarlo vacío y se le asigna automáticamente el siguiente libre.
- **Portada:** sección «Así funciona» (registro → reserva → vuelo → validación automática) con botón «Quiero unirme»; el aviso legal ya no va en naranja en la portada (queda en el pie y, en versión corta, en el formulario de registro).
- **Web pública de una sola página:** ya no hay pestañas de navegación. La portada incluye el bloque «Descubre NEXORA AIR» con accesos directos a Compañía, Rutas, Pilotos, Normativa y Contacto (el resto de secciones ya tienen su enlace en la propia portada: Salidas, Flota, Destinos, Tours, Noticias y Comunidad); el resto de páginas públicas llevan un botón «‹ Inicio». El portal del piloto y el panel de staff no cambian.
- **Modo mantenimiento:** (Staff → Configuración) quien no es staff, tenga o no sesión, solo ve la pantalla «Estamos en mantenimiento» en toda la web (pública y portal). La ruta `#login` sigue abierta para que el staff pueda entrar.
- **Panel de salidas con vuelos reales:** el panel «Salidas» de la portada muestra primero los vuelos NXR detectados en VATSIM/IVAO (en vuelo y aterrizados en las últimas 48 h, estados «En vuelo» / «Aterrizado») y lo completa con las salidas programadas hasta un mínimo de 10 filas. Los datos llegan por la función `nx_public_flights` (solo indicativo, ruta, avión y estado; visible sin sesión). Requiere ejecutar `supabase/schema.sql` (migración 012).
- **Iconos de redes sociales:** Staff → Redes sociales permite adjuntar un icono PNG propio (se reduce a 128 px) por red; sustituye al icono por defecto en la web pública, el portal y el panel. «Quitar icono» vuelve al de por defecto.
- **Reiniciar catálogo:** Staff → Aeropuertos → «Añadir / importar» → «Reiniciar aeropuertos y rutas» borra las ediciones (`apo`) y las importaciones del navegador y recarga todo desde `public/airports.csv` y `public/routes.csv` (OpenFlights). Para forzar lo mismo en todos los navegadores, cambia la constante `CATV` de `src/03-engine.js`.
- **Staff → Operaciones → Aeropuertos:** pestañas *Catálogo* (los 6.737 aeropuertos, con buscador y paginación), *Red y hubs* y *Añadir / importar*. «Editar / Hub» permite cambiar nombre, ciudad, país, coordenadas y zona horaria, marcarlo como hub principal/secundario y meterlo o sacarlo de la red de NEXORA AIR. Las ediciones del catálogo se guardan en `apo` (reejecutar `schema.sql`). `public/airports.csv` ahora incluye nombre, ICAO y zona horaria (`tools/build_airports.py`).
- **Presentación:** al entrar a la web (una vez por sesión del navegador, y solo en la portada) aparece una pantalla de bienvenida; al pulsar en cualquier parte (o Enter/Espacio) pasa al inicio.

## Presentación animada y eslogan
- La pantalla de bienvenida es dinámica: rutas aéreas animadas con aviones, palabras que aparecen una a una («Conecta. Vuela. Supera.»), eslogan escrito en directo («El piloto vuela, NEXORA AIR hace el resto.»), ticker de funciones y paralaje con el puntero. Respeta `prefers-reduced-motion`.
- En las presentaciones (bienvenida y portada) se habla de «redes de vuelo» en vez de nombrar VATSIM/IVAO. La pestaña Compañía no se ha tocado.

## Descargas y certificados

- Pilotos: la pestaña **Competición** pasa a llamarse **Estadísticas**. Nueva pestaña **Descargas** con subpestañas Libreas, Documentos, Logos y Certificados.
- Staff (Descargas en el menú, permiso `operaciones`): añade, edita o elimina archivos de las tres secciones. Se puede adjuntar un archivo o pegar un enlace externo (Drive, MEGA…) para archivos muy pesados. Los pilotos reciben una notificación al publicar.
- Con Supabase los archivos se guardan en el bucket público `downloads` (máx. 50 MB); en modo demo van dentro del navegador (máx. 1,5 MB). Vuelve a ejecutar `supabase/schema.sql` para crear la colección `dl` y el bucket.
- Certificados: se generan solos al completar un tour, evento o desafío, con felicitación de la aerolínea, y se descargan en PNG o PDF.

## Seguimiento en VATSIM / IVAO reales

- Se ha eliminado el simulador de vuelo del modo demo y la importación simulada de OFP. En el caso operacional solo queda el botón **Generar briefing con SimBrief** (con ruta, avión, indicativo `NEXO…` y remarks ya rellenos).
- **Opciones del briefing:** en el caso operacional, desplegable «Opciones del briefing» (pasajeros, nivel de vuelo, alternativo, índice de coste y ruta). Todo está en **Auto** por defecto: lo vacío no se envía y SimBrief lo calcula; siempre se envían las unidades en kg. Se guardan en la reserva (`sbOpt`) y viajan en el enlace de SimBrief. El enlace usa la dirección documentada `https://dispatch.simbrief.com/options/custom` (constante `SB_BASE` en `src/03-engine.js`). La carga (`cargo`) no se pide hasta confirmar su unidad en SimBrief.
- **Mapa de vuelos en directo interactivo** (`src/08b-core.js` + `src/11j-mapa.js`): zoom con los botones +/−/⌂, Ctrl + rueda (o pellizco del trackpad), pellizco en pantalla táctil y doble clic; se arrastra para mover. Al tocar un avión (o su fila en la tabla) se abre su ficha: indicativo, red, ruta, aeronave, altitud, velocidad, progreso, distancia restante y tiempo de llegada estimado. El zoom y la selección se conservan al refrescarse los datos; Esc o tocar el fondo cierran la ficha. El nombre del piloto solo aparece donde el mapa ya muestra nombres.
- **Países en el mapa:** el mapa dibuja países con relleno verde, fronteras y costas (Natural Earth 110m, TopoJSON de `world-atlas`). El despliegue (`.github/workflows/pages.yml`) descarga `public/geo/countries-110m.json`; si no está, el navegador lo pide a jsDelivr, y si tampoco llega, se mantienen los puntos de siempre.
- **Con Supabase (producción): seguimiento desde el servidor, sin depender de ninguna web abierta.** `supabase/schema.sql` crea una tarea de `pg_cron` que cada minuto pide a VATSIM e IVAO su listado público (con `pg_net`) y:
  1. reconoce todo vuelo con indicativo **NXR…** (NEXO es solo el indicativo de radio, no se usa para reconocer vuelos) cuyo ID de VATSIM/IVAO (Mi perfil) pertenece a un piloto **activo**;
  2. lo sigue (despegue, millas, última posición) y lo enlaza con una reserva (o charter) activa del piloto **en esa misma red** —si hay varias, gana la de misma salida y llegada; si ninguna coincide, la más reciente y el vuelo irá a revisión por ruta distinta—, pasándola a «en vuelo» con check-in automático. El enlace se reintenta cada minuto hasta que el piloto presenta su plan de vuelo;
  3. cuando el vuelo se cierra en la red (deja de aparecer en el listado durante 3 minutos seguidos) escribe el vuelo en el Logbook y cierra la reserva. Si no cuadra (sin plan de vuelo, salida o llegada distintas de la reserva, no aterrizó, otro destino, duración muy corta, avión fuera de la flota) queda **en revisión** del staff. Un vuelo sin reserva también se registra.
  4. avisa al piloto y la web le suma los puntos al abrirla (los vuelos del servidor llevan `src='net'`).
- Para activarlo: ejecuta `supabase/schema.sql` y, si el script avisa, activa las extensiones **pg_cron** y **pg_net** en *Database → Extensions* y vuelve a ejecutarlo. Las direcciones de las redes están en la tabla `net_cfg` (se pueden cambiar o desactivar); las sesiones detectadas, en `net_sessions` (visibles para el staff).
- **Sin Supabase:** la web arranca vacía (sin cuentas ni datos de ejemplo) y avisa de que no hay base de datos conectada. Solo para pruebas existe un interruptor oculto (`?demo=1`) que carga datos de ejemplo; la web no consulta ninguna red por su cuenta.
- **Límite de IVAO:** el listado *whazzup* solo puede descargarse una vez cada 15 s (si no, bloquean la IP). El servidor lo pide una vez por minuto y nunca más de una vez cada 20 s por red. No consultes ese listado a mano ni lo añadas a otras herramientas desde la misma IP.
- **Integraciones y diagnóstico:** el servidor usa la integración dada de alta en *Staff › Integraciones* cuyo nombre o dirección contenga «VATSIM» o «IVAO» (dirección y credencial, con el nombre de cabecera indicado, p. ej. `apiKey`); si no hay, `net_cfg`. En esa misma página, el panel «Seguimiento de las redes (servidor)» muestra el último HTTP, cuántos pilotos hay en la red, cuántos indicativos NXR ve, cuántos reconoce y los que no (con su ID). Si ya tenías instalada la versión anterior, ejecuta `supabase/migrations/004_seguimiento_integraciones.sql`. El ID de red se compara solo por sus dígitos y valen pilotos Activos e Inactivos.
- Limitaciones: el listado de IVAO puede exigir clave (cabeceras en `net_cfg.headers`); sin coordenadas de aeropuertos en la base, el aterrizaje se deduce de la velocidad en la última posición y de que el destino del plan coincida con la reserva.


## Integraciones (staff)

La pestaña **Integraciones** (permiso `sistema`) arranca vacía: no hay nada preintegrado. El administrador da de alta a mano los procesos o servicios que quiera (nombre, tipo, dirección, cabecera y credencial opcionales, notas y estado), los edita, los elimina y, si tienen dirección, pulsa **Comprobar** para consultarla de verdad desde el navegador (algunos servicios no admiten consultas desde el navegador y saldrán «con error»). La credencial no se muestra nunca. `supabase/migrations/003_limpiar_integraciones.sql` borra las integraciones de ejemplo de bases ya creadas (la web también las descarta al cargar).

## Sin datos ni procesos simulados

- Se han retirado los vuelos simulados del mapa, las cuentas de demostración y el tiempo de vuelo aleatorio. El mapa de **vuelos en directo** solo muestra pilotos que VATSIM/IVAO está viendo ahora, en su **posición real** (el servidor la guarda en la reserva cada minuto mientras vuela). Una reserva sin conexión en la red no aparece en el mapa ni avanza sola.
- Datos de ejemplo solo con `?demo=1` (o `localStorage nx-demo=1`), pensado para pruebas.

## Mapa ampliado y conectados en Discord

- La portada muestra el mapa en vivo a todo el ancho, bajo el texto de bienvenida.
- **Conectados en Discord**: en *Staff › Redes sociales*, edita la red Discord y rellena «ID del servidor». En Discord: *Ajustes del servidor › Widget › Activar widget del servidor*. La web consulta `discord.com/api/guilds/<ID>/widget.json` y muestra solo los miembros en línea cuyo apodo contiene su ID (p. ej. «Ana NXR103»), validado contra los pilotos reales. La web pública enseña solo el ID; el portal del piloto añade nombre y estado. Límites del widget: máximo 100 miembros y solo los conectados.

## Recordarme al iniciar sesión

El formulario de acceso (modo nube) tiene la casilla «Recordarme en este dispositivo». Marcada (por defecto), la sesión se guarda en el dispositivo y el correo se rellena solo la próxima vez; sin marcar, la sesión se cierra al cerrar el navegador. La contraseña nunca se guarda en la web: el campo mantiene `autocomplete="current-password"` para que el gestor de contraseñas del navegador ofrezca guardarla.

## Secciones nuevas del staff

- **NOTAM** (Noticias): avisos operativos con inicio y fin; se muestran en la portada y en el portal mientras están vigentes.
- **Transferir horas** (Pilotos, solo administradores): ajuste directo o traspaso entre pilotos, con motivo, aviso al piloto y registro en auditoría.
- **Exportar** (Pilotos): CSV de usuarios (sin correos ni contraseñas) y de vuelos.
- **Actividad** (Pilotos): último vuelo, días sin volar y horas de los últimos 30 días; botón «Recordar».
- **Reportes** (Revisión y soporte): historial de vuelos con filtros y CSV.
- **Insignias** (Staff › Operaciones; antes «Recompensas»): catálogo único con nombre, descripción, puntos, XP e imagen PNG opcional. Se elige en el desplegable «Insignia» al crear un tour, evento, reto o vuelo (se copian sus puntos y XP). Al completarlo, el piloto recibe una medalla en su perfil y un certificado profesional con los logos de NEXORA AIR, con miniatura, vista ampliada y descarga en PNG/PDF. Ya no hay campo libre de insignia en los formularios.
- **Seguimiento**: en el mapa el vuelo marca 100 % en cuanto está parado (≤30 kt) a menos de 15 nm del destino, sin esperar a la desconexión. Las reservas guardan también el código OACI (`fromI`/`toI`) y el servidor compara con él, porque el catálogo puede usar IATA y las redes de vuelo OACI; el aviso de «aeropuerto distinto» indica ambos códigos. Requiere ejecutar `supabase/schema.sql` (migración 015).
- **Buscar por OACI**: los campos de aeropuerto (charter, etc.) aceptan también el código OACI de los aeropuertos del catálogo que solo estaban por IATA (p. ej. LERS = REU); la lista de sugerencias muestra el OACI.
- **Aeronave obligatoria por categoría** (tours y eventos): además de un modelo concreto, el staff puede exigir una categoría: ultraligeros, ligeros (hasta 7 t), medios, heavy, superheavy, turbohélice o pistón (`src/02e-aircraft-class.js`; los modelos nuevos se clasifican por plazas y velocidad si no están en las listas). En tours solo cuentan los vuelos con una aeronave válida y en eventos solo se pueden vincular esos vuelos. El staff la elige al crear el evento o tour y puede cambiarla en un evento con el botón «Fechas».
- **Retos por tipo de avión** (Staff › Retos): un reto o misión puede exigir una aeronave o categoría (la misma lista que en tours y eventos), y hay dos métricas nuevas: «modelos de avión distintos» y «categorías de avión distintas». Solo cuentan los vuelos que cumplen la aeronave exigida; el piloto la ve en la tarjeta del reto. Sin migración.
- **Fechas de eventos y tours** (Staff › Tours, eventos y retos): día de inicio y de fin (UTC) al crear un evento (con botón «Fechas» para cambiarlas después) y al crear o editar un tour (obligatorias salvo en tours permanentes). Los pilotos ven el periodo y el estado (Próximamente / Abierto / Finalizado); un tour solo admite inscripción dentro de sus fechas y solo cuentan los vuelos hechos dentro del periodo; el calendario global muestra inicio y fin. Va dentro de los propios registros, sin migración.
- **Avión propio** (reservar ruta y charter): dos recuadros independientes, «Aeronave de la flota» (lista, por defecto «Ninguna») y «Aeronave propia» (se escribe el modelo y se autocompleta con el catálogo; en rutas solo los que alcanzan la distancia). Solo se puede usar uno: si se rellenan los dos, ninguno o un modelo desconocido, sale un emergente que explica qué hacer y no se reserva. La reserva guarda `own:true`; el seguimiento usa el modelo de la reserva. Los vuelos programados siguen con el modelo que fija el staff.
- **Rangos editables** (Staff › Pilotos › Rangos por horas): el staff cambia las horas mínimas de cada rango (cada uno debe pedir más que el anterior) o vuelve a los valores de fábrica. Se guarda en la colección `rankCfg` (migraciones 017 y 018) y el rango de los pilotos se recalcula con sus horas.
- **Recuperar contraseña** (pantalla de acceso, modo nube): «¿Has olvidado tu contraseña?» envía por Supabase Auth un correo con enlace; al abrirlo la web pide la nueva contraseña (mín. 8). Requiere que `https://nexoraair.com` esté en Supabase › Authentication › URL Configuration (Site URL y Redirect URLs).
- **Stands en aeropuertos** (Staff › Aeropuertos › Editar): casilla «Tenemos stands de NEXORA AIR» y detalle opcional, para cualquier aeropuerto (hub o no). Se muestra con una etiqueta en las listas del staff, en la columna Stands de Destinos, en los hubs de la portada y en el caso operacional del piloto si la salida o el destino los tienen. Se guarda dentro del propio registro del aeropuerto (`ap` / `apo`), sin migración.
- **Modelos de aeronave** (Staff › Flota): además de los modelos base se pueden añadir tipos de una lista de ~80 designadores OACI (A320, B77W, A359, AT76…), de los 209 **perfiles de SimBrief** (`data/simbrief_aircraft_types.csv`; si no tenemos datos típicos se abre el formulario prerrellenado con código, modelo y fabricante estimado para completar alcance, crucero y asientos) o crear uno a mano (código, fabricante, modelo, alcance, crucero, asientos). Los cinco modelos base también se pueden editar o eliminar (si no están en uso). Se guardan en la colección `types` (migración 016) y aparecen al dar de alta aeronaves, en charter y en la flota pública.
- **Guía administrativa** y **Calendario administrativo** (Administración): manual interno y fechas del staff.
- **Portal del piloto › Ayuda**: *Tutoriales* (los gestiona el staff en Noticias; texto y hasta 6 vídeos por enlace: YouTube, Vimeo o .mp4 https), *Sugerencias* (tickets con categoría `sug`) y *Enlaces de interés* (el staff añade páginas útiles en Noticias; los pilotos las abren desde Ayuda). Requiere ejecutar `supabase/schema.sql` (migraciones 013 y 014).
- **Remarks**: cada tipo de vuelo muestra el suyo con botón de copiar en su sección (Rutas, Charter, Tours y Eventos); SimBrief ya los lleva rellenos. Se editan en Staff › Tours, eventos y retos › Remarks.

Base de datos: ejecuta `supabase/schema.sql` (o `migrations/008`) para dar de alta las colecciones nuevas.

## Alta: ID elegido y correos

- En el registro el piloto elige su ID (NXR + 3 o 4 cifras). La pantalla lo comprueba en vivo y no deja enviar la solicitud hasta que sea válido y esté libre; el servidor lo vuelve a comprobar (`nx_code_free` y `handle_new_user`).
- **Correos** (solicitud recibida en revisión y alta aprobada): se envían por Resend desde la base de datos. Pasos: crea una cuenta en resend.com, verifica tu dominio y crea una clave de API; en Staff › Integraciones añade una integración con dirección `https://api.resend.com/emails`, la clave como credencial y el remitente (por ejemplo `NEXORA AIR <avisos@tudominio.com>`). Sin esa integración no se envía nada y las altas funcionan igual. Ejecuta `supabase/schema.sql` (o `migrations/009`).

### Correo desde el hosting (cPanel), sin Resend

1. En cPanel › Cuentas de correo electrónico crea `altas@tudominio`.
2. Sube `tools/enviar-correo.php` a `public_html/nexora-mail/` (Administrador de archivos) y edita arriba `$TOKEN` (clave larga y secreta) y `$FROM`.
3. En Staff › Integraciones añade una integración con la dirección `https://tudominio/nexora-mail/enviar-correo.php`, la clave como credencial y el remitente `NEXORA AIR <altas@tudominio>`.
4. Ejecuta `supabase/schema.sql` (o `migrations/010`). Comprueba en cPanel › Email Deliverability que SPF y DKIM del dominio estén correctos para que no caiga en spam.

La integración de correo es la que tiene el campo «Remitente» relleno; sirve cualquier dirección que acepte el mismo JSON (Resend, este script, Apps Script…).

## Espacio de la base de datos (pg_net)

`net._http_response` (la guarda pg_net) puede llegar a ocupar cientos de MB porque cada minuto se descarga el listado completo de VATSIM e IVAO. `nx_net_poll` borra cada respuesta en cuanto la procesa y las huérfanas a los 10 minutos (`migrations/011`). Para vaciarla a mano: `truncate table net._http_response;`.
- **Hombreras de rango:** cada rango muestra su hombrera aeronáutica (1 a 4 barras doradas; el rango máximo añade una estrella) junto al nombre, en la tarjeta de piloto, el perfil y el editor de rangos del staff.
- **Retos (antes «Logros»):** los 8 logros pasan a ser retos base de por vida (3 ocultos, con nuevas métricas de vuelos nocturnos y dobletes). La pestaña Retos separa los conseguidos (tarjeta destacada con medalla) de los pendientes (borde discontinuo, barra de progreso). El staff puede conceder o quitar a mano cualquier reto o título desde la fila del piloto (botón «Reto») si falla un reporte de vuelos u horas. Nuevo periodo «Permanente» para crear retos de por vida.
- **Seguridad dentro de Roles y permisos:** los admin editan la longitud mínima de contraseña, los intentos fallidos y los minutos de bloqueo (colección secCfg, migración 019). El resto de reglas se muestran como información.

## Licencia
Todos los derechos reservados (ver [LICENSE](LICENSE)). El código y el diseño no pueden copiarse ni reutilizarse sin permiso por escrito.
