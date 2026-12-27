# NEXORA AIR VA · Manual del programador

Documento para quien herede o amplíe la plataforma. Explica **qué hace cada pieza, dónde está y dónde tocar** para cambiarla. Complementa al `README.md` (funciones de cara al usuario/staff) y a `docs/SEGURIDAD.md` (límites de seguridad conocidos).

> Datos de la organización: aerolínea virtual sin ánimo de lucro · ICAO `NXR` · IATA `ND` · callsign `NEXO` · dominio `nexoraair.com` · web en ES/EN.
> Texto público/legal: solo se habla de «redes de vuelo para la simulación aérea».

---

## 1. Visión general

La web es una **aplicación de una sola página (SPA) sin framework ni dependencias de build**. Todo el código de la interfaz está en JavaScript/HTML/CSS «a mano», repartido en ficheros de `src/` que un script (`build.sh`) **concatena en orden alfabético** para generar un único `public/index.html`.

```
Navegador ──► GitHub Pages (public/ estático, nexoraair.com)
   │
   ├──► Supabase (Irlanda): Auth + Postgres (RLS) + Storage + Edge Function `wx` + pg_cron
   │        └─ pg_cron/pg_net consulta VATSIM e IVAO cada minuto y valida vuelos
   │
   └──► Raiola Networks (PHP): api.nexoraair.com
            ├─ simbrief-firma.php  (firma del enlace a SimBrief; la clave vive SOLO aquí)
            └─ simbrief-clave.php  (guarda la clave API de SimBrief)
        + correo/DNS del dominio
```

- **No hay servidor propio de la app**: la lógica corre en el navegador; la base de datos protege con RLS.
- **Dos modos**: *nube* (Supabase configurado en `public/config.js`) o *local* (sin config: todo en `localStorage`, útil para desarrollar).
- **Modo demo** `?demo=1` carga datos de ejemplo y permite entrar como admin (`A.demo('NXR101')`) o piloto (`A.demo('NXR102')`). No existe para usuarios finales; es para pruebas.

---

## 2. Estructura del repositorio

| Ruta | Qué es |
|---|---|
| `src/` | **Código fuente real** (lo que se edita). |
| `public/` | Carpeta publicada. `index.html` se **genera** (no editar a mano). Contiene también `config.js`, `airports.csv`, `routes.csv`, `airport-info.json`, `geo/`, `img/`, `fonts/`, `vendor/supabase.min.js`, `robots.txt`, `sitemap.xml`. |
| `supabase/schema.sql` | Esquema completo de la base de datos (tablas, funciones, RLS). Idempotente: se puede relanzar. |
| `supabase/migrations/001…023_*.sql` | Cambios incrementales aplicados con el tiempo (ver §7). |
| `supabase/functions/wx/` | Edge Function que sirve METAR/TAF. |
| `tools/` | `build_airports.py`, `build_routes.py` (regeneran los CSV), `enviar-correo.php` (plantilla de envío de correo desde hosting). |
| `data/` | Originales y datos de importación (p. ej. `tours_iniciales.json`, `tours_2027.json`). |
| `docs/` | `SEGURIDAD.md`, este manual, dossier maestro y tablero de marca. |
| `.github/workflows/pages.yml` | Despliegue automático a GitHub Pages en cada push a `main`. |
| `build.sh` | Construye `public/index.html`. |
| `README.md` | Documentación funcional larga. |

### 2.1 Cómo se construye (`build.sh`)
1. `cat src/*` (orden por nombre, `LC_ALL=C`) → `public/index.html`.
2. Inserta al principio el `<head>` (SEO, Open Graph, JSON-LD, `<script src="config.js">`) y el `<noscript>`.
3. Añade `</body></html>` al final.

**Consecuencia importante:** el **orden alfabético de los ficheros es el orden de ejecución**. `01-head.html` (CSS) va primero, `12-boot.html` último. Un fichero solo puede usar lo que definen los anteriores *en el momento de ejecutar*; las funciones llamadas más tarde (al pulsar, al renderizar) sí pueden estar en ficheros posteriores. Si un `A.algo=` se ejecuta antes de `const A`, da «A is not defined» (lección aprendida: ponerlo en un fichero posterior a `10-actions-forms.js`).

### 2.2 Despliegue
- Push/merge a `main` → workflow `pages.yml`: `sh build.sh`, escribe `public/config.js` desde las *variables del repositorio* `SUPABASE_URL` y `SUPABASE_ANON_KEY`, y publica `public/`.
- Si falla con «Deployment failed, try again later» es un error transitorio de GitHub: relanzar con `gh run rerun <id>`.
- **Siempre ejecuta `sh build.sh` y sube también `public/index.html`** en el commit (el repositorio lo versiona).
- Flujo de trabajo: rama desde `origin/main` → commit → PR a `main` → merge → despliegue.

---

## 3. Arquitectura de la aplicación (`src/`)

### 3.1 Mapa de ficheros
| Fichero | Contenido |
|---|---|
| `01-head.html` | `<style>` completo (variables CSS, tema oscuro/claro, componentes) y plantilla base. **Aquí se cambia el aspecto.** |
| `02-data-state.js` | Datos base (`TYPES` aviones, `AP0` aeropuertos de la red, `FL0` vuelos oficiales, `RANKS`, remarks `REM_*`), estado `S`, `seed()`, `stats(pid)`, `save()`, `settle()` (puntos/XP/insignias), modo `DEMO`. |
| `02b-cloud.js` | Sincronización con Supabase: `cloudStart/Pull/Push`, listas `CAR`, `COBJ`, `CATS`, `PSTRIP`. |
| `02c-aircraft.js`, `02d-simbrief-types.js`, `02e-aircraft-class.js` | Catálogo de aeronaves, equivalencias SimBrief y clases (`cat:UL/L/M/H/J/TP/PI`; `acTags`, `acReqOk`). |
| `03-engine.js` | Motor: distancias, tiempos, reservas (`rt()`, `apI`, `sbLink`), notificaciones, validación de vuelos. |
| `04-public-views.js` | Páginas públicas (inicio, compañía, flota, destinos…). |
| `05-portal-views.js`, `07-portal-views-2.js` | Vistas del portal del piloto (panel, vuelos, reservas, tours `vPTours`, logbook…). |
| `06-routes-charter-fleet-tours.js` | Rutas, charter, flota y editor de tours (`toursPanel`). |
| `08-staff-views.js`, `08b-core.js`, `08c-views.js`, `08d-pilot-file.js` | Panel de staff. `08b-core.js` define **permisos (`SPERM`), grupos de menú (`SG`, `PG`, `PTG`), `TABL`, `can()`, `isAdmin()`**. `08c-views.js` = Resumen (`vSDash`) y listados. `08d` = ficha del piloto. |
| `09-router.js` | Mapas de rutas `PUB`/`POR`/`STF`, `render()`, cabecera/pie, tema, barra de redes. |
| `10-actions-forms.js` | **Objetos `A` (acciones de clic) y `F` (envío de formularios)**. |
| `11-actions-extra.js` … `11z4-…` | Extensiones por funcionalidad (ver §3.5). |
| `12-boot.html` | Arranque: carga de estado, `cloudStart`, primer `render()`. |

### 3.2 Estado global `S`
Objeto único (`S`) con todo: `pilots, flights, fleet, tours, res (reservas), log (logbook), tx (puntos), notes (notificaciones), tickets, inc (incidentes), news, events, cal, chall (retos), rew (insignias), partners, dl (descargas), tut, lnk, ap (aeropuertos de la red), apo (ediciones de aeropuertos), docs (normativa/términos/privacidad), remarks, rankCfg, secCfg, audCfg, brand, routeCodes, maint…`

Se guarda con `save()`: en modo nube dispara `cloudSaveSoon()`; en local escribe `localStorage`.

### 3.3 Render y eventos
- `render()` (en `09-router.js`) lee `location.hash`, decide vista y vuelca HTML en `#app`. **Todo se repinta como cadena HTML** (plantillas con backticks).
- **Eventos delegados**: un elemento con `data-a="nombre"` ejecuta `A.nombre(...)` al clic; un `<form data-f="nombre">` ejecuta `F.nombre(...)` al enviar. Por eso para añadir un botón: `btn(texto,'accion','arg')` + `A.accion=…`.
- Helpers de uso común: `render, done, toast, uid, esc` (escapar HTML **siempre** con datos de usuario), `t(es,en)` (texto bilingüe), `head, card, tbl, btn, pill`, `aud()` (auditoría interna), `modal()`, `err`, `can(perm)`, `isAdmin`, `me()`, `fd/fdt`, `saveBlob`, `stats(pid)`, `realPilots()`.
- **Idiomas**: todo texto visible debe ir como `t('español','English')`.

### 3.4 Rutas (hash sin barra)
Definidas en `src/09-router.js`:
- `PUB` (públicas): `inicio, compania, flota, destinos, rutas, operaciones, tours, pilotos, noticias, normativa, contacto, registro, login, redes`.
- `POR` (portal piloto, requiere sesión): `portal, p-ops, p-vuelos, p-reservas, p-caso, p-rutas, p-charter, p-logbook, p-stats, p-perfil, p-logros, p-rankings, p-desafios, p-misiones, p-tours, p-eventos, p-calendario, p-noticias, p-soporte, p-incidentes, p-normativa, p-libreas, p-documentos, p-logos, p-certificados, p-redes`.
- `STF` (staff): `s-dash, s-pilotos, s-operaciones, s-tours, s-rutas, s-contenido, s-aeropuertos, s-flota, s-charter, s-revision, s-incidentes, s-tickets, s-descargas, s-noticias, s-normativa, s-redes, s-integraciones, s-marca, s-roles, s-guiaadm, s-auditoria, s-auditorias…`

**Añadir una página de staff nueva:**
1. Escribe `function vSMiPagina(){ return head(...)+... }`.
2. `STF['s-mipagina']=vSMiPagina;`
3. Permiso: `SPERM['s-mipagina']='operaciones'` (o `'admin'`, `'sistema'`, `''` = cualquiera de staff).
4. Menú: añade la clave a un grupo de `SG` (`sgAdd('s-marca','s-mipagina')` desde un fichero posterior) y etiqueta en `TABL['s-mipagina']=['Español','English']`.
Ejemplo real: `11z3-auditorias.js`.

### 3.5 Extensiones `11*` (qué hace cada una)
| Fichero | Funcionalidad |
|---|---|
| `11b-actions-new.js` | Acciones nuevas generales (reservas, charter, etc.). |
| `11c-cloud-actions.js` | Acciones que dependen de la nube (alta, recuperación, borrado de pilotos). |
| `11d-pilot-actions.js` | Acciones del piloto (perfil, ajustes). |
| `11e-airports.js` | Catálogo de aeropuertos: `APX` (global desde `airports.csv`, clave IATA, `[5]`=ICAO), `ICX`, edición `apo`, importar/reiniciar. |
| `11f-intro.js` | Intro/animación de bienvenida. |
| `11g-downloads.js` | Descargas (libreas, documentos, logos, certificados), subida a Storage `downloads`, script de reparto de rejilla. |
| `11h-network.js` | Datos de redes (VATSIM/IVAO) y vuelos detectados. |
| `11i-integraciones.js` | Integraciones configurables por staff (API, webhook, feed, servicio…). |
| `11j-mapa.js` | Mapa del vuelo en curso. |
| `11k-discord.js` | Envío de noticias a Discord. |
| `11l-aviso.js` | Aviso/banner global. |
| `11m-staff-extra.js` | Funciones extra del staff (pilotos, rangos, reportes…). El más grande. |
| `11n-portal-extra.js` | Extras de portal + tutoriales. |
| `11o-modelos.js` | Modelos de aeronave editables. |
| `11q-retos-editables.js` | Retos editables. |
| `11r-bienvenida.js` | Mensaje de bienvenida. |
| `11s-metar.js` | METAR/TAF (llama a la Edge Function `wx`). |
| `11t-resumen-vuelo.js` | Resumen tras el vuelo + mapa de ruta. |
| `11u-aeropuertos-info.js` | Ficha de aeropuerto (`airport-info.json`). |
| `11v-carnet.js` | Carnet de piloto (ID card). |
| `11w-vap.js` | VAP / pase de abordar. |
| `11x-recomendados.js` | Recomendaciones de vuelos. |
| `11y-organigrama.js` | Organigrama de la compañía. |
| `11y2-reloj.js` | Reloj UTC. |
| `11z-guia.js` | Guías integradas (pilotos y administración): **aquí se actualiza el texto de ayuda**. |
| `11z2-simbrief-api.js` | Integración SimBrief con firma (ver §6). |
| `11z3-auditorias.js` | Auditorías VATSIM/IVAO: requisitos, PDF, CSV, cuenta atrás y alertas en Resumen. |
| `11z4-tours-importar.js` | Importador JSON de tours + modal de etapas (`A.tourtog`). |

**Tours: remark y LEG.** Cada tour lleva su remark (`RMK/TOUR <nombre>`; si no tiene nombre propio se usa el del tour) y cada etapa añade `LEG N` (N = posición de la etapa, desde 1): `RMK/TOUR OPERACION NAVIDAD LEG 3`. `tourProg` (`02-data-state.js`) cuenta una etapa solo si el vuelo completado tiene la ruta de la etapa **y** su `log.rmk` (remark real del plan, leído de IVAO/VATSIM) contiene el remark del tour y `LEG N` con la N de esa etapa; sin remark no cuenta. Los vuelos anteriores a `TOUR_RMK_DESDE` (13/12/2026 00:00, Madrid) siguen contando solo por ruta para no quitar etapas ni certificados ya logrados. `remOf` añade el `LEG N` al remark de la reserva (y lo guarda en `r.leg` mientras la reserva está viva); la etapa se elige como la primera pendiente que coincide con la ruta. La reserva desde la ventana de etapas (`A.tourtog` → `openRoute(a,b,mask,tourId)`) abre «Reservar ruta» solo con las aeronaves que cumplen el requisito del tour.

**Editor de reportes y remark (Admin).** «Editar reporte» (`11zv-reportes-admin.js`) incluye el remark del plan de vuelo (`log.rmk`). Sirve para ayudar a un piloto que olvidó ponerlo cuando el vuelo está bien hecho: si está inscrito en un tour cuya etapa coincide con la ruta, sugiere el remark con su `LEG N` y un botón lo rellena. Queda en la auditoría (con el remark anterior y el motivo) y avisa al piloto si se marca. El progreso del tour se recalcula solo.

**Lectura tolerante del remark de tour.** `tourRmkOk` (`src/02-data-state.js`) compara el remark sin mayúsculas, acentos, espacios ni signos (`rmCmp`) y lee el número de etapa con `rmLegs`: valen `LEG3`, `LEG 3`, `LEG-3`, `LEG: 3`, `LEG Nº3`, `L E G 3` y `ETAPA 3`. El nombre del tour vale con otros espacios o guiones y con o sin «TOUR» delante. Sigue sin contar: sin remark, otro tour, otro número de etapa (`LEG 13` no es la 3) o `LEGACY 3`.

**Etapas de tour sin reserva.** Al pulsar la siguiente etapa, `openRoute` (con tour) muestra el formulario `tsb` («Plan de vuelo de la etapa») en lugar de reservar: elige aeronave, y `F.tsb` (`src/11-actions-extra.js`) no crea reserva; construye un objeto temporal, abre SimBrief con `sbLink` (ruta, indicativo y remark del tour con `LEG n`) y muestra el remark para copiar. El vuelo lo detecta el servidor sin reserva (se valida solo) y la etapa cuenta por ruta + remark con LEG, como siempre.

**Reservas sin elegir la red (migración 045).** Ya no se pide IVAO/VATSIM al reservar rutas, vuelos oficiales, charter ni vuelos libres: la reserva se crea con `platform:''` y el servidor la rellena al detectar la conexión (`nx_net_ingest`). `nx_find_res` enlaza por piloto + ruta exacta, sin exigir la red (si hay varias, prefiere la de la misma red, luego la más reciente). En la web, `netCard` muestra los dos IDs si no hay red, y el botón «Cambiar a…» solo sale en reservas antiguas que ya tenían red. La «plataforma preferida» del perfil se mantiene. Hay que ejecutar la migración en Supabase.

**Etapas voladas fuera de orden.** `tourProg` (`src/02-data-state.js`) cuenta las etapas en orden, pero un vuelo con remark `LEG n` posterior al corte (`TOUR_RMK_DESDE`) ya no necesita ser posterior a la etapa anterior: si se vuela la 4 antes que la 3 se guarda en `g.fuera` y pasa a contar solo en cuanto se completa la 3. Los vuelos anteriores al corte (13/12/2026 00:00 Madrid) cuentan solo por ruta y también fuera de orden; los posteriores necesitan el remark con `LEG n`. Siempre se exige que el vuelo sea posterior a la inscripción en el tour. La ventana de etapas avisa («Volada fuera de orden: LEG 4…») y la tabla de pilotos del tour muestra «+n fuera de orden». Un mismo vuelo no puede contar para dos etapas.

**Vuelos desde el inicio del tour.** `tourProg` cuenta cualquier vuelo desde el inicio del tour (`tr.from`), aunque el piloto se haya inscrito después; si el tour no tiene fecha de inicio, cuenta desde la inscripción. Sigue haciendo falta estar inscrito para que el tour aparezca en el perfil.

**Tarjetas de la flota para visitantes.** `acCard` (`src/06-routes-charter-fleet-tours.js`): sin sesión no se muestra «Volar este avión»; en su lugar sale la frase «Únete y disfruta de nuestros colores» (`.fc-j`) y, al lado, «Galería de fotos» (`A.gal`) si el avión tiene fotos (aunque sea una). Con sesión no cambia: «Volar este avión» y «Galería» si hay más de una foto.

**Flujo operacional (Compañía).** `vCompania` (`src/04-public-views.js`) explica en una frase cada forma de empezar a volar (ruta con reserva, tour sin reserva con SimBrief directo, charter) y, debajo, el final común: vuelas en IVAO o VATSIM, se valida solo, sumas horas y puntos. Las tarjetas no llevan pasos numerados (`fl[i][1]` vacío); si se rellena, se pintan.

**País en el pasaporte.** `ppCC(icao)` (`src/11zs-pasaporte.js`) devuelve el código de país de un aeropuerto: el de la VA (`S.ap[c][2]`) si está dado de alta y, si no, el del catálogo global `airports.csv` (`APX`, índice 3 = nombre del país en inglés) convertido con `PP_CC` (237 nombres → ISO 3166-1 alfa-2, comprobados contra el CSV). Antes solo contaban los aeropuertos dados de alta en la VA, por eso un piloto que volaba a Helsinki, Estocolmo o Copenhague veía solo ES y FR. Si se añaden países nuevos al CSV hay que añadirlos a `PP_CC`.

**Aeronave fuera de la flota (migración 048, `048_aeronave_fuera_flota_sin_revision.sql`).** `nx_net_finish` ya no añade la anomalía «Aeronave fuera de la flota»: un vuelo con un tipo que no está en la flota se aprueba solo si no tiene otras anomalías. Como el tipo no existe en la flota, el vuelo se registra con el primer tipo de la flota (horas y puntos), y el código ICAO real del plan queda en `log.acr`, que es el que usan los tours para comprobar la categoría (`flAc`). Solo cambia `nx_net_finish` respecto a 047.

**Fin de vuelo por parada (migración 047, `047_fin_vuelo_parado.sql`).** Un vuelo se da por terminado cuando lleva 3 minutos a 0 nudos a menos de 3 nm del aeropuerto de destino del plan, y ya había volado (`max_gs` >= 100); no hace falta que el piloto se desconecte. `nx_net_ingest` mantiene `net_sessions.still_since` (desde cuándo está parado cerca del destino) y, al cumplirse (margen de 170 s por el desfase entre pasadas de 1 min), marca `stopped=true`, pone `last_seen=still_since` (la hora de llegada es la de la parada) y llama a `nx_net_finish`. Si el piloto sigue conectado y presenta otro plan (otra ruta), se abre un tramo nuevo (`#n`) como antes; con el mismo plan no se reabre. Se prueba en un Postgres temporal: ruta, parada lejos, rodando cerca, parada <3 min, parada >=3 min, mismo plan y plan nuevo. Las anomalías de `nx_net_finish` no cambian (p. ej. «Desconexión en vuelo» si el último dato tiene >= 80 kt).

**Cancelar al crear o editar (tours y eventos).** `src/11zy-cancelar-cambios.js`: el botón «Cancelar» (dentro de un `<span class="cxl">`) no descarta nada a la primera; cambia a «¿Seguro que quieres cancelar? Se perderán los cambios.» con «Sí, cancelar» / «No, seguir editando» (`A.cxl`, `A.cxlok`, `A.cxlno`). Ids: `tb` (formulario de tour: borra `ui.tb`), `nev` (crear evento: vuelve a pintar el formulario vacío) y `evd` (ventana «Fechas y aeronave del evento»: la cierra). Para añadirlo a otro formulario basta poner `<span class="cxl">${btn(t('Cancelar','Cancel'),'cxl','<id>','')}</span>` y manejar ese id en `A.cxlok`.

**Categoría de aeronave y tipo de plan por etapa (tours).** Cada etapa puede exigir una categoría de aeronave (UL, L, M, H, J, TP, PI) y un tipo de plan (IFR o VFR). Se guarda en `tr.sx[j]={ac:'cat:M',fr:'IFR'}` (array paralelo a `tr.stages`; sin dato en la etapa vale `tr.ac` del tour y cualquier plan). Helpers en `src/02e-aircraft-class.js`: `stReq`, `stFr`, `stAcOk` (filtro de aeronaves al crear el plan), `stLab`, `flAc`, `stFrOk`. `tourProg` compara la categoría con la aeronave **del plan** (`log.acr`, si el modelo existe en `TYPES`; si no, `log.type`), de modo que no hace falta que sea de la flota, y el tipo de plan con `log.fr`; un vuelo sin `fr` (anteriores a la migración 046 o manuales) no se rechaza por tipo de plan. Se edita en Staff › Tours (dos selectores por etapa) y el importador JSON acepta `sx:[{ac,fr},…]`. La ventana de etapas del piloto y «¿Por qué no cuenta?» muestran los requisitos y el motivo de rechazo.
**Migración 046 (`046_tours_plan_y_aeronave.sql`)**: `net_sessions.rules` guarda las reglas de vuelo del plan (VATSIM `flight_rules`, IVAO `flightRules`; I/Y = IFR, V/Z = VFR) y `nx_net_finish` añade al registro del vuelo `fr` y `acr`. Se ejecuta a mano en Supabase › SQL Editor; sustituye `nx_net_ingest` y `nx_net_finish` (misma base que 039).

**Vuelos libres/charter en tours.** `tourProg` ya no descarta los vuelos con `kind==="free"`: cuentan si el remark del plan lleva el tour y su `LEG n` (`tourRmkExp`, sin mirar la fecha de corte). Motivo: el servidor hereda el `kind` de la reserva que enlaza (`nx_find_res`); si el piloto tenía una reserva charter abierta con la misma ruta, el vuelo del tour quedaba como libre y no contaba. Sin remark del tour siguen sin contar.

**«¿Por qué no cuenta?» (tours).** `tourWhy`/`A.tbwhy` (`src/11m-staff-extra.js`) listan los vuelos del Logbook cuya ruta es de una etapa del tour y dicen si cuentan (`LEG n`), si están fuera de orden o, si no cuentan, qué regla falla: vuelo libre/charter, fechas (inicio del tour, inscripción, fin), requisito de aeronave o remark sin el tour con su `LEG`. Solo lo ve el staff: se abre desde «Ver motivos» en la tabla «En curso» de cada tour (`A.tbwhy` rechaza a quien no sea staff). «Cerrar» (y pulsar fuera) en esa ventana vuelve a «En curso» del tour (`A.tbback`) en vez de cerrarlo todo.

**Botón «En curso» por tour y confirmación al eliminar.** En «Tours existentes» cada fila tiene un botón «En curso» (`A.tbprog`, `src/11m-staff-extra.js`) que abre una ventana con los pilotos de ese tour (`tourPilotsTbl`). Además, `cfmAsk` (`src/11zx-confirmar-borrado.js`, enganchado en el despachador de clics de `src/10-actions-forms.js`) pregunta «¿Eliminar?» antes de ejecutar `tbdel`, `chdel`, `evdel`, `fdel`, `pdel`, `sodel`, `rldel`, `mddel` y `deluser`; para añadir otra acción basta con meterla en `CFM_` y `CFM_T`.

> Para localizar algo concreto: `grep -n "palabra" src/*`. El índice de funciones por fichero está en el **Apéndice A**.

---

## 4. Modelo de datos y sincronización

### 4.1 Tablas principales (Supabase)
- `profiles`: perfil público del piloto (estado `status`, rol `rol`, `net_ok`, código NXR…).
- `profile_private`: datos privados (IDs VATSIM/IVAO/SimBrief, correo). Solo el propio piloto y el staff de pilotos.
- `nx_docs(coll, id, owner, data jsonb, updated_at)`: **casi todo lo demás** (colección + id + dueño + JSON).
- `net_cfg`, `net_reqs`, `net_sessions`, `net_diag`: seguimiento de redes y sesiones detectadas.
- Storage bucket `downloads`: archivos de descargas.

### 4.2 Cómo se sincroniza (`02b-cloud.js`)
- `CAR`: colecciones guardadas como **una fila por elemento** (`flights` por `no`, `fleet` por `reg`, `tours` por `id`, `log`, `tx`, `res`, `tickets`…).
- `COBJ`: objetos únicos guardados como fila `main`: `brand, docs, remarks, ap, routeCodes, apo, rankCfg, secCfg, audCfg`.
- `CATS`: catálogos de staff (`flights, fleet, tours, social, roles, intg, news, events, cal, chall, partners, dl, notam, rew, guide, acal, tut, lnk, types`).
- `PSTRIP`: campos del piloto que **no** van a `profiles.data` (van a otras tablas).
- `cloudPull()` lee todo al entrar; `cloudPush()` escribe los cambios (agrupados con `cloudSaveSoon`, 500 ms).

**Añadir una colección nueva sincronizada:**
1. Declárala en `S` (en `seed()` y migración de estado si procede).
2. Añádela a `CAR` (o a `COBJ` si es un objeto único) en `02b-cloud.js`.
3. **Base de datos:** en `coll_kind(c)` y `coll_perm(c)` de `schema.sql` (y una migración nueva). *Las colecciones desconocidas se tratan como `secure` y `sistema` (solo admin)*, así que sin este paso un no-admin no podrá escribirla.
4. Si el usuario pide **evitar cambios de esquema**, reutiliza una colección existente o un campo dentro de un objeto ya sincronizado.

### 4.3 Seguridad (RLS)
- `coll_kind(c)` → `public / shared / own / secure`; `coll_perm(c)` → permiso exigido (`pilotos, operaciones, flota, revision, soporte, noticias, redes, admin, sistema`).
- Funciones `has_perm(p)`, `is_staff()`. Trigger `profiles_guard` impide que un piloto cambie `status`, `rol`, etc.
- Limitaciones conocidas (logbook/puntos calculados en cliente, etc.): `docs/SEGURIDAD.md`.

### 4.4 Permisos de staff
- `SPERM` (en `08b-core.js`): página → permiso.
- Roles: `DEF_ROLES` (Moderador, Operaciones, Comunicación) + roles personalizados creados en Staff → Roles. `rol==='admin'` lo puede todo.
- `can(perm,p)` decide. Úsalo en vistas y acciones; **la barrera real es RLS**, el `can()` del cliente es solo UX.

---

## 5. Reglas de negocio clave

### 5.1 Códigos de aeropuerto (ICAO como estándar)
- Decisión del proyecto: **ICAO en todo**; IATA solo como dato informativo.
- `S.ap` usa clave ICAO para aeropuertos de la red (`S.ap[k][0]` = IATA). `APX` (catálogo global) está indexado por IATA con `[5]`=ICAO; `ICX` mapea IATA→clave.
- Helpers (`03-engine.js`, `02-data-state.js`, `11e`): `norm()` (IATA→clave), `icaoKey()` (ICAO→clave), `icaoOf()` (clave→ICAO), `apI`, `apIa` (IATA solo informativo).
- Las reservas guardan `fromI`/`toI` (ICAO). Los formularios y listas de aeropuertos (`aplist()`) ofrecen ICAO.
- El código interno de ruta (`routeCodes`, p. ej. `NX-MADBCN`) todavía usa letras IATA (pendiente opcional de pasar a ICAO).

### 5.2 Vuelos, reservas y validación
- Estados de reserva: reservada → en vuelo → completada/cancelada. El código de vuelo = ID del piloto (`NXR104`).
- La validación se hace comparando con VATSIM/IVAO: `pg_cron` ejecuta `nx_net_poll()` cada minuto (`nx_net_ingest`, `nx_find_res`, `nx_net_finish` en `schema.sql`).
- `nx_public_flights(limit)` alimenta el panel «Salidas» público.
- `nx_public_stats()` (migración 026) devuelve vuelos, minutos y millas completados para los contadores de la portada pública (el Logbook es privado; `S.pubst` se mezcla en `gstats()` con el máximo de lo local).

### 5.3 Puntos, XP, rangos y recompensas
- `settle()` (`02-data-state.js`) concede puntos/XP al completar vuelos, tours, retos; recompensas en `S.rew` `{id,n,pts,xp,d,img}`.
- Rangos: `RANKS` (Cadete → Comandante) con horas mínimas; editables vía `rankCfg` (`rkMin`).
- `stats(pid)` calcula horas, vuelos, millas, etc.

### 5.4 Tours
Estructura: `{id,n,type,ac,pts,xp,remark,rw,stages:[[from,to],…],from,to}`.
- `type`: `permanent | seasonal | recurring | temporary` (las no permanentes llevan `from`/`to` `YYYY-MM-DD`).
- `ac`: `cat:UL|L|M|H|J|TP|PI` o código de modelo; `acTags` / `acReqOk` (`02e-aircraft-class.js`).
- `tourProg(tr,pid)` cuenta vuelos completados tras la inscripción **en orden de etapa**.
- Editor: `toursPanel` en `06-routes-charter-fleet-tours.js`. Vista piloto: `vPTours()` en `07-portal-views-2.js` (tarjetas compactas; etapas en modal con `A.tourtog(id)`).
- **Importar en bloque:** Staff → Tours → «Importar» con un JSON (formato en `data/tours_iniciales.json` / `data/tours_2027.json`; hasta 40 tours; sustituye por nombre; admite `badge{n,d,img}` y `remark`).
- Distancias: etapas ≤ 800 nm recomendadas.

### 5.5 Remarks de plan de vuelo
- `REM_BASE='DOF/{DOF} REG/{REG} IVAOVA/NXR RADIO/NEXO OPR/NEXORA AIR'`; para tours/eventos basta un **nombre** (`remName`: mayúsculas, sin tildes, ≤ 40) → `REM_BASE+' RMK/TOUR '+nombre`. Código: `remFull/remName/remFix/remTpl` en `02-data-state.js`.

### 5.6 Auditorías de red (`11z3-auditorias.js`)
- Pestañas VATSIM / IVAO con requisitos oficiales (`AUD_REQ`), PDF (`miniPdf`) y CSV, y **cuenta atrás** (`audCfg`, `audDue`, `audAlerts`, `audCountdown`) que avisa en el Resumen (`vSDash`, `08c-views.js`).
- VATSIM Partner: auditoría cada 90 días, 50 vuelos y 15 pilotos distintos en 90 días, respuesta en 10 días; baja tras la 2.ª auditoría fallida. Associate: cada 60 días, 50 vuelos y 10 pilotos, +20 % de crecimiento.
- IVAO: ≥ 1 piloto activo y 1 hora de vuelo al mes; niveles de estrella 0–5; remark `IVAOVA/<ICAO>`; respuesta en 7 días.
- Si cambian las normas de las redes, edita `AUD_REQ` y el texto de `11z-guia.js`.

### 5.8 Certificados
- Automáticos: `settle()` crea un registro de puntos `tx` con ref `tour:`/`ev:`/`ch:`; `certList(pid)` (`11g-downloads.js`) los lista y `certDraw` dibuja el PNG/PDF en el navegador.
- Manuales: Staff → Operaciones → **Certificados** (`11z5-certificados-staff.js`): emitir (ref `cm:<tipo>:<id>`, `settle()` no los toca), reenviar aviso, ver/descargar y revocar. Escribir en `tx` de otro piloto exige el permiso `revision` (RLS).

### 5.9 Diseñador de insignias
- Staff → Operaciones → Insignias (`11z6-disenador-insignias.js`): dibuja la medalla en SVG (anillo, disco, cinta, símbolo/texto o imagen), vista previa en vivo y exportación a PNG transparente. «Usar en la insignia» rellena `ui.rwImg` (PNG 256×256) del formulario de `11m-staff-extra.js`.

### 5.10 Contador de visitas
- `11z7-visitas.js` + migración `025_contador_visitas.sql` (`site_visits`, función `nx_visit`). Se cuenta una vez por sesión (sessionStorage) en la web pública y se muestra en la barra del reloj (`visitsMount`, llamada desde `11y2-reloj.js`). Sin cookies ni IP. Si la función no existe, no se muestra.

### 5.11 Banners (noticias y tours)
- `11z8-banners.js`: generador en Staff → Noticias (SVG 1200×630 → JPEG; título, subtítulo, etiqueta, degradado, imagen de fondo opcional) y campo de subida de banner en el formulario de noticias (`ui.nwBn`) y en el editor de tours (`ui.tb.banner`). Las imágenes se reducen a ≤1200 px; en la nube se suben al bucket público `downloads` (`banner-*.jpg`) y se guarda solo la URL en `banner` de la noticia/tour; sin nube se guarda como data URI. El generador tiene un selector «Asignar a» (noticia/tour/evento + elemento; `ui.bnT`, acción `A.bnasg`): sobre un elemento existente guarda el banner al momento; sin elegir elemento lo deja en el formulario de uno nuevo. También eventos (`banner` en `S.events`; formulario «Crear evento» → `ui.evBn`, modal «Fechas» → `ui.evdBn`). Se muestran con `bnImg()` en `vNoticias`, `vPNoticias`, `vTours`, `vPTours` y `vEventos`.

### 5.7 Mapa en vivo (`lmap`)
- Dibujo: `mapInner()` en `08b-core.js`; zoom/arrastre y teselas en `11j-mapa.js`; estilos `.lmap*` en `01-head.html`.
- Proyección **Web Mercator** (`px`, mundo = cuadrado 360×360). El mapa del resumen de vuelo (`11t`) usa la proyección plana antigua `pxE`.
- **Teselas de fondo:** Esri «World Dark Gray Base» (Esri, HERE, Garmin, © OpenStreetMap; sin clave. CARTO ya pide clave de API), cargadas como `<image>` en el mismo SVG (`lmTiles`, `lmTileSync`) y teñidas de verde con el filtro CSS `.lmap .tl`. Para cambiar de proveedor o de estilo: constante `LM_TILE`; para el tono: el `filter` de `.lmap .tl`. La atribución (`.lm-att`) es obligatoria.
- Debajo de las teselas siguen las fronteras vectoriales (`public/geo/countries-110m.json`) como respaldo sin conexión.

---

### 5.12 Mensajería interna

Buzón con conversaciones en el portal (`#p-mensajes`, pestaña «Mensajes» con contador de no leídos). Módulo: `src/11z9-mensajeria.js`.

- **Quién escribe a quién**: cualquier cuenta activa a cualquier otra (máx. 12 destinatarios; 15 mensajes por minuto). El staff puede escribir a cualquiera aunque lo hayan bloqueado.
- **Tipos de hilo**: `dm` (1 a 1, se reutiliza el hilo existente), `group` y `broadcast` (aviso masivo del staff con permiso `noticias`: todos, un hub o solo staff; es de solo lectura para los pilotos).
- **Imagen**: opcional, se reduce a 900 px JPEG y se guarda como `data:image/...` dentro del mensaje (límite ≈ 400 KB; se valida en cliente y en servidor).
- **Bloquear / denunciar**: el piloto bloquea desde la cabecera del hilo (no se puede bloquear al staff). «⚑» en un mensaje lo denuncia; el staff con permiso `soporte` ve el listado en el propio buzón (tarjeta «Moderación de mensajes»), puede abrir el hilo denunciado y marcarlo como resuelto, y recibe una notificación.
- **Datos**: tablas `nx_threads`, `nx_thread_members`, `nx_msgs`, `nx_blocks`, `nx_msg_reports` (migración `027_mensajeria.sql`). Tienen RLS activada y **ninguna política**: todo el acceso va por las funciones `nx_msg_inbox`, `nx_msg_thread`, `nx_msg_unread`, `nx_msg_send`, `nx_msg_reply`, `nx_msg_broadcast`, `nx_msg_archive`, `nx_msg_block(s)`, `nx_msg_report(s)`, `nx_msg_resolve`, `nx_msg_thread_mod` (security definer). El cliente hace sondeo cada 20 s del contador.
- **Modo demo**: mismo API (`MBX`) sobre `S.mbd` (localStorage); en demo el staff puede usar el buzón aunque su cuenta de sistema no esté «Active».

### 5.13 Plataforma preferida opcional

La «Plataforma preferida» puede quedar en **Sin preferencia** (`platform:''`) en el alta, el perfil y la ficha del staff, pero **siempre es obligatorio al menos un ID de red** (VATSIM o IVAO). Si se elige una preferida, su ID es obligatorio. La migración `028_red_opcional.sql` actualiza `handle_new_user` para que el alta sin preferencia no se convierta en VATSIM.

## 6. Servicios externos y secretos

**Regla de oro: ningún secreto en el repositorio, en `config.js` ni en el código web.**

| Elemento | Dónde vive | Notas |
|---|---|---|
| Supabase URL + clave `anon` | Variables del repo (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) → `public/config.js` | La `anon` es pública por diseño; **nunca** la `service_role`. |
| Clave API de **SimBrief** | Solo en `api.nexoraair.com/simbrief-clave.php` (Raiola) | La web llama a `simbrief-firma.php` para firmar (`SB_API` en `11z2-simbrief-api.js`). Términos de SimBrief: solo se genera el OFP al pulsar el usuario, sin sondeo, plan visible solo al piloto que lo genera. |
| **Webhook de Discord** | Configuración del staff (integración) / servidor; **no** en el código | No lo copies a repositorio ni documentos. |
| Correo | `tools/enviar-correo.php` (plantilla; el token se pone en el hosting, no en el repo) + `nx_mail` en `schema.sql` | |
| Teselas del mapa | `services.arcgisonline.com` (Esri World Dark Gray Base) | Sin clave, con atribución. Ver §5.7. |
| METAR/TAF | Edge Function `supabase/functions/wx` | |
| Navigraph | **No integrado** (decisión tomada). | |

Hosting, DNS y correo del dominio: **Raiola Networks**. La web: GitHub Pages (dominio `nexoraair.com`).

---

## 7. Base de datos: schema y migraciones

- `supabase/schema.sql`: estado completo actual. Se puede relanzar entero en el SQL Editor.
- `supabase/migrations/`: se aplican **una vez, en orden** sobre bases ya creadas: `001_ids_nxr` (IDs NXR), `002/003` (limpieza de ejemplos), `004–007` (seguimiento de integraciones/reservas/desconexión), `008` (secciones nuevas), `009/010/023` (altas y correos), `011` (limpieza respuestas de red), `012` (vuelos públicos), `013` (tutoriales y notas), `014` (enlaces), `015` (aeropuertos OACI), `016` (modelos de aeronave), `017/018` (rangos editables), `019` (secCfg), `020` (docs admin), `021` (soporte), `022` (noticias→Discord).
- Convención: nueva migración = siguiente número + cambio también reflejado en `schema.sql`.
- El proyecto prefiere **evitar cambios de esquema**: antes de crear tablas/colecciones, comprueba si se puede resolver guardando en un objeto `COBJ` o campo existente.

---

## 8. Recetas: «quiero cambiar X, ¿dónde?»

| Quiero… | Dónde |
|---|---|
| Cambiar colores, tipografías, tamaños | Variables y reglas en `src/01-head.html`. Fuentes en `public/fonts/`. |
| Cambiar logo/imágenes | `public/img/` (y Staff → Marca para los logos editables). |
| Cambiar textos de la portada o páginas públicas | `src/04-public-views.js` (siempre con `t('es','en')`). |
| Textos de ayuda/guías | `src/11z-guia.js`. |
| Textos legales (normativa, términos, privacidad) | Staff → Normativa (datos `S.docs`); sube versión para forzar nueva aceptación. Los textos por defecto están en `seed()`. |
| Añadir un avión/modelo | `TYPES` (`02-data-state.js`), `02c-aircraft.js`, equivalencia SimBrief `02d`, clase `02e`; o desde Staff → Modelos (`11o`). |
| Añadir/editar vuelos oficiales | Staff → Vuelos (datos en `S.flights`); iniciales en `FL0`. |
| Aeropuertos y rutas globales | `public/airports.csv`, `public/routes.csv` (regenerar con `tools/build_airports.py` / `build_routes.py`); ediciones en Staff → Aeropuertos. |
| Cambiar rangos y horas | Staff → Rangos (`rankCfg`) o `RANKS` en `02-data-state.js`. |
| Reglas de puntos/XP | `settle()` y `stats()` en `02-data-state.js`; recompensas en `S.rew`. |
| Nuevo permiso/área de staff | `SPERM`, `SG`, `TABL` (`08b-core.js`) + `coll_perm` en `schema.sql` si guarda datos nuevos. |
| Añadir botón/acción | `data-a="mi"` + `A.mi=()=>{…}` (`10-actions-forms.js` o un `11*`). |
| Añadir formulario | `<form data-f="mi">` + `F.mi=e=>{…}`; valida y escapa. |
| Nueva página pública/portal | `PUB`/`POR` en `09-router.js` + vista + enlace de menú (`PG`/`PTG` en `08b-core.js`). |
| Cambiar cómo se forma el remark | `REM_BASE`, `remFull/remName` (`02-data-state.js`). |
| Cambiar requisitos de auditoría | `AUD_REQ` y textos en `11z3-auditorias.js`. |
| SimBrief (enlace/firma) | `sbLink` (`03-engine.js`) y `11z2-simbrief-api.js`; PHP en Raiola. |
| Validación de vuelos con VATSIM/IVAO | `nx_net_*` en `supabase/schema.sql` + `pg_cron`. |
| SEO / metadatos / dominio | Cadena `HEAD` en `build.sh`, `public/robots.txt`, `public/sitemap.xml`. |
| Despliegue | `.github/workflows/pages.yml` (copia en el repo). |

---

## 9. Desarrollo, pruebas y flujo de trabajo

```sh
sh build.sh                       # regenera public/index.html
cd public && python3 -m http.server 8000
# abrir http://localhost:8000/?demo=1  (datos de ejemplo, sin nube)
```
- En consola: `A.demo('NXR101')` (admin) o `A.demo('NXR102')` (piloto).
- Pruebas automáticas: se han usado scripts **Playwright** que abren `?demo=1`, ejecutan acciones y comprueban el DOM/errores de consola. **Arranca el servidor HTTP en el mismo comando que lanza el test** (si no, el servidor muere entre comandos).
- Nada se ha probado contra el Supabase real desde el entorno de desarrollo: tras cambios que toquen nube/RLS, prueba con una cuenta real.
- Flujo Git: rama desde `origin/main`, commits pequeños, PR a `main`, merge, comprobar el despliegue en Actions.
- Al tocar `src/`, **reconstruye y sube `public/index.html`** en el mismo commit.
- Buenas prácticas del proyecto: textos `t()`, `esc()` en todo dato de usuario, no añadir dependencias externas, no meter secretos, no cambiar esquema salvo necesidad.

---

## 10. Cosas a tener en cuenta (deuda y avisos)

1. Puntos y logbook se calculan en el navegador (ver `docs/SEGURIDAD.md`): un piloto técnico podría falsificarlos; la solución es mover `finalize()/settle()` al servidor.
2. La visualización ICAO depende de que el aeropuerto tenga ICAO cargado.
3. No existen categorías «cargo» ni «business jet»: los tours de esos tipos no exigen avión concreto. La categoría UL solo cuenta modelos de 1–2 plazas lentos creados por el staff.
4. Código interno de ruta `NX-MADBCN` aún en IATA.
5. Imágenes en base64 dentro de `nx_docs` (pesan): cuidar el tamaño.
6. Eliminar pilotos desde el panel debe revisarse con `remove_pilot` y Supabase Auth.
7. Pendientes funcionales: tema de nombres de flota, solicitar VATSIM Associate/Partner e IVAO, tutoriales en vídeo en Soporte, logo de SimBrief (con permiso escrito).

---

## Apéndice A · Índice de funciones y constantes por fichero
(Generado automáticamente de `src/`. Usa `grep -n` para saltar a la definición.)

### `01-head.html` (353 líneas, 54 KB)

### `02-data-state.js` (181 líneas, 24 KB)
- Funciones: `syncCh`, `applyApo`, `epau`, `rankOf`, `stats`, `tourProg`, `load`, `save`, `notify`, `notifyStaff`, `aud`, `bgOf`, `flightTx`, `addEntry`, `instances`, `seed`, `settle`
- Constantes: `DAY`, `esc`, `pad`, `dUTC`, `iso`, `fz`, `fd`, `fdt`, `dIso`, `dayS`, `perSt`, `dRange`, `perPill`, `fh`, `loc`, `nf`, `nd`, `t`, `hs`, `mul`, `uid`, `TYPES`, `RANKS`, `AP0`, `FL0`, `TOURS0`, `LGR`, `ALLCH`, `DELWHY`, `delWhyLab`

### `02b-cloud.js` (76 líneas, 10 KB)
- Funciones: `cloudBlank`, `docsOf`, `psnapOf`, `pilotRows`, `fetchAll`, `cloudPull`, `boardRefresh`, `cloudPush`, `cloudSaveSoon`, `cloudStart`
- Constantes: `CL`, `CAR`, `COBJ`, `CATS`, `loadSB`, `pidUid`, `PSTRIP`, `netPub`, `sortTs`, `remGet`, `remEmail`, `remSet`, `remStore`

### `02c-aircraft.js` (34 líneas, 4 KB)
- Funciones: `rebuildTypes`
- Constantes: `ACAT`, `TYPES0`

### `02d-simbrief-types.js` (3 líneas, 4 KB)
- Constantes: `SBT`

### `02e-aircraft-class.js` (17 líneas, 2 KB)
- Funciones: `acTags`
- Constantes: `AC_PI`, `AC_TP`, `AC_LJ`, `AC_HV`, `AC_SH`, `ACLS`, `acReqOk`, `acReqLab`, `acReqSel`

### `03-engine.js` (136 líneas, 20 KB)
- Funciones: `accepted`, `tick`, `whyNot`, `openReserve`, `doReserve`, `rlog`, `validated`, `cancelRes`, `rejectEntry`, `score`, `modal`, `go`, `loadData`, `importAirports`, `importRoutes`, `compat`, `openRoute`, `ownType`, `pickAc`, `acPopup`, `mkRes`, `remOf`, `radioNotice`, `sbOptQ`
- Constantes: `ACTIVE`, `myRes`, `ui`, `$`, `pill`, `apI`, `apIa`, `rt`, `btn`, `card`, `tbl`, `fld`, `sel`, `ta`, `head`, `stPill`, `BITS`, `EQM`, `holds`, `bitOf`, `acSel`, `regLab`, `CALLSIGN`, `remDay`, `remD`, `evOf`, `regOf`, `radioCs`, `SB_BASE`, `sbNum`

### `04-public-views.js` (58 líneas, 16 KB)
- Funciones: `realFlights`, `boardRows`, `vCompania`, `vDestinos`, `routeList`, `vTours`, `vPilotosPub`, `vRegistro`, `vLogin`
- Constantes: `LEGAL`, `gstats`, `tiles`, `nextFlights`, `icaoX`, `apFix`, `flRows`, `FH`, `rcode`, `vNoticias`, `vNormativa`, `CONTACT_MAIL`, `vContacto`

### `05-portal-views.js` (98 líneas, 22 KB)
- Funciones: `flightsView`, `pending`, `vDash`, `progRow`, `rankList`, `rankPos`, `vRankings`, `hofRows`, `sbOptForm`, `vCaso`, `vLogbook`
- Constantes: `stateLabel`, `resRow`, `pendList`, `WID`, `SBSEL`, `sbSel`, `stNote`, `vReservas`

### `06-routes-charter-fleet-tours.js` (50 líneas, 13 KB)
- Funciones: `routesView`, `vCharter`, `vSFlota`, `readImg`, `toursPanel`
- Constantes: `BN`, `maskTypes`, `aplist`, `acImg`, `acCard`, `vFlota`, `fdForm`, `fdGal`, `tbNew`

### `07-portal-views-2.js` (68 líneas, 23 KB)
- Funciones: `vStats`, `vPerfil`, `vLogros`, `vPTours`, `vMisiones`, `vEventos`, `vCalendario`, `vPNoticias`, `vSoporte`, `vIncidentes`, `vPNormativa`
- Constantes: `tcChip`, `chView`, `vDesafios`, `cd`

### `08-staff-views.js` (49 líneas, 23 KB)
- Funciones: `vSPilotos`, `vSOperaciones`, `vSRevision`, `vSIncidentes`, `vSTickets`, `vSRutas`, `vSContenido`, `vSNoticias`, `vSNormativa`, `logosCard`
- Constantes: `sk`, `PERN_`, `vSSeg`, `vSAud`, `rkCard`, `vSConfig`, `LOGOK`

### `08b-core.js` (142 líneas, 28 KB)
- Funciones: `nextPid`, `pidCheck`, `purgePilot`, `renamePid`, `ensure`, `applyBg`, `setFav`, `gcF`, `polyD`, `arc`, `liveFlights`, `lmClamp`, `mapInner`, `liveList`, `board`, `barcode`, `bpass`, `groupNav`, `tabsBar`
- Constantes: `LAND_HEX`, `PERMS`, `SPERM`, `isAdmin`, `roleOf`, `isStaff`, `can`, `staffLabel`, `SOC`, `clone`, `DEF_ROLES`, `DEF_SOCIAL`, `PID_RE`, `pidNum`, `BR`, `brandLogo`, `logoImg`, `logoLight`, `markImg`, `PLANE`, `px`, `LM`, `lmH`, `lmv`, `liveMap`, `liveCard`, `iata`, `flip`, `STL`, `SG`

### `08c-views.js` (115 líneas, 31 KB)
- Funciones: `heroPass`, `vInicio`, `pilotCard`, `vSDash`, `agendaCard`, `adminCards`, `vSMarca`, `themeCard`, `bgCard`, `readPng`, `vSRoles`, `vSRedes`, `vSCharter`
- Constantes: `permName`, `countUp`, `ACC`, `comoFunciona`, `accesos`, `socIcon`, `socCards`, `vRedes`, `BRF`, `socImgNow`, `socImgPrev`, `socImgFld`

### `08d-pilot-file.js` (31 líneas, 6 KB)
- Funciones: `pilotFile`
- Constantes: `kv`, `HUBS`

### `09-router.js` (51 líneas, 9 KB)
- Funciones: `opsBar`, `netRail`, `themeRule`, `render`
- Constantes: `OPSTABS`, `opsW`, `PUB`, `POR`, `STF`, `themeBtn`, `langBtn`, `NETS`, `logoTile`, `ptWin`, `partnersBar`, `netsBar`, `foot`, `gateCard`

### `10-actions-forms.js` (139 líneas, 27 KB)
- Funciones: `hp`
- Constantes: `R_`, `done`, `A`, `err`, `DANG`, `F`

### `11-actions-extra.js` (48 líneas, 6 KB)

### `11b-actions-new.js` (83 líneas, 12 KB)
- Funciones: `docBody`, `docxText`, `readBg`, `readLogo`
- Constantes: `_pdfU`

### `11c-cloud-actions.js` (39 líneas, 8 KB)
- Funciones: `nxLinkNotice`, `cloudHook`
- Constantes: `vNuevaClave`

### `11d-pilot-actions.js` (40 líneas, 4 KB)

### `11e-airports.js` (59 líneas, 11 KB)
- Funciones: `apAll`, `apFilter`, `vSAeropuertos`, `apRemapRT`
- Constantes: `APPG`, `stdPill`, `hubPill`

### `11f-intro.js` (54 líneas, 6 KB)
- Funciones: `introSeen`, `showIntro`

### `11g-downloads.js` (117 líneas, 19 KB)
- Funciones: `dlFiles`, `dlFileLbl`, `vPDl`, `dlBtn`, `dlBlock`, `certList`, `vPCert`, `certCanvas`, `certDraw`, `certJpegBytes`, `pdfFromJpeg`, `saveBlob`, `vSDescargas`
- Constantes: `DLCAT`, `fsz`, `dlGet`, `certKind`, `certName`, `certId`, `loadImg`, `certBadge`, `certFile`, `dlRead`

### `11h-network.js` (15 líneas, 2 KB)
- Funciones: `netCard`
- Constantes: `kmNm`, `netId`

### `11i-integraciones.js` (34 líneas, 8 KB)
- Funciones: `vSIntegr`, `netDiagCard`
- Constantes: `INTK`, `intGet`

### `11j-mapa.js` (51 líneas, 5 KB)
- Funciones: `lmApply`, `lmZoom`, `lmDraw`, `lmSelect`, `geoBuild`, `geoLoad`
- Constantes: `lmEnd`

### `11k-discord.js` (26 líneas, 3 KB)
- Funciones: `dcLoad`, `dcHtml`, `dcPaint`
- Constantes: `DC`, `dcGid`, `dcSt`, `dcCard`, `dcLink`

### `11l-aviso.js` (32 líneas, 4 KB)
- Funciones: `stoBar`, `codeFree`
- Constantes: `stoCard`

### `11m-staff-extra.js` (171 líneas, 47 KB)
- Funciones: `csvDownload`, `vSNotam`, `vSHoras`, `vSExport`, `actRows`, `vSActividad`, `repList`, `vSReportes`, `vSRecomp`, `vSACal`, `vSPagina`
- Constantes: `DAYMS`, `ico2`, `isoLoc`, `parseLoc`, `confirmModal`, `realPilots`, `NSEV`, `nsev`, `notamAct`, `notamCard`, `medalImg`, `NXM_BODY`, `medalDef`, `NXM_URI`, `medalOr`, `NXB`, `earnedBadges`, `medalsOf`, `medalsCard`, `spent`, `RWST`, `rwPts`, `rwOpts`, `rwUse0`, `rwUse`, `ACK`, `scrollEnd`, `delFrom`, `sgAdd`, `noHead`

### `11n-portal-extra.js` (105 líneas, 17 KB)
- Funciones: `vidParse`, `vidHtml`, `tufHtml`, `tufBlob`, `vPTut`, `tufForm`, `vSTut`, `vPEnlaces`, `vSEnlaces`
- Constantes: `remLine`, `TUT0`, `TUFMAX`, `tufKind`, `tufVid`, `tufSrc`, `tufIco`, `tufFind`, `tufRead`

### `11o-modelos.js` (36 líneas, 7 KB)
- Funciones: `mdOpts`, `vModelos`
- Constantes: `mdUse`, `MF_RX`, `mfGuess`, `mdName`

### `11q-retos-editables.js` (19 líneas, 2 KB)

### `11r-bienvenida.js` (4 líneas, 0 KB)
- Funciones: `bienv`

### `11s-metar.js` (18 líneas, 2 KB)
- Funciones: `wxIds`, `wxFetch`, `wxSum`, `wxBlock`, `wxCard`
- Constantes: `WXC`

### `11t-resumen-vuelo.js` (14 líneas, 2 KB)
- Funciones: `routeMap`, `vueloCard`

### `11u-aeropuertos-info.js` (13 líneas, 2 KB)
- Funciones: `apInfoLoad`, `apInfoBlock`, `apInfoCard`
- Constantes: `SURF`, `SURF_EN`

### `11v-carnet.js` (9 líneas, 1 KB)
- Funciones: `pfotoFit`

### `11w-vap.js` (40 líneas, 8 KB)
- Funciones: `vapRoster`, `vapActivity`, `platBlock`
- Constantes: `VAP_MAIL`, `rgpdBox`, `ageCheck`, `rgpdCheck`, `piracyCard`, `myPlats`

### `11x-recomendados.js` (10 líneas, 1 KB)
- Funciones: `recList`, `recCard`

### `11y-organigrama.js` (52 líneas, 8 KB)
- Funciones: `vSOrg`
- Constantes: `ORG_AREAS`, `ORG_ROLES`, `orgRole`, `orgList`, `orgBy`, `orgBox`, `orgChart`, `orgPublic`

### `11y2-reloj.js` (11 líneas, 1 KB)
- Funciones: `clockTick`, `clockMount`
- Constantes: `clkTxt`

### `11z-guia.js` (108 líneas, 26 KB)
- Funciones: `gdMd`, `gdMdOf`, `gdTabs`, `gdDefault`, `gdRoleBlocks`, `gdRole`, `vSGuiaAdm`, `vSGuiaEd`
- Constantes: `GD_UL`, `GD_OL`, `GD_P`, `GD_GEN`, `GD_PERM`, `GD_ADMIN`, `GD_ALL`, `gdKey`, `gdLoad`, `gdSave`, `gdItems`, `gdOv`, `gdLines`, `gdIn`, `gdBody`, `GD_PN`

### `11z2-simbrief-api.js` (38 líneas, 4 KB)
- Funciones: `sbJsonp`, `sbLeft`, `sbPlanView`
- Constantes: `SB_API`

### `11z3-auditorias.js` (110 líneas, 19 KB)
- Funciones: `audData`, `miniPdf`, `audPdf`, `audCsvP`, `audCsvV`, `audDue`, `audAlerts`, `vSAudRed`
- Constantes: `AUD_NETS`, `AUD_REQ`, `ivaoStar`, `audQ`, `audCsv`, `audShort`, `AUD_CYC`, `audCfg`, `audCountdown`, `audNote`

### `11z4-tours-importar.js` (29 líneas, 3 KB)
- Funciones: `tbImport`
- Constantes: `TBI_MAX`, `tbImpBtn`

### `12-boot.html` (9 líneas, 0 KB)

### 5.14 Remark real del plan de vuelo (migración 029)
- `nx_net_ingest` lee `flight_plan.remarks` (VATSIM) / `flightPlan.remarks` (IVAO) y lo guarda en `net_sessions.rmk`; `nx_net_finish` lo copia a `log.rmk`.
- El modal de reporte (`A.vrep`, `11za-revision.js`) muestra el remark real y lo compara con el esperado (`remOf` con la fecha del vuelo), listando las partes que faltan. Los vuelos anteriores a la migración no tienen `rmk` y solo muestran el esperado.

### 5.15 Remark en el plan que SimBrief envía a IVAO/VATSIM
- `manualrmk` solo es un remark de despachador (texto del OFP). Para el campo 18 ICAO se usa `acdata={"extrarmk":"..."}` (sbLink en `03-engine.js`, reenviado en `11z2-simbrief-api.js`).
- `sbRmk(r)` = `remD(remOf(r))` sin `DOF/`, `REG/` ni `OPR/NEXORA AIR`: SimBrief ya genera esos tres (OPR/NXR), y duplicarlos podría rechazar el plan.

### 5.16 Fecha de nacimiento y felicitación (`src/11zb-cumple.js`)
- `p.born` (`YYYY-MM-DD`) es un dato **privado**: en la nube va a `profile_private.data.born` (está en `PSTRIP`, nunca en `profiles.data`, que es público para pilotos Activos). No requiere migración.
- Obligatoria (mínimo 16 años, como el alta): campo en Mi perfil (`F.prof`) y pantalla bloqueante `bdGate()` para quien aún no la tenga (se llama al final de `render()`, solo en rutas `p-`, `portal` y `s-`).
- Aniversario del alta (`p.joined`, desde el primer año): misma felicitación (`anSince`, `localStorage nx-an-<id>`) y también en la tarjeta del staff.
- Desde el día del cumpleaños (29-feb → 28-feb en años no bisiestos) y hasta 30 días después (`BD_KEEP`) se muestra la felicitación en cuanto el piloto abre la web, una vez por cumpleaños y dispositivo (`localStorage nx-bd-<id>` = año).
- El staff con permiso `pilotos` ve la tarjeta «Cumpleaños» (hoy y próximos 7 días) en su panel y la fecha en la ficha del piloto.

### 5.17 «Tal día como hoy» (`src/11zc-hitos.js`)
- `HITOS` (`[mes, día, año, ES, EN]`) y `CURIOS` (días sin hito, rotan por día del año) están en el código, sin servicios externos. `hitoStrip()` pinta la franja en la portada pública y en el panel del piloto.
- Para añadir o corregir un hito basta editar el array y reconstruir. Revisar siempre fecha y dato con una fuente fiable antes de publicar.

#### Editor de hitos del staff (`src/11zd-hitos-staff.js`)
- Staff → Noticias → **Hitos** (permiso `noticias`). Colección `hitos` de `nx_docs` (`CAR.hitos`, lectura pública).
- Hito propio: `{id,m,d,y,es,en,ts}`; se repite cada año en su día. Hito de serie oculto: `{id,off:1,k:'m-d-y'}`.
- `hitoAll()` une `HITOS` (menos los ocultos) y los propios; `hitoHoy()` y la franja usan esa lista.
- **Migración 030** (`coll_kind`/`coll_perm` con `'hitos'`); también en `schema.sql`.

### 5.18 Herramientas del piloto (`src/11ze-herramientas.js`)
Sección «Herramientas» arriba de la página **Enlaces de interés** (`vPEnlaces` → `toolsBlock()`).
- **Generador de squawk**: aleatorio con `crypto.getRandomValues`, 4 dígitos octales; descarta 0000, 1000, 1200, 2000, 7000, 7400, 7500–7777 y los terminados en 00. No usa API (no existe una pública que dé códigos libres: los asigna cada ATC o red).
- **Pista en uso**: pistas de `airport-info.json` (`APINFO`) + METAR de la función Edge `wx` (`wxFetch`/`WXC`, la misma del caso operacional). Rumbo = número de pista × 10; componente de cara y cruzado con `wspd`/`wdir` (y ráfagas en el cruzado). Viento ≤ 3 kt o VRB → sugiere la pista más larga. Orientativo: manda el ATIS/ATC.
- Sin migración. Requiere la función `wx` desplegada (ya usada por el caso operacional).

### 5.19 Pedir explicación de un reporte en revisión (`A.vask`, `src/11za-revision.js`)
Botón «Pedir explicación» en el modal del reporte (`A.vrep`). Abre un mensaje directo (mensajería) al piloto con asunto y texto prellenados: vuelo, ruta, fecha y motivos de la revisión (`why` = anomalías reales del vuelo, `e.an`, más los elementos que faltan en el remark). El staff añade lo que quiera y envía; el reporte sigue «En revisión». Registra la acción en auditoría. Sin migración.

### 5.20 Enlace al tracker de la red en el reporte (`trk`, `src/11za-revision.js`)
El modal del reporte (`A.vrep`) muestra «Revisar en el tracker»: botón a `tracker.ivao.aero` o `stats.vatsim.net` según `e.platform`, más los datos para buscar la conexión (ID de la red del piloto, indicativo, fecha/hora, ruta). IVAO: si el piloto tiene VID, el botón abre `tracker.ivao.aero/?userId=<VID>` (sus conexiones). **No hay enlace directo al vuelo concreto**: no se ha podido confirmar un formato público de URL por sesión en ninguna de las dos redes, y la web no guarda el id de sesión de IVAO (solo `plat:cid:logon` en `net_sessions`). Si se confirma un formato, habría que guardar ese id al ingerir y construir la URL.

Corrección (5.20): el tracker de IVAO exige iniciar sesión con la cuenta del propio piloto, así que **no hay botón para IVAO**: el bloque indica los datos del vuelo y remite a «Pedir explicación», cuyo borrador pide al piloto una captura de su conexión. VATSIM mantiene el botón a `stats.vatsim.net` (sin verificar si exige sesión).

### 5.21 Contexto del piloto y cautelas en la revisión (`src/11za-revision.js`)
- Bloque **«Contexto del piloto»** en el reporte: reserva a la que quedó enlazado, aviso de *posible tramo encadenado* (el vuelo sale donde terminaba la reserva), si el tramo reservado consta volado (±3 días), reservas del piloto con la ruta realmente volada, otras reservas abiertas y vuelos suyos cercanos. Solo informa; nada se rechaza automáticamente (toda anomalía deja el vuelo «En revisión»).
- **Rechazar** pide confirmación (`A.vrj` → `F.vrjc`).
- Borrador de «Pedir explicación» en tono neutro («no es ninguna reclamación»), con el indicativo real (`e.cs`, no `e.no`, que en vuelos de red es el código de piloto).
- Pendiente conocido: `nx_net_finish` copia `nm` de la reserva aunque la ruta volada sea distinta.

### 5.22 Borrar mensajes enviados (`MBX.del`, migración 031)
- Botón 🗑 en los mensajes propios de la mensajería, con confirmación en línea. Elimina «para todos»: se vacían `body` e `img` y `nx_msgs.deleted = true`; el hueco queda como «Mensaje eliminado» y no se renumera nada.
- Solo el autor (`sender = auth.uid()`); RPC `nx_msg_delete`. No hay borrado por parte del staff.
- `nx_msg_inbox`, `nx_msg_thread`, `nx_msg_unread` y `nx_msg_thread_mod` devuelven `del` y no cuentan los borrados como no leídos. Las denuncias ya hechas conservan su `excerpt`. El botón de denunciar no aparece en mensajes borrados.
- La firma de sondeo de hilo incluye el nº de borrados, para que el otro participante vea el cambio.


> **Actualización (migración 032):** el borrado de mensajes ya no deja «Mensaje eliminado»: `nx_msg_delete` elimina la fila y, si la conversación queda vacía, también la conversación. La 032 limpia además los mensajes marcados como borrados por la 031. Las denuncias conservan su extracto.

### 5.23 Vuelos en red: tramos, millas y reservas (migración 034)
- **Tramos:** una conexión (`plat:cid:logon`) puede cubrir varios vuelos. Si, tras haber volado (`max_gs ≥ 100`), el piloto presenta en tierra (`gs < 40`) un plan con otra ruta, `nx_net_ingest` cierra el tramo con `nx_net_finish` usando SU ruta y abre otra sesión (`…#2`, `#3`). Un cambio de destino en pleno vuelo (desvío) no divide. Una conexión ya cerrada no se reabre.
- **Millas:** se copian de la reserva solo si salida y llegada coinciden exactas; si no, se acreditan las reales (`net_sessions.nm`).
- **Reserva:** `nx_find_res` enlaza solo por ruta exacta y red, sin coger «la más reciente». Si no hay reserva para la ruta y el piloto tiene otras abiertas en esa red, el vuelo queda «En revisión» con el aviso «Sin reserva para esta ruta…». Nunca se rechaza automáticamente.
- **Diagnóstico de lo ya registrado:** `supabase/diagnosticos/vuelos_red_afectados.sql` (solo lectura).

### 5.24 Comprobación del destino de un vuelo en red (migraciones 035 y 036)
- Al cerrar un vuelo, `nx_net_finish` compara la última posición (`net_sessions.lat/lon`) con el aeropuerto de llegada del plan y sus alternativos (`alt_a`/`alt_b`: VATSIM 1, IVAO 2) usando `nx_airport_pos` (ICAO → lat/lon, cargada desde `public/airports.csv` por la 036).
- Si acaba a más de 10 nm de todos y estaba en tierra (`gs < 80`): anomalía «No terminó en el aeropuerto de llegada ni en su alternativo (a N nm de XXXX)» → «En revisión». Si se cortó en el aire, el aviso de desconexión añade «(a N nm de XXXX)».
- Si no se conocen las coordenadas de esos aeropuertos, la comprobación se omite (no se acusa sin datos). Para añadir uno: `insert into nx_airport_pos values ('ICAO', lat, lon)`.

### 5.25 Aeropuertos sin coordenadas (migración 037)
- Si el plan de un vuelo en red trae un aeropuerto (llegada o alternativos) que no está en `nx_airport_pos`, `nx_net_finish` lo anota en la colección `apmiss` de `nx_docs` (`{id:ICAO, icao, cs, n, ts}`) y **no** marca «No terminó en el aeropuerto…» (no se acusa sin datos).
- El staff con permiso de flota lo ve en **Staff › Aeropuertos** (tarjeta con formulario) y como alerta en el **Resumen**. Se escriben latitud y longitud en decimales o en grados (`59°16′42″N 38°1′21″E`, también las dos pegadas en el primer campo). `nx_airport_pos_set` las guarda y borra el aviso.
- La 037 también retira el aviso «Sin reserva para esta ruta» (un vuelo sin reserva para su ruta se valida solo si no hay otras anomalías).

### 5.26 Remark obligatorio en IVAO (migración 038)
- En IVAO, el plan de vuelo debe llevar `IVAOVA/NXR` y `RADIO/NEXO` en Observaciones (se comprueba cada palabra suelta, sin distinguir mayúsculas).
- **Aviso al piloto:** en cuanto el plan tiene salida y llegada y falta alguna, `nx_net_ingest` le manda una notificación (una sola por tramo, `net_sessions.rmk_warn`), a tiempo de corregirlo antes o durante el vuelo.
- **Revisión:** al cerrar el vuelo, si sigue faltando, `nx_net_finish` añade la anomalía «Falta en las Observaciones del plan de IVAO: …» y el vuelo queda «En revisión». Solo IVAO; VATSIM no se toca.
- En la ficha de revisión, el aviso del servidor sustituye al cálculo del cliente para esas dos palabras (el cliente sigue avisando de otras, como DOF o REG).

### 5.27 «Aeronave propia»: catálogo OACI completo y ayuda de códigos
- El recuadro «Aeronave propia» (reserva de ruta y charter) acepta cualquier tipo de `ACAT` (catálogo OACI, unos 115 tipos: Airbus, Boeing, Embraer, ATR, bizjets, aviación general…) además de los de `TYPES`. En rutas solo los que alcanzan la distancia (`r·0,9 ≥ nm`).
- `ensureType(k)` incorpora el tipo a `TYPES` al elegirlo, y `rebuildTypes()` lo mantiene mientras haya reservas, registros o vuelos que lo usen. `acInfo(k)` da la ficha de un tipo del catálogo vivo o del OACI.
- Ayuda al piloto: bajo el recuadro, «¿No sabes el código de tu avión? Ver la lista» (`acCodes`) agrupa por fabricante; al pulsar un código, `A.acpick` rellena el recuadro y deja vacía la aeronave de la flota.
- Para añadir más tipos: una línea en `ACAT` (`[OACI, fabricante, modelo, alcance nm, crucero kt, asientos]`).

### 5.28 SimBrief → IVAO/VATSIM: dónde llega el remark (migración 039)
- SimBrief recibe el remark por **dos** parámetros distintos: `manualrmk` (solo «Dispatcher Remarks» del briefing; **no** viaja a la red) y `acdata.extrarmk` (campo 18 del plan que se presenta a IVAO/VATSIM).
- `extrarmk` (comprobado con SimBrief real mediante la «Prueba del staff» de la reserva): `RMK/CHARTER IVAOVA/NXR RADIO/NEXO` **sí** se acepta (SimBrief deja `… IVAOVA/NXR RADIO/NEXO RMK/CHARTER`), pero `RMK/IVAOVA/NXR RADIO/NEXO CHARTER` (empezando por la barra) se descarta entero y SimBrief pone `RMK/TCAS`. Por eso `sbRmk(r)` (src/03-engine.js) pone siempre una palabra tras `RMK/` (el texto de RMK del remark, o `NEXORA` si no hay) y detrás los tokens. DOF/REG/OPR los genera SimBrief.
- La migración 039 hace que el servidor acepte `IVAOVA/NXR` y `RADIO/NEXO` también cuando van precedidos de `/` (p. ej. `RMK/IVAOVA/NXR`); antes solo tras un espacio. Siguen sin valer pegados a otras letras (`XIVAOVA/NXR`).
- Comprobación manual: generar un briefing y mirar el campo 18 en IVAO/VATSIM: debe salir `… RMK/IVAOVA/NXR RADIO/NEXO CHARTER`.
- Check-in automático: al generar el briefing (plan leído, o método de emergencia por enlace) la reserva pasa sola a «Check-in hecho» (`sbAutoCheckin`, src/11z2-simbrief-api.js). El botón «Hacer check-in» solo se muestra en reservas antiguas con briefing y sin check-in. El check-in ya no abre SimBrief con el plan leído: un plan nuevo generado allí sin los datos de NEXORA AIR sería el que importaría IVAO.
- Limpieza posterior a las pruebas con SimBrief real: se quitaron la «Prueba del staff» (variantes de `acdata`), el registro de pasos (`sbDbg`/`sbSent`) y el botón de abrir el plan en IVAO. El recuadro de la reserva muestra el remark mínimo exigido: `DOF/<aaammdd> IVAOVA/NXR RADIO/NEXO` (con botón de copiar como respaldo). La tarjeta «Plan de SimBrief listo» se cierra al pulsar su enlace (`xm` ahora también vale en enlaces `a[data-a="xm"]`).

### 5.29 Tours: noticia automática y banner en los listados
- Al crear un tour nuevo (`F.tb`, src/11zi-tour-noticia.js) se publica sola una noticia pública «Nuevo tour: …» (español + inglés, campo `auto:'tour:<id>'` para no duplicar) con el banner del tour o, si no tiene, uno generado con el generador de banners y subido igual que los demás. El aviso a Discord lo hace el disparador de noticias (migración 022): no hay código nuevo de Discord.
- Los listados de tours (web pública y portal del piloto) usan `tourBnImg(x)` (src/11z8-banners.js): el banner subido, o uno generado al vuelo con el nombre y las fechas, para que ninguna tarjeta quede sin imagen.
- Si una noticia no llega a Discord: `supabase/diagnosticos/noticias_discord.sql` (disparador, pg_net, integración, edad de la noticia y respuesta de Discord).

### 5.30 Perfiles de SimBrief de addons (PMDG, Fenix…) por aeronave
- Staff › Flota › editar aeronave: campo «Perfil de SimBrief (addon)». «Cargar perfiles de SimBrief» lee `https://www.simbrief.com/api/inputs.airframes.json` (tipo → `airframes[]` con `airframe_internal_id`, `airframe_list_type`, `airframe_comments`); si el navegador no puede (CORS), se pega el JSON. Se guarda en la aeronave: `sbv` (ID `NNN_NNN`) y `sbvn` (nombre). Sin cambios en la base de datos.
- `sbTy(r)` (src/03-engine.js): si la aeronave de la reserva tiene `sbv`, SimBrief recibe `type=<ID>` en lugar del código OACI (así lo indica el staff de SimBrief para los perfiles de Fenix). Código en src/11zj-perfiles-addon.js.
- Pendiente de probar con SimBrief real: que el firmador PHP (api.nexoraair.com) acepte un `type` con ID y que `acdata.extrarmk` (IVAOVA/NXR RADIO/NEXO) siga aplicándose con un perfil de addon.

### 5.31 Constructor de tours: editar rutas sin perder el resto
- Cada ruta de una etapa tiene ✎: carga sus aeropuertos en los cuadros de esa etapa y «Guardar cambio» la sustituye en su sitio (`tbre`/`tbrt`/`tbrc`, estado `ui.tb.edit`).
- Lo escrito en los cuadros de salida/destino (`ui.tb.draft`) se conserva al añadir etapas o rutas en otra etapa.
- Añadir etapas al final es seguro con pilotos en curso; insertar o reordenar cambiaría su progreso, por eso no se ofrece.

### 5.32 Guardar tours con staff sin permiso de revisión
- `settle()` recalcula los puntos (colección `tx`) y avisos (`notes`) de **todos** los pilotos al guardar un tour, evento o reto. Esas colecciones exigen el permiso «revision» en la base de datos; un nivel como «Operaciones» (operaciones + flota) no lo tiene y todo el guardado fallaba con «No se pudo guardar en la base de datos» + código 42501 (RLS). Ahora, sin ese permiso, `settle()` solo recalcula al propio usuario; el resto lo recalcula quien tenga revisión (o el propio piloto al entrar).
- La noticia automática de un tour nuevo solo se crea si quien lo crea tiene el permiso «noticias» (misma razón).

### 5.33 Mapa en directo sin sesión
`liveFlights()` (src/08b-core.js) solo veía las reservas (`S.res`), que un visitante sin sesión no puede leer (RLS), así que el mapa público salía vacío. Ahora, además, usa `S.pubfl` (RPC `nx_public_flights`: indicativo, ruta, avión, red y posición/velocidad; sin datos personales ni plan de SimBrief) para los vuelos que no están ya en `S.res` (se deduplica por piloto+ruta e indicativo). Sin migración.

### 5.34 Sincronización incremental (pullRows)
Cada 30 s (y al volver a la pestaña) `cloudPull` descargaba **todos** los `nx_docs` con su `data` (~1,8 MB en producción: flota 966 KB, marca 332 KB y socios 221 KB son fotos y logos en base64). Ahora `pullRows` (src/02b-cloud.js) pide solo `coll,id,updated_at` (unos 200 B por cada 3 documentos) y descarga el `data` de los que cambiaron (por colección, en bloques de 50 ids); los borrados desaparecen de la caché al no estar en la lista. La caché (`CL.rc`) nunca se entrega tal cual: se devuelve una copia profunda para que lo editado o derivado en local no la contamine (cada sincronización parte de lo que hay en la base, como antes). Requiere que `updated_at` se actualice en cada update (trigger de schema.sql). Pendiente de ahorrar: `profiles` y `profile_private` (con fotos) siguen bajándose enteros.

### 5.35 Actividad pública de 90 días (nx_public_activity)
La tabla «Actividad de los últimos 90 días» y «Últimos vuelos» de la página Pilotos usaba `S.log`, que es privado: un visitante veía 0. La migración 040 crea `nx_public_activity()` (agregados por red y 15 últimos vuelos, sin datos personales); `cloudPull` la guarda en `S.pubact` y `vapActivity()` la usa cuando no hay Logbook.

### 5.36 Formato de la Normativa pública (docRich)
El staff sigue escribiendo texto plano en Staff › Normativa. `docRich()` (src/11zk-normativa.js) lo muestra con párrafos (línea en blanco), apartados (línea corta sin punto final: «Artículo…», «1. Título», MAYÚSCULAS o acabada en «:») y listas («-», «•», «1.», «1)»). No hay sintaxis nueva: los textos ya publicados siguen válidos. La página lleva un índice (`A.nvgo` desplaza al apartado; los `#` de la web son rutas). Los PDF adjuntos no cambian.

**Ajuste (docRich, 2.ª versión):** el análisis es línea a línea. Subtítulo = línea corta sin punto ni «:» intermedio (p. ej. «Qué datos tratamos»), o «Artículo…», MAYÚSCULAS, o acabada en «:». Dos subtítulos seguidos: el primero se muestra como título de sección. Tras una lista, una línea que empieza en minúscula o con sangría continúa el punto anterior; si empieza en mayúscula abre un párrafo nuevo. Más interlínea y espacio entre puntos.

### 5.37 Checklists de procedimientos (Herramientas)
`src/11zl-checklists.js`: checklists genéricas NEXORA AIR por familia de aeronave (10 familias + genérica), en «Enlaces de interés y herramientas» (`toolsBlock`). Textos propios «es|en», sin copiar manuales oficiales. Tres bases (`CKL_BASE`: JET, TP, PI) con 9 fases y líneas propias por familia (`add`). Cada tipo OACI del catálogo pertenece a una familia (`ty`); si no, «Genérica». Las casillas marcadas se guardan solo en `localStorage` (`nx_ckl_<familia>`), sin servidor ni migración. Para añadir un tipo, incluir su OACI en el `ty` de su familia; para retocar pasos, editar `CKL_BASE` o el `add` de la familia.

**Fichas por aeronave** (`src/11zm-checklists-aviones.js`): 8 checklists propias reescritas a partir de checklists de referencia (A320/A321, A330/A340, A350, 737 NG, 737 MAX, 777, Citation X, E190/E195). Se añaden delante de `CKL_FAM` (`unshift`), así que su `ty` tiene prioridad sobre las familias genéricas. Cada paso es `«es|en|CÓDIGO»` (respuesta del vocabulario `CKL_RS`, admite `A/B`) o `«es|en|respuesta es|respuesta en»`. Cada ficha tiene `src` (fuente, se muestra en la tarjeta) y fases propias en `ph`. Sin pasos de emergencia ni anormales (remite al QRH). El A321 usa la ficha del A320 y el A330 la del A340. Las familias genéricas quedan como reserva para los aviones sin documento.

### 5.38 Comprobación de vuelos de IVAO con el tracker (migración 041)
`supabase/migrations/041_verificacion_ivao.sql`: tabla `ivao_check` (solo lectura para staff) y función `nx_ivao_check()` (pg_cron cada 5 min, `pg_net`). Para cada vuelo `platform='IVAO'` y `src='net'` terminado hace más de 30 min (últimos 14 días) consulta, **una petición por pasada** (máx. 12/hora; IVAO bloquea la IP si se le pregunta mucho, y se para media hora ante un 401/403/429), `GET api.ivao.aero/v2/tracker/sessions?userId=<VID>&connectionType=PILOT&from&to` con la cabecera `apiKey` y busca una sesión con el mismo indicativo y horas solapadas (±20 min). Estados: `ok`, `diff` (lo declarado supera a la conexión en más de 10 min/10 %, o la conexión supera al vuelo en más de 1,5× + 30 min), `none` (sin sesión tras un reintento a la hora), `error` (sin ID de IVAO, HTTP ≠ 200 tres veces) y `pending`. **No cambia nunca el estado ni las horas del vuelo**: solo se muestra a staff en el reporte (`A.vrep`, bloque «Comprobación con IVAO», `S.ivchk` cargado en `cloudPull`). La clave de API de IVAO está en Supabase Vault con el nombre `ivao_api_key` (`select vault.create_secret('…','ivao_api_key')`); sin ella la función no hace nada. Apagar: `select cron.unschedule('nx-ivao-check')`. Pendiente: comprobar con una llamada real que la clave de la VA ve las sesiones de sus pilotos y revisar las condiciones de IVAO sobre el uso de esos datos; añadir los totales mensuales a la auditoría.

### 5.39 Horas por piloto en la plantilla pública (migración 042)
La tabla «Plantilla de pilotos» (`vapRoster`) calculaba horas y rango con el Logbook (`lE(pid)`), que es privado para visitantes: salían 0 h y «Cadete». `nx_public_pilot_hours()` (anon + authenticated) devuelve por piloto **activo** solo cifras: `m` minutos de vuelos completados, `f` nº de vuelos y `a` ajuste de horas; sin datos personales. `cloudPull` lo guarda en `S.pubph` y `stats(pid)` lo usa cuando `lE(pid)` está vacío (horas, vuelos y por tanto el rango). Con sesión y logs visibles no cambia nada.

### 5.40 Avatar del piloto (`src/11zn-avatar.js`, migración 043)
Cada piloto puede elegir un emoji (lista `AV_EMO`) o subir una imagen pequeña (recorte cuadrado de 72 px, JPEG ≤ ~9 KB) en la tarjeta «Tu avatar» bajo su carné. Se guarda en la parte **pública** del perfil (`p.avatar`), así que lo ve cualquiera, también en la web pública. `avOk()` valida SIEMPRE al pintar (solo `data:image/jpeg;base64` ≤ 14000 caracteres o un emoji corto sin `<>&"'`/`\`); lo demás se ignora. Se pinta junto al ID en todas las listas con `avDeco()`, que `render()` ejecuta al terminar: busca en `#app` elementos hoja cuyo texto es exactamente un ID de piloto (p. ej. `<span class="mono">NXR103</span>`) y les antepone el avatar (no toca el carné, formularios ni botones). Un ID dentro de una frase («NXR103 · Ana») no lleva avatar. Staff con permiso `pilotos` puede quitarlo desde Staff › Pilotos («Quitar avatar»). La migración 043 limita en la base de datos el tamaño del avatar (14000 caracteres) para que nadie infle la descarga de perfiles.

### 5.41 Avatar: personajes Nexora, 40 px y foto 128 px (`src/11zn-avatar.js`, migración 044)
Ampliación de 5.40. Además de emoji o foto, el piloto puede elegir uno de 16 **personajes Nexora** (SVG propios, catálogo `AVN.NXI`, dibujados con `AVN.nxSvg(clave,px)`). Se guarda solo la clave (`p.avatar='nx:avion'`); `avOk()` la acepta únicamente si existe en el catálogo, así que el SVG nunca sale del dato guardado. Tamaño único en toda la web: **40 px redondo** (`.nxav`), 64 px en la vista «Ahora» de la tarjeta (`.nxav-l`). La foto subida pasa de 72 a **128 px** (JPEG, límite `AV_IMG_MAX` = 30000 caracteres). La migración **044** sube el check `profiles_avatar_len` de 14000 a 30000 (not valid: solo escrituras nuevas). Los avatares ya guardados siguen valiendo. Para añadir un personaje: nueva entrada en `NXI` (clave solo letras minúsculas, 3-14) con `es`, `en`, `bg`, `s` (SVG en viewBox 64).

### 5.42 Hombreras de rango en todas las vistas
`rkTag(s,w)` (en `src/02-data-state.js`) pinta la hombrera (`epau`, 1 a 4 barras doradas; Comandante suma estrella) junto al nombre del rango (`.rk-t`). Se usa en la plantilla pública (`vapRoster`), la tabla de pilotos de staff, las tablas de ranking del portal, la ficha del piloto y el informe de revisión; el carné y «Rangos por horas» ya la llevaban. `vapRangos()` (`src/11w-vap.js`) añade en la web pública de Pilotos la tarjeta «Rangos y hombreras» con las horas de cada rango (`rkMin`, respeta los cambios de staff). Sin migración.

### 5.43 Globo en los mapas en vivo (`src/11zo-globo.js`)
Todos los mapas en vivo (`liveMap`: portada, portal del piloto, web pública) llevan un interruptor **Mapa / Globo** (`.lm-mode`, acción `lmmode`). La elección se guarda por mapa en `localStorage` (`nx_lmg`, clave = JSON de las opciones del mapa); por defecto la portada (`{}`) arranca en globo y el resto en mapa plano. El globo es un `<canvas class="glc">` propio, sin librerías: proyección ortográfica de los países de `GEO` (ahora `geoBuild` también devuelve `rings`, `bl` y `cl`), retícula, atmósfera y estrellas. Los vuelos usan los colores de cada red: VATSIM `#38BDF8`, IVAO `#FB7185` (`GLBC`), con ruta completa tenue, tramo recorrido brillante, avión orientado y ficha al tocarlo (`lmInfo`, la misma del mapa plano). Arrastrar gira, la rueda del ratón, el pellizco y el doble clic hacen zoom (con el globo ya alejado al mínimo y la rueda hacia abajo no se captura, para seguir bajando por la página), +/−/⌂ también funcionan; gira solo despacio salvo con «reducir animaciones», vuelo seleccionado o arrastre. En la portada se dibujan además ~22 rutas de la compañía muy tenues (`lmDeco`, muestra fija de `RT`). Un único bucle `glFrame` (~30 fps) dibuja solo los lienzos visibles. Para refactorizar `mapInner` se extrajeron `lmChrome` (leyenda, interruptor y zoom) y `lmInfo` (ficha). Sin migración. El interruptor (`.lm-mode`) está en la lista de exclusiones de los gestos del mapa plano (`pointerdown`/`dblclick` en `11j-mapa.js`); si no, el toque «Mapa → Globo» redibujaba el mapa antes del clic y se perdía.

### 5.44 Etiquetas de aeropuerto del mapa plano
El punto y el nombre del aeropuerto van ahora en el mismo grupo escalado (`<g class="ks">`) y `.apl` ya no escala su tamaño de letra con `--k`: antes el texto se separaba del punto al acercar el zoom (el desplazamiento de 2,6 unidades no escalaba con `--k` y el punto sí).

### 5.45 Contadores de la portada que suben al verse
`countUp()` (`src/08c-views.js`) ya no arranca al dibujar la portada: observa cada cifra (`[data-count]`, con `data-cid`) con `IntersectionObserver` y la anima al entrar en pantalla, desde el valor anterior hasta el actual. `CU_DONE` recuerda el último valor animado por cifra, así que los redibujados posteriores muestran la cifra final sin repetir la animación (y con «reducir animaciones» se muestra directa). La línea fina inferior de cada cifra se llena con la variable CSS `--cu` (0→1). Sin migración.

### 5.46 Mural de la comunidad (`vapMural`, portada)
`vapMural()` (`src/11w-vap.js`) pinta en la portada, tras «Cómo funciona», hasta 12 pilotos activos con avatar grande (personaje, emoji, foto o inicial), nombre de pila (igual que la plantilla pública: sin apellidos), ID y hombrera, con anillo verde si el piloto vuela ahora (`liveFlights`). Usa `.avc` para que `avDeco` no añada un segundo avatar junto a los ID. Si hay más de 12 enlaza a la plantilla completa (`#pilotos`). Sin migración.

### 5.47 Carné: brillo que sigue al ratón, avatar y descarga (`src/11zp-carne.js`)
El carné (`pilotCard`, `src/08c-views.js`) reacciona al puntero: variables CSS `--mx/--my` (brillo `.idc-hol`) y `--tx/--ty` (inclinación de ±4-6°) solo con ratón (`hover:hover`) y sin «reducir animaciones». Si el piloto no tiene foto de carné pero sí avatar, el avatar ocupa el hueco de la foto (`.idc-av`). El botón «Descargar carné» (acción `cdl`, solo en el carné propio) genera con `carnetPng()` un PNG de 1080×680 dibujado en un `<canvas>` (sin librerías): foto, avatar (personaje, emoji o imagen), nombre, ID, rango, hombrera (`epau`), cifras y código de barras; el nombre del archivo es `NEXORA-<ID>.png`. Sin migración.

### 5.48 Celebración al subir de rango (`src/11zq-celebracion.js`)
`rkCheck()` (envuelve `render`) compara el rango actual del piloto con el último visto en este navegador (`localStorage` `nx_rk_<ID>`). Si es mayor abre `#rkcel` (`rkShow`): ventana con confeti CSS, hombrera anterior → nueva (`epau`), barra hacia el siguiente rango y botón «Descargar carné» (`cdl`). La primera vez en un navegador solo guarda el rango, y no se evalúa hasta que `CL.loaded` (datos de la nube cargados) para no felicitar por un rango antiguo; si el rango baja solo se actualiza el valor. Escape, clic fuera o «Cerrar» la cierran; con «reducir animaciones» no hay confeti. Sin migración.

### 5.49 Línea de tiempo del piloto (`src/11zr-timeline.js`)
`tlEvents(pid)` recorre los vuelos completados en orden y genera hitos: primer vuelo, primera ruta larga (≥3000 NM), ascenso a cada rango (fecha del vuelo en que se alcanzan las horas de `rkMin`, contando el ajuste positivo de horas), 100/250/500/1000 h, 10k/50k/100k NM y 10/50/100/250 vuelos. `vapTimeline(pid)` los pinta (tarjeta `.tl`) y añade al final el siguiente rango bloqueado. Se muestra en `vPerfil` bajo las medallas. No usa datos nuevos: sin migración.

### 5.50 Pasaporte: mis destinos (`src/11zs-pasaporte.js`)
`vapPasaporte(pid)` (tarjeta `.pp` en `vPerfil`, sobre la trayectoria) muestra aeropuertos, países, millas y vuelos del piloto, un globo con sus tramos volados y chips «sello» por país (bandera + nº de escalas). Reutiliza el globo de `11zo-globo.js`: el lienzo lleva `data-k='{"pass":"<ID>"}'`; en `glDraw`, si `o.pass`, no se dibujan vuelos en vivo (`F=[]`) y se trazan en dorado los tramos de `ppData(pid)` (vuelos completados, tramos A-B únicos) con sus aeropuertos. El lienzo necesita su propia regla `.pp-g canvas.glc` (position absolute 100 %). Sin migración.

### 5.51 Flota: tarjetas con especificaciones (`acCard`, `src/11zt-flota.js`)
`acCard` (flota pública y tira de la portada) muestra ahora asientos, alcance (NM) y velocidad (kt) tomados de `TYPES`, y el botón «Volar este avión» (`A.flyac`): fija `ui.fl.type` y lleva a la lista de vuelos (`p-vuelos` con sesión, `operaciones` sin ella), que ya filtraba por tipo. En la tira de portada (`.fleet-s`) se ocultan las especificaciones. La acción vive en `11zt-flota.js` porque `A` se define en `10-actions-forms.js` (después de `06-…`). Sin migración.

### 5.52 Vuelo de bienvenida (globo de la portada)
En `glDraw` (`src/11zo-globo.js`), solo para la clave `{}` (hero), un avión recorre una a una las rutas de `lmDeco()` (11 s por ruta, aceleración suave, estela lima y puntos de origen/destino). Es decorativo y no depende de vuelos reales. Con «reducir animaciones» queda quieto a mitad de la primera ruta. Sin migración.

### 5.53 Sonidos opcionales (`src/11zu-sonidos.js`)
Apagados por defecto; ajustes solo en el navegador (`localStorage` `nx_snd`: `on`, `vol`, `ev:{land,res,rank}`). Sonidos sintetizados con WebAudio (`sndPlay(k,force)`: campanilla de cabina, aviso, fanfarria), sin archivos. `sndWatch()` (envuelve `render`) avisa al completarse un vuelo del piloto (+ toast) y al llegar una notificación no leída; empieza a contar tras cargar los datos de la nube, así que no suena al abrir la web. La fanfarria se dispara desde `rkShow` (5.48). Tarjeta «Sonidos» (`vapSonidos`) en `vPerfil`; el volumen usa su propio listener `change` porque el despachador `data-a` solo escucha `click`. Sin migración.

### 5.54 Selector de avatar en Perfil
`avCard(p)` (personajes Nexora, emojis, subir foto, quitar) se muestra ahora en `vPerfil` bajo las medallas; antes colgaba debajo del carné en el portal (`pilotCard`). El carné sigue ahí con su botón de descarga. Sin migración.

### 5.55 Trayectoria en horizontal
La tarjeta «Mi trayectoria» (5.49) pasa de lista vertical a una fila horizontal (`.tl-l` flex con scroll lateral, hitos de 150 px unidos por una línea). En móvil se desplaza sola al último hito; en pantallas anchas empieza por el primero. Solo CSS y un pequeño ajuste en `11zr-timeline.js`. Sin migración.

### 5.56 Reportes de vuelos: editar y borrar (`src/11zv-reportes-admin.js`)
Solo Admin (`isAdmin(me())`, comprobado en la tabla y en cada acción/formulario). En `vSReportes` (`11m-staff-extra.js`) hay una columna con «Editar» y «✕».
- **Editar** (`A.vedt`/`F.vedt`): origen y destino (ICAO, validados con `geo`), fecha y hora de salida UTC, duración (min) y distancia (NM), con motivo obligatorio. Se recalcula `arrTs`, se elimina el apunte `fl:<id>` de `S.tx` y se regenera con `flightTx(e)` (si el vuelo está «Completado»), se marca `e.ed={by,ts,why}`, se llama a `settle()`, se avisa al piloto (casilla «Avisar al piloto», marcada por defecto) y se audita con los valores anteriores.
- **Borrar** (`A.vdel`/`F.vdel`): motivo obligatorio; quita el vuelo de `S.log`, su apunte de `S.tx`, oculta la reserva asociada (`entryId`), recalcula con `settle()`, avisa al piloto con el motivo (casilla «Avisar al piloto», marcada por defecto) y audita (con «sin aviso al piloto» si se desmarca). Horas, millas y rango se derivan de `S.log`, así que se actualizan solos.
Sin migración.

### 5.57 Revisión: aviso a todo el staff cuando se ha pedido una explicación (`src/11zw-revision-aviso.js`)
`A.vask` («Pedir explicación») marca el vuelo con `e.ask={by,n,ts,j0}` (`j0` = justificación que había en ese momento). `askOpen(e)` es verdadero mientras el piloto no haya cambiado su justificación. La marca se ve para todo el staff en la lista de revisión (`askTag`, columna Justificación) y en el reporte del vuelo (`askBox`). `A.vap` y `A.vrj` pasan por `askGuard`: si otro miembro del staff (no quien pidió la explicación) intenta aprobar o rechazar con la explicación pendiente, se le pide confirmación («Aprobar/Rechazar igualmente»). No bloquea, solo avisa. Las acciones originales se conservan como `vapx`/`vrjx`. Sin migración.

### 5.58 Tarjeta «Tu avatar» reorganizada
`avCard` (`src/11zn-avatar.js`) pasa a dos columnas (`.avc2`): a la izquierda vista previa grande del avatar actual (132 px), su tipo (personaje, emoji o foto), zona de «Subir imagen» (botón con borde discontinuo, mismo `#av-in` y `A.avimg`) y «Quitar avatar»; a la derecha, personajes Nexora (58 px) y emojis, con el elegido marcado (`.on`, también en emojis). La nota de uso va debajo, a todo el ancho. En móvil se apila. Los manejadores (`avnx`, `avemo`, `avimg`, `avdel`) no cambian. Sin migración.

### 5.59 Organigrama: «Co-CEO» pasa a «Director ejecutivo»
En `ORG_ROLES` (`src/11y-organigrama.js`) el cargo con clave `coceo` ahora se muestra como «Director ejecutivo» / «Executive director». Se mantiene la clave, así que quien ya tuviera ese cargo asignado lo ve renombrado sin tocar nada (si el cargo se guardó como clave, no como texto libre). Sin migración.


**Rutas de tour: IATA y OACI son el mismo aeropuerto.** Las reservas guardan el código del catálogo (a veces IATA: CPH, ARN) y los vuelos que llegan de la red llevan OACI (EKCH, ESSA). `sameRt(r,a,b)` (`src/02-data-state.js`) compara las rutas por OACI (`icaoOf`), así que una etapa guardada como CPH→ARN reconoce un vuelo EKCH→ESSA. Se usa en `tourProg`, `tourLegOf`, `stAcOk`, "Ver motivos" y las vistas que cruzan rutas con tours.

**Códigos de aeropuerto: todo en ICAO.** Regla: para contar vuelos, tours, retos y pasaporte solo cuenta el ICAO; el IATA es información (se muestra al pasar el ratón y vale para buscar). El catálogo global (`APX`) va por IATA y la red de vuelo trae ICAO, por eso hay tres capas:
1. *Leer por ICAO*: `icaoOf(c)` y `sameRt(r,a,b)` (`src/02-data-state.js`) en `tourProg`, `tourLegOf`, `metric('airports')`, pasaporte, `findF`, «ya tienes esta ruta», filtros de rutas/hub, puntuación de sugerencias, búsqueda de reportes y quitar aeropuerto de la red.
2. *Guardar ICAO*: el editor de tours (`tbrt`), el importador de tours y las reservas (`doReserve`, `mkRes`, `free`) guardan `icaoOf(...)`. Migración **049** (`049_log_siempre_icao.sql`): si el plan de vuelo no trae aeropuerto, `nx_net_finish` usa `fromI/toI` de la reserva antes que su clave de catálogo. Es la 048 con solo ese cambio.
3. *Limpiar lo antiguo*: Staff → Aeropuertos → «Añadir / importar» → tarjeta «Códigos de aeropuerto: todo en ICAO» (`src/11zz-normalizar-codigos.js`, solo admin). Muestra cuántos vuelos, reservas y tours tienen código IATA y los pasa a ICAO con confirmación; queda en la auditoría. `norm(c)` sigue convirtiendo ICAO→clave del catálogo solo para buscar coordenadas y nombres (`geo`, `apName`).

**Permiso «Reportes» (editar y borrar reportes de vuelo).** Nuevo permiso de nivel de staff (`PERMS` en `src/08b-core.js`, casilla en Staff → Niveles). Con él, un nivel puede usar «Editar» y ✕ en Staff → Reportes (`vAdm()` ahora es `can('reportes')`; el admin siempre puede), con motivo obligatorio y registro en Auditoría como antes. El permiso «Revisión» solo da ver la lista y aprobar/rechazar vuelos en revisión; no edita reportes. `can()` acepta alternativas con `|` (la pantalla Reportes pide `revision|reportes`). Migración **050** (`050_permiso_reportes.sql`): `has_perm('revision')` también es verdadero para quien tenga «reportes», porque editar un reporte escribe en `log`, `res`, `tx`, `inc` y `notes` (que protege «revision»); en la web, aprobar/rechazar sigue dependiendo solo de «revision». El rol Operaciones por defecto no lo incluye.

**Vuelos en directo desde la conexión.** `nx_public_flights` (migración **051**, `051_vuelos_publicos_desde_conexion.sql`) ya no exige haber superado 30 kt: un piloto NXR conectado con plan de vuelo (origen y destino) sale en el panel y el mapa públicos desde que se conecta. Mientras `max_gs < 30` el vuelo lleva `gnd:true` y la web lo muestra «En tierra» (`STL.gnd`), no lo da por llegado aunque esté cerca del destino (`pubArr`, `liveFlights`) y lo pone en el origen del mapa. Deja de verse como antes: 10 minutos sin verlo en la red (`last_seen`). Si se conecta y se desconecta sin volar no queda vuelo ni reporte: `nx_net_finish` descarta las sesiones con `max_gs < 100`. No cambia el criterio de desconexión en vuelo (último `gs ≥ 80` → revisión), ni el fin de vuelo por parada, ni los reportes.

**Billete «Vuelo en curso» (vuelos sin reserva).** Un piloto conectado en la red cuyo vuelo no es una reserva (típicamente una etapa de tour) ve en el Centro de operaciones, encima de «Mis reservas», la tarjeta «Mi vuelo en curso» (`src/11zza-billete-curso.js`: `vpassOf`, `vpass`, `vpassBlock`, botón «Ver en el mapa» = `A.vlive`). Sale de `liveFlights()` (la lista pública de la red): ruta, estado (En tierra / En vuelo / Desembarcando), nm restantes, ETA, aeronave, red, velocidad y, si el remark casa con un tour, el nombre del tour y la etapa (`vpTour`). No sale si ya hay una reserva en vuelo con esa ruta (esa usa su billete normal) ni se muestra a otros pilotos. Migración **052** (`052_vuelo_en_curso_remark_propio.sql`): `nx_public_flights` añade `rmk` solo cuando el vuelo es del propio usuario que consulta (`auth.uid()`); para el resto y sin sesión va vacío, porque el remark es texto libre del piloto.

**Una reserva caducada no se liga a vuelos nuevos.** `nx_find_res` (migración **053**, `053_reserva_caducada_no_liga.sql`) aplica en el servidor la misma caducidad que la web: una reserva `reserved` o `checkedin` solo se liga mientras `ahora ≤ expires` (o `depTs + 4 h`, o `created + 4 h` si no hay más datos). Las `flying` no caducan. Antes la caducidad solo la marcaba la web al abrirla el piloto, así que un charter abandonado seguía «reservado» en la base de datos y capturaba, días después, cualquier vuelo con la misma ruta (por ejemplo una etapa de tour, que pasaba a contar como vuelo libre). No cambia la web ni toca las reservas existentes; las viejas dejan de ligarse en cuanto se ejecuta.

### Descargas con varios archivos
Una descarga (`S.dl`) puede llevar varios archivos en `x.fs` (cada uno `{kind:'file'|'link', url|data, fname, size, path, mime}`). Las antiguas guardan un único archivo en los campos `kind/url/data/fname/size/path`; `dlFiles(x)` las lee igual, así que no hace falta migrar nada. En el staff el selector admite varios archivos a la vez; al editar se listan los actuales con «Quitar» y lo nuevo se **añade** (antes reemplazaba). Un enlace externo cuenta como un archivo más. En la nube cada archivo va a Storage `downloads` (si falla uno se borran los ya subidos) y al quitar o eliminar se borran sus rutas. El piloto ve un botón por archivo en la misma tarjeta (`dlget` recibe `id#índice`). Sin nube el total de la descarga está limitado a 1,5 MB. No hay migración SQL.

### Estela del mapa = camino real recorrido (migración 054)
`net_sessions.trk` guarda `[[lat,lon],…]` del vuelo: un trigger (`nx_net_trk`, antes de insertar/actualizar lat/lon) añade un punto cada ≥ 1,5 nm mientras la velocidad es ≥ 40 kt y la sesión está en `live`; con ~500 puntos descarta uno de cada dos. No se toca `nx_net_ingest`. `nx_public_flights` devuelve `trk` solo para vuelos en directo (los terminados no lo llevan). En la web (`mapInner` y el globo) la estela es una línea fina con degradado que sigue esos puntos y acaba en el avión; sin `trk` (reservas propias o sesiones anteriores a la 054) es un tramo recto origen→avión. Ya no se dibuja la línea entre las dos ciudades de todos los vuelos: la ruta completa (punteada) solo sale del avión pulsado.

Ajuste posterior: la estela vuelve a tener forma de cometa (más ancha hacia el avión, con degradado) pero siguiendo el camino real (`trk`). Al pulsar un avión la ruta es: lo volado (camino real, línea continua) + lo que falta hasta el destino (punteado desde la posición del avión); si el camino guardado empieza lejos del origen (conexión a mitad de vuelo) se añade el tramo punteado origen→primer punto. Sin `trk` se sigue dibujando origen→destino. Siguen sin dibujarse los waypoints reales del plan de la red (no hay base de datos de fixes ni aerovías); solo el piloto dueño ve su plan de SimBrief.

Pulido del mapa: al pulsar un avión (en el mapa o desde la lista) `lmFit` (en `11j-mapa.js`) encuadra origen, destino y avión con margen; el tramo que falta de la ruta va punteado y animado hacia el destino (`marcha`); el avión pulsado lleva un halo que late (`.halo`); y con un avión pulsado solo se dibujan sus dos aeropuertos. Las animaciones se desactivan con «reducir movimiento».

Globo: se quitó el «vuelo de bienvenida» (el avión decorativo que recorría las rutas de la portada; las rutas tenues de fondo siguen). Ahora el cielo del globo (`glSky` en `11zo-globo.js`) lleva 3 satélites en órbita —pasan por detrás y por delante de la Tierra— y una estrella fugaz cada 6-14 s. Con «reducir animaciones» los satélites quedan quietos y no hay estrellas fugaces. Solo afecta al globo, no al mapa plano.

Globo: también se quitaron las rutas tenues decorativas de la portada (`lmDeco`). El globo solo dibuja vuelos reales, reservas del piloto y pasaporte.

Globo: día y noche reales (`glNight` en `11zo-globo.js`). El Sol está en el punto subsolar de la hora UTC (declinación y ecuación del tiempo aproximadas); la sombra se calcula por píxel en un lienzo de 112×112 que se escala sobre el globo (crepúsculo cálido en el terminador) y ~140 ciudades fijas (`GL_CITIES`) se iluminan en el lado oscuro con un leve parpadeo (quieto con «reducir animaciones»). Es solo visual: no usa datos del servidor.

Luces nocturnas del globo: `GL_CITIES` (~270 ciudades, más densas en India, China, Japón, Java, Nigeria, Nilo, Europa, este de EE. UU. y Brasil) y `glLights()` rodea cada ciudad de luces menores (tantas como su tamaño, posiciones fijas con semilla) para que las zonas muy pobladas brillen en mancha. Se dibujan con un sprite precalculado (`glSpr`), ~5 ms por fotograma.

Luces nocturnas (ajuste): `glLights()` suma, a las ciudades fijas, un punto por cada aeropuerto del catálogo con rutas (`APX` + grado en `RT`), tan grande como lo conectado que esté. Así la distribución sigue la actividad humana real de cada zona (costa oeste de EE. UU., Alaska, Hawái, Siberia…) y no solo las grandes capitales. Se recalcula al cargar `RT`. Las luces son más pequeñas y tenues para que no tapen los aviones (que se dibujan encima).

### Avisos de marketing a Discord (migración 055)
Trigger `nx_on_marketing` sobre `nx_docs` (`tx` y `log`) que publica en un webhook de Discord SOLO hitos destacados: tour o evento completado (la transacción con `ref` `tour:`/`ev:`, la misma que genera el certificado), primer vuelo completado de un piloto, vuelo largo (≥ 3000 nm, constante `v_long`) y «vuelo de la comunidad» (uno de cada 10 vuelos completados de toda la compañía, constante `v_every`). Usa una integración de Staff › Integraciones de tipo Webhook cuyo nombre contenga «spotters» (se llama «spotters-nexoraair»; migración 056, que sustituye el criterio «discord»+«marketing» de la 055; distinta de la de noticias, que busca «discord»); la dirección debe ser un webhook de Discord; sin ella no hace nada. Solo avisa de cosas recientes (< 10 min) y una vez por piloto y logro (`nx_mkt_sent`). Los vuelos que pasan por revisión y se aprueban después no avisan. El tour/evento se detecta cuando el cliente escribe la transacción (al abrir la web un piloto o quien revisa), no en el servidor.

### Repetir un vuelo, tarjeta para compartir y ondas en los aeropuertos
- **Migración 057** (`nx_log_trk`): al cerrarse una sesión de red (`net_sessions.state='done'` con `log_id`), copia `net_sessions.trk` (camino real, aligerado a ≤120 puntos conservando el primero y el último) a `nx_docs(coll='log').data.trk`. Los vuelos anteriores a la 054/057 no tienen camino: se dibuja la ruta aproximada origen→destino.
- `src/11zzb-repetir-vuelo.js`: botón ▶ en el Logbook (`vLogbook`) → modal con la animación del vuelo (SVG con `GEO`, trazo progresivo con `pathLength`, avión que sigue el camino, barra de avance, pausa/repetir; respeta `prefers-reduced-motion`). «Descargar tarjeta» (`fpCard`) genera un PNG 1080×1350 en canvas (mapa, ruta, ICAO, ciudades, nm, duración, aeronave, red, piloto, logo y nexoraair.com) y lo guarda con `saveBlob`.
- `src/11zzc-ondas.js`: `lfWatch` (llamado desde `liveFlights`) compara cada actualización con la anterior (máx. cada 2 s; la primera solo memoriza) y registra ondas `LF_PULSES` en el aeropuerto de salida cuando aparece un vuelo recién despegado y en el de llegada cuando llega/desaparece tras ir >85 %. Se dibujan 6,5 s en el mapa plano (`lfPulseSvg`, anillos CSS `onda`) y en el globo (anillos por tiempo en `glDraw`).

### Banner en el aviso de noticias a Discord (migración 058)
`nx_on_news` (trigger `nx_news_discord`, alta de noticia pública) añade `embeds[0].image.url` con el banner de la noticia cuando es una dirección https (banners subidos al bucket `downloads`). Un banner incrustado (`data:`) no puede enviarse a Discord y se omite. Solo se envía al insertarse la noticia: un banner asignado después (Generador de banners) no reenvía el aviso.

### Diagnóstico (migración 059) y reenvío de noticias con banner
- **Qué recoge** (`nx_diag_log`, agrupado por huella del error; cuenta veces, primera/última; estados open/done/ignored; un error resuelto que reaparece se reabre solo): `src/02c-diagnostico-cliente.js` (`dg(kind,msg,src)`) envía a la RPC `nx_diag_report` (anon+authenticated, límites de tamaño y 1500 filas) los errores de la página, promesas rechazadas, recursos (img/script/link) que no cargan, guardados rechazados (`cloudSave`) y consultas públicas fallidas. En el servidor, `nx_diag_srv` anota los fallos de disparadores (`nx_on_news`, `nx_on_marketing`) y `nx_diag_harvest` (pg_cron cada minuto + al abrir el panel) copia a la lista las respuestas HTTP rechazadas de `net._http_response` (avisos a Discord) antes de que pg_net las borre a los 10 min.
- **Panel**: `src/11zzd-diagnostico.js` → Staff › Administración › Diagnóstico (solo Admin; RPC `nx_diag_list`/`nx_diag_set` comprueban `has_perm('admin')`). Incluye estado en vivo de las redes (`net_diag`), integraciones con error y «Copiar informe».
- **Privacidad**: solo texto técnico del error, pantalla sin parámetros, código de piloto y navegador resumido.
- **Noticias → Discord**: `nx_on_news` ahora se dispara también al actualizar el banner (`nx_news_discord_upd`) y reenvía el aviso con imagen una sola vez (tabla `nx_news_sent`) si la noticia se avisó sin imagen y tiene menos de 1 h.
- **Compartir tarjeta**: botón «Compartir» (Web Share API con archivo) en el modal de repetir vuelo; solo aparece donde el navegador lo admite.

### Barras de pestañas con desplazamiento
`src/11zze-menu-flechas.js` (`window.nxTabs`): las `.tabs[role=tablist]` que no caben se desplazan con flechas `‹ ›` (sticky en los extremos). `render()` (src/09-router.js) llama a `nxTabs.snap()` antes de repintar y a `nxTabs.after()` justo después: si la barra nueva es del mismo grupo (mismo primer enlace) se restaura el desplazamiento; si no, se centra la pestaña activa. (Se probó `flex-wrap` y se descartó: las pestañas saltaban de una a dos líneas al pulsar; y recordar la posición con listeners de scroll no era fiable porque el repintado la reinicia.)

### Copias de seguridad (migración 060)
- `nx_backups` (RLS sin políticas): `nx_backup_make(kind)` guarda en un jsonb `docs` (nx_docs), `profiles`, `profile_private`, `airports` (nx_airport_pos) y `visits` (site_visits). pg_cron `nx-backup-daily` a las 03:15 UTC; se conservan las 7 últimas `auto` y las 10 últimas `manual`/`pre-restore`. **No** incluye mensajes privados (nx_msgs…) ni los archivos del bucket (solo sus URL). Un fallo se anota en el Diagnóstico (`nx_diag_srv`).
- RPC para Admin (`has_perm('admin')`): `nx_backup_new`, `nx_backup_list`, `nx_backup_part` (trozos de ≤1000; en `intg` quita `sec`, `url`, `hd`), `nx_backup_colls`, `nx_backup_restore(id, coll, replace)` (hace antes una copia `pre-restore`; `replace=true` borra además lo creado después).
- Web: `src/11zzf-copias.js` → Staff › Administración › Copias de seguridad. Descarga = JSON armado en el navegador pidiendo los trozos. Restaurar a mano desde SQL: `insert into nx_docs(coll,id,owner,data) select e->>'coll', e->>'id', nullif(e->>'owner','')::uuid, e->'data' from nx_backups b, jsonb_array_elements(b.data->'docs') e where b.id = <id> and e->>'coll' = '<coll>' on conflict (coll,id) do update set data = excluded.data;`

### Registro del staff con filtros (diciembre 2026)
- `src/11zzv-auditoria-filtros.js` sustituye la tabla completa de `S.audit` (ts, who, a, tg) de Staff › Auditorías › Registro del staff: resumen (hoy, 7 días, total, más activos), filtros por persona, texto y fechas (`ui.au`, formulario `F.audf`), paginación de 25 filas (`A.audpg`) y descarga CSV del resultado filtrado (`A.audcsv`, usa `csvDownload`). Solo lectura: sin migración. Vuelve a registrar `STF['s-auditoria']` con `stSub` (subpestañas Registro del staff y Redes).
- `src/11zzk-navidad.js`: la tarjeta «Decoración de Navidad» usa el `card()` estándar, igual que el resto de ajustes.

### Restaurar todo (migración 061)
- **Qué hace:** devuelve a como estaban los documentos (`nx_docs`), perfiles, datos privados y posiciones de aeropuertos. Dos caminos, ambos solo Admin (`has_perm('admin')`): (1) desde una copia guardada, `nx_restore_all(id, replace)`; (2) desde un archivo `.json` descargado, `nx_restore_begin()` (hace la copia `pre-restore`) y después `nx_restore_chunk(parte, filas)` en trozos de 200.
- **Seguridad:** en la web hay que escribir `RESTAURAR` para confirmar, y el cuadro muestra los documentos actuales frente a los de la copia. Siempre se guarda antes una copia `pre-restore` (aparece como «Antes de restaurar»): para deshacer, se restaura esa.
- **«Solo recuperar»** (`replace=false`) devuelve lo borrado o cambiado y no toca lo creado después; **«Exactamente como estaba»** (`replace=true`) también borra, en las colecciones que trae la copia, lo creado después. La restauración desde archivo nunca borra.
- **Disparadores:** `nx_restore_rows` ejecuta `alter table … disable trigger user` en `nx_docs` y `profiles` y los vuelve a activar al terminar (es transaccional), para no reenviar noticias a Discord ni correos de alta ni saltar `profiles_guard`.
- **Integraciones:** el archivo descargado no lleva `sec`, `url` ni `hd`; al restaurar desde archivo los documentos `intg` se **fusionan** (`data || nuevo`) para no borrar las credenciales que ya hay. Desde una copia guardada (que sí las lleva) se reemplazan.
- **Perfiles:** solo se restauran si existe su cuenta en `auth.users`; el resto cuenta como «omitidos». Si algún día se reconstruye un proyecto nuevo, los pilotos tendrían que volver a registrarse; los documentos sí se recuperan. En `nx_docs`, un `owner` que ya no existe se deja en null.
- **Recuperación ante desastre:** código en GitHub (revertir una PR o `gh workflow run pages.yml --ref main`); datos desde la copia guardada o el JSON; después volver a poner las claves de integraciones (VATSIM, IVAO, Discord, CARTO) y cambiar contraseñas en GitHub, Supabase, dominio y Raiola si fue un acceso indebido. Convén descargar un JSON al mes y guardarlo fuera de Supabase.
- Web: `src/11zzf-copias.js` (`bkall`, `bkallgo`, `bkfile`, `bkfgo`, `bkConf`/`bkOk`). Probado con un Postgres local (restaura, fusiona intg, no dispara los triggers).

### Estela del avión (corrección)
`tailD` (src/08b-core.js) limita el ancho a un 6 % del largo del rastro (`wm=min(wm,len*.06)`): con un rastro corto y mucho zoom el ancho (que escala con el zoom) producía triángulos enormes.

### Zoom del globo
- Zoom hasta ×16 (`GL_KMAX`) con rueda, pellizco, doble clic y botones +/−; al acercar, el centro se desplaza hacia el punto señalado (`glZoomAt`, `glUnproj`), como en el mapa plano. Con zoom (>1,6) el globo deja de girar solo.
- Al pulsar un avión (`lmSelect` → `glFit`) el globo se centra entre origen, destino y avión y ajusta el zoom para que quepan los tres.
- Con zoom >2,4 se piden las costas de Natural Earth 50m (`geo/countries-50m.json`, que el despliegue descarga en `pages.yml`; si no está, a jsDelivr) y se dibuja solo lo que cae en la vista (`glBB`, `far`). Las luces de ciudades se atenúan y no crecen con el zoom.

### Noche y luces en el mapa plano
`src/11zzg-noche-mapa.js`: `lmNightLayer()` (llamado en `mapInner` entre las teselas y las rutas/aviones) pone dos `<image>` Mercator generadas en canvas cada 3 min (`lmNightBuild`, blobs con `createObjectURL`): sombra de la noche con crepúsculo suave (posición del Sol igual que `glNight`, `lmSun`) y luces de `glLights()` solo donde es de noche (mezcla `screen`). Las luces se atenúan con el zoom por CSS (`opacity` con `--k`). Interruptor ☾ en `.lm-ctl` (`A.lmnight`, `localStorage nx-night`), que también apaga la noche del globo (`glNight`).

### Estela del avión (mapa plano)
En `mapInner` (`src/08b-core.js`) la estela ya no es el cometa de `tailD`: es una línea (`pxD(fp)`, clase `.ft`) que sigue el camino real guardado (`f.trk`; sin él, el plan de SimBrief o el arco origen→avión), en lima de la marca con degradado que solo se apaga al principio. Con el avión pulsado se añade lo que falta hasta el destino punteado en gris (`.rp`). `tailD` sigue existiendo por si se usa en otra vista.

### Cohetes y ovnis en el globo
`src/11zzh-extras-globo.js`: adorno poco frecuente, **solo en el globo** (el mapa plano solo tiene noche y luces). Un temporizador (15 s) crea, con baja probabilidad y si hay un globo a la vista, un evento `FX`: cohete desde una base real que mire de frente al espectador (`FX_PORTS`) o, más raro, un ovni que cruza el cielo de lado a lado sin posarse. `glDraw` (`src/11zo-globo.js`) llama a `fxGlobeDraw(X,pr,R)` tras restaurar el recorte de la esfera y lo dibuja a partir de la hora del evento (sin estado propio); el cohete sigue una curva en pantalla que sale del globo hacia el espacio (acelera y se hace pequeño hasta apagarse); mientras dura, la rotación automática se ralentiza. Se apaga con `prefers-reduced-motion` o `localStorage nx-fx=0`. Prueba: `nxFx('rocket',true)` / `nxFx('ufo',true)` en la consola (gira el globo hasta el sitio).

### Ahorro de tráfico de Supabase (sincronización adaptativa)
Supabase gratis incluye 5 GB/mes de salida. Para no pasarse, en `src/02b-cloud.js`: `CL.act` guarda la última actividad del usuario (ratón, teclado, toque, rueda) y `nxGap()` devuelve cada cuánto sincronizar en segundo plano: 30 s con actividad, 60 s tras 2 min quieto, 2 min tras 10 min y 5 min tras 30 min (con la pestaña oculta no se consulta). Un temporizador de 10 s comprueba `CL.tPull` (hora de la última lectura) contra `nxGap()`; al volver a la pestaña solo sincroniza si pasaron más de 20 s. Dentro de `cloudPull`, `nx_public_activity`, `nx_public_pilot_hours` y `nx_public_stats` solo se piden cada 5 min (`CL.tPub`; `nx_public_flights` sigue en cada lectura porque es el mapa en vivo) y la comprobación IVAO del staff (`ivao_check`) se cachea 3 min (`CL.ivC/ivT`). `mbPoll` (`src/11z9-mensajeria.js`) pasa de 20 s a 2 min tras 10 min sin actividad. Los días de más consumo (5, 6 y 8 de dic.) fueron de desarrollo intenso con la sincronización anterior (PR #324 ya la hizo incremental).


### Ahorro de tráfico (diciembre 2026) y herramientas de administración
- **Lecturas** (`02b-cloud.js`): `cloudPull(bg)`. Las automáticas (`bg=true`) reutilizan perfiles 5 min y datos privados (llevan la foto del carnet, ~12 KB por piloto) 15 min (`CL.pc`), y piden de `nx_docs` solo lo modificado desde `CL.rMax`; el índice completo (detecta borrados) cada 5 min y siempre en lecturas manuales o tras guardar. Al guardar o cambiar un código se invalida `CL.pc`.
- **Caché local**: `rcLoad/rcSave/rcClear` guardan `CL.rc` en IndexedDB (`nx-rc`, una entrada por usuario) para que al recargar solo se descarguen los documentos cambiados. Se borra al cerrar sesión (`rcClear()` tras cada `signOut`).
- **Contador de descarga**: `src/11zzt-herramientas-admin.js` pasa un `fetch` propio (`nxFetch`) al cliente de Supabase; cuenta bytes por tipo (`NXM`). Si una pestaña supera 8 MB en 10 min o 30 MB en 1 h avisa en Diagnóstico (tipo `datos`, una vez por pestaña). La cuota real del mes solo la da Supabase (Organization → Usage).
- **Imágenes**: `src/11zzs-optimizar-imagenes.js` (Mantenimiento) recomprime las imágenes `data:image/…` de fleet, brand, partners, rew, social, docs, tours, news y events (nada cambia hasta «Aplicar»). Las subidas nuevas pasan por `imgEnc()` (WebP si el navegador lo permite).
- **Navegación agrupada**: `src/11zzu-staff-agrupado.js` (`stSub`) agrupa páginas en subpestañas: `s-diagnostico` (Estado y pruebas, Errores, Redes, Copias, Mantenimiento), `s-auditoria` (staff + redes), `s-normativa` (normativa + guía), `s-organigrama` (+ calendario administrativo); y el grupo «Comunicación». Las direcciones antiguas se redirigen con `STAL` (router).
- **Guardado** (`cloudPush`): si el servidor rechaza una colección por RLS, se prueba colección a colección, se guarda lo permitido y el aviso nombra la rechazada.
### Ausencia y eliminar cuenta desde la ficha (diciembre 2026)
- `src/11zzw-ficha-acciones.js` envuelve `pilotFile` (`08d-pilot-file.js`) y añade al final de la ficha la sección «Ausencia y baja».
- **Ausencia por el staff** (permiso `pilotos`; no en la propia ficha): `A.psaway` abre el formulario `F.psaway` (motivo de al menos 5 caracteres y fecha de vuelta opcional) y guarda `p.away={why,ts,until,by}`, el mismo dato que usa la ausencia del piloto, así que reservas, inactividad y avisos funcionan igual. `A.psawayoff` lo quita. Ambas registran en la auditoría y avisan al piloto. Sin migración.
- **Eliminar cuenta**: botón rojo solo para Admin (y no sobre la propia cuenta). Usa `deluser`, que ya pide confirmación (`cfmAsk`) y en la nube llama a `remove_pilot`. La lista de pilotos sigue mostrando «Eliminar cuenta» cuando el piloto la ha solicitado.

### Correos a pilotos (migración 062)
- Staff › Comunicación › **Correos** (`src/11zzx-correos.js`, solo Admin: `SPERM['s-correos']='admin'`). Se redacta el mensaje, se elige **la cuenta desde la que sale** (`operaciones@`, `contacto@`, `direccion@`…, lista editable en `S.brand.mailFrom`, sin esquema nuevo) y los destinatarios: todos los activos o los pilotos marcados uno a uno (lista con buscador por ID o nombre). Botón «Enviarme una prueba» y ventana de confirmación con el número de destinatarios antes de enviar. Cada envío se anota en la auditoría («Envió un correo a pilotos»).
- Servidor: `nx_mail_send(p_from, p_subject, p_html, p_ids, p_test)` (security definer; exige `has_perm('admin')`; remitente `^…@nexoraair.com$`; asunto ≤ 150, mensaje ≤ 20000, ≤ 200 destinatarios; solo perfiles `Active`; un correo por piloto). Los correos se leen de `auth.users` en el servidor: nunca llegan al navegador. `nx_mail_from` hace el POST con `net.http_post` a la **misma integración de correo** que ya envía las altas (Staff › Integraciones: dirección + clave), cambiando solo el remitente.
- Script del hosting: `tools/enviar-correo.php` ahora lee `from` de la petición (formato «Nombre <cuenta>» o solo la cuenta) y solo lo acepta si está en `$PERMITIDAS`; si no, usa `$FROM`. Hay que subir la versión nueva a Raiola, mantener el `$TOKEN` (mejor cambiarlo por uno nuevo y ponerlo igual en Integraciones) y comprobar que las cuentas existen en cPanel. El límite de envíos por hora lo marca el hosting.
- Probado en un Postgres temporal (permisos, remitente ajeno, sin integración, solo activos, prueba al propio admin, anon sin acceso).

### Inocentada del 28 de diciembre
- `src/11zzy-inocentada.js`. Se controla en Staff › Configuración de la página (solo Admin), tarjeta «Inocentada»: `S.brand.fools = {mode:'auto'|'on'|'off', day, flip, plane, text}` (sin esquema nuevo). En «Automática» solo se ve el día indicado (hora de Madrid, `nwDay()`).
- Dos bromas visuales sin consecuencias: la web del revés (`html.ino-flip`) y un avión que persigue el ratón. Con el segundo clic o tecla se acaban y sale el aviso (el primero solo saca un globo) «¡Inocente, inocente!». Ese primer clic no llega a la web. Se corta sola a los 60 s y cada navegador la ve una vez ese día (`localStorage nx-fools-<día>`). Respeta «reducir movimiento».
- «Vista previa» la prueba sin marcarla como vista. «Reiniciar en este navegador» borra la marca local. Para apagarla del todo: Estado = Apagada.
