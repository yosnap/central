# Changelog

## 0.7.1 — 5/12/2026

- **Login con límite de intentos**: tras 5 contraseñas incorrectas desde una misma dirección, esa dirección queda bloqueada 15 minutos (desde su primer fallo) y la pantalla dice cuánto falta. Durante el bloqueo no se comprueba la contraseña, así que tampoco entra la correcta; entrar bien borra la cuenta. La cuenta vive en la memoria del proceso web: se pierde al reiniciar o desplegar.

## 0.7.0 — 5/12/2026

- **Retirados los módulos de agenda y correo**: se eliminan las páginas /agenda y /correo, la integración OAuth de Google (Gmail y Calendar), el endpoint /api/v1/agenda, las herramientas MCP search_messages y list_events y los modelos MailAccount, SavedMessage y CalendarEventLink (con los valores GOOGLE y GOOGLE_APP de IntegrationConnection). Los calendarios y el correo se gestionan fuera; la integración de Google que queda es la de Search Console y Analytics por proyecto. Copia de la BD de producción previa al cambio en backups/.
- **Proyectos**: nueva columna «Situación» con filtro (Alerta crítica / Avisos / Sin avisos): resume vulnerabilidades abiertas por actualizar, ramas de framework sin soporte y auditorías fallidas o caducadas.
- **Seguridad**: dependencias actualizadas — cross-spawn 7.1.2 (GHSA-ghv9-86vm-4v8m crítica, GHSA-m6qr-m48x-3xhh), effect 3.22.6 (GHSA-7589-6fvf-x4pw) y ws 8.23.1 (GHSA-37g9-w4hg-h9qr), con overrides en package.json porque ws y effect venían fijados por engine.io-client y @prisma/config.

## 0.6.10 — 3/12/2026

- Servidores, servicios Docker: arreglados dos fallos del script de lectura que dejaban servicios sin imagen ni dominios. Uno grave: el campo de reinicio de los servicios de Swarm (`.Spec.RestartCondition`) no existe en Docker, así que `docker service inspect` fallaba para cada servicio y se perdía su imagen y sus dominios (afecta a los servidores con Swarm; por eso la app nextjs de Bloommarbella salía «Otro» sin dominios). El otro: Easypanel escribe las reglas del proxy con comillas dobles (`Host("…")`) y el script solo leía las comillas reversas de Dokploy; ahora lee ambas. Además la sección de detalle va antes en el script y con 8 s de presupuesto (en Colify, docker lento, antes no llegaba a terminar: 2 s eran pocos). `recoger-root.sh` pasa a la v8, ya instalada en los 8 servidores (con backup `recoger-root.bak-261203` en cada uno).
- Un servicio «nextjs» por su nombre ahora sale «Aplicación» y no «Otro».

## 0.6.9 — 2/12/2026

- Servidores: bajo la gráfica de rendimiento ahora salen **los servicios Docker que más consumen ahora mismo** (CPU % y memoria % por servicio, de la lectura de root) en lugar de los procesos del sistema, que era lo que se veía y no servía para saber qué contenedor comía recursos.

## 0.6.8 — 2/12/2026

- Servidores: los filtros de la tabla de servicios Docker se rediseñan y filtran al instante sin navegar (antes cada filtro era un enlace y la página saltaba al inicio): búsqueda con icono, estado/tipo/proyecto como desplegables con su contador dentro («32 servicios»…) y el de consumo como conmutador «CPU ≥ 25 %»; a la derecha, el recuento «N de M servicios» y un «Limpiar» que aparece cuando hay filtros. Sin datos de consumo, el conmutador no sale.

## 0.6.7 — 2/12/2026

- Servidores: gráficas de rendimiento en la ficha (CPU y memoria, periodos de 24 h, 7, 14 y 30 días; los procesos que más han consumido en el periodo con 24 h y 7 d). `recoger.sh` pasa a la v4 (procesos) y `recoger-root.sh` a la v7 (consumo por contenedor).
- Servidores: la tabla de servicios Docker se filtra por estado, tipo, proyecto, consumo (CPU ≥ 25 %) y texto, con chips que llevan su contador, combinables y en la URL.

## 0.6.6 — 2026-11-22

- Servidores, servicios Docker: los Swarm escalados a cero a propósito (0/0) salen «Sin réplicas» y dejan de contar como parados ni como «sin proyecto»; los caídos enseñan el motivo que da Docker (imagen no encontrada, despliegue fallado…) y las tareas puntuales (migraciones, builds) salen etiquetadas. Al enlazar contenedores al proyecto ya no se duplican los servicios, y `dominio.com` y similares no se guardan como dominios. El mantenimiento distingue lo «pendiente» de lo «en espera».
- Una migración que terminó bien (0/1 con la última tarea «Complete») sale «Completada» y no cuenta como caída: antes no se reconocía porque Docker avisa el estado con marca de tiempo («Complete 38 hours ago») y el servidor se quedaba en rojo (afecta a `bloom_mcp-migrate`).
- «Vigilar panel» que parecía no guardarse: dos servidores compartían la misma URL de panel y la web del panel (única por URL) se mudaba de servidor con cada interruptor. `matchContainers` ya no asigna una URL de panel que ya sea la de otro servidor, y la ficha tolera lecturas guardadas con versiones anteriores del código.
- Alertas para apps conectadas (AgoraOne): las de protección de servidor llevan los comandos de arreglo (`fixes`) en la propia alerta, para actuar sin pedir la ficha del servidor. Documentados los formatos de alertas y el flujo de sondeo en [docs/API.md](docs/API.md#alertas-formatos-para-quien-las-vigila).

## 0.6.5 — 2026-11-19

- Windows: el escáner junta un repositorio con su carpeta hermana (`<repo>-<algo>`) aunque una ruta llegue con `C:` y la otra con `c:`.

## 0.6.4 — 2026-11-19

- Dependencias al día por avisos de seguridad: Next.js 16.4.5, yaml 2.8.3, y hono 4.13.16 con @hono/node-server 2.1.6 (los usa el SDK del MCP). `bun audit` queda sin avisos. Ninguno afectaba a Central: no usa `use cache` ni `unstable_cache`, el MCP va por stdio y yaml solo lee los docker-compose locales.

## 0.6.3 — 2026-11-19

- Las casillas e interruptores conservan lo guardado al pulsar Guardar: antes volvían a como estaban al cargar la página (p. ej. «Pruebas» en Entornos de la ficha de proyecto) y un segundo guardado lo perdía.

## 0.6.2 — 2026-11-19

- Ajustes: tras «Escanear ahora», cada carpeta raíz muestra cuántos proyectos tiene ella, no el total del escaneo.
- Windows: el escáner reconoce las copias de seguridad, el tipo por carpeta y la versión de los monorepos con rutas `\`; marca «sin carpeta en disco» los proyectos borrados; y empareja los worktrees con su repositorio aunque git escriba `C:/` y la raíz guardada diga `c:\`.
- Windows: el explorador de carpetas oculta las carpetas de sistema en la raíz de cada unidad y comprueba las unidades sin bloquear la navegación.

## 0.6.1 — 2026-11-18

- La ficha de proyecto de la API (`GET /api/v1/proyectos/{id}`) vuelve a dar en `version` la versión del software y da la huella para editar en `editVersion`.

## 0.6.0 — 2026-11-18

- API v1 con escrituras ([docs/API.md](docs/API.md#escrituras)), con el permiso `escritura` (que incluye `lectura`), que ya se puede conceder en Ajustes › Apps conectadas: alta y cambio de clientes, notas en clientes, proyectos o webs, estado y fase de un proyecto y estado y fecha prevista de las fases de un presupuesto (con `presupuestos`). Nunca borra: no hay ningún `DELETE`.
- Cada cambio exige la `version` leída (huella de los campos editables): si otro cambió la entidad entretanto, 409 con la actual y sin tocar nada. Un estado fijado a mano no se cambia por la API salvo que la petición mande `statusLocked: true`. Archivar un proyecto y quitar el estado fijado solo se hacen en Central (422 por la API).
- Registro `ApiChange` con la fecha, la app, la entidad y los nombres de los campos cambiados, sin valores ni textos (migración aditiva).
- Las fichas de cliente y proyecto, la lista de clientes y las fases de un presupuesto dan su `version` (y las fases, su `id`).
- La ficha de clientes, las notas y las fases de presupuesto de la web y `update_phase` del MCP usan las mismas funciones que la API (`src/lib/api/mutations/`), con el mismo comportamiento.
- La API ya no deja en `null` los números sueltos (un teléfono como `600000000`) por tomarlos por una IP, y sigue quitando las IPv4 abreviadas, decimales u hexadecimales.
- Si la BD está ocupada, las escrituras responden 503 con `Retry-After` en lugar de 500. `bun run test:bd` prueba la concurrencia contra la BD local.

## 0.5.1 — 2026-11-18

- Servidores: un servicio de Swarm a 0/N cuya última tarea terminó bien (migraciones con reinicio solo si fallan, replicated-job) sale como «Completada» en gris y ya no cuenta como caído ni pone el servidor en rojo; si la tarea falla, sigue saliendo «Caído». Los contenedores que salieron con código 0 también salen como «Completada».
- `recoger-root.sh` pasa a la versión 5 (marca esas tareas): la ficha de cada servidor ofrece actualizarlo.

## 0.5.0 — 2026-11-18

- API v1 para apps conectadas (`/api/v1`, [docs/API.md](docs/API.md)): estado, clientes con su contacto, proyectos paginados, webs, servidores (sin direcciones ni IPs), alertas, pendientes, agenda, presupuestos con su PDF y Word, tarifas y alta de presupuestos en borrador.
- Ajustes › Apps conectadas: claves por app con permisos (lectura y presupuestos; escritura llegará con sus rutas), que se ven una sola vez al crearlas, con su último uso y revocables. Se guardan como SHA-256; límite de 120 peticiones por minuto y clave, para todas las rutas juntas.
- La API nunca da IPs (tampoco dentro de un dominio sslip.io), la URL del panel ni rutas de clave; la agenda cuenta los días en Europe/Madrid; altas simultáneas de presupuestos reciben números distintos.
- Servidores: si falta la clave SSH, el aviso dice «falta la clave SSH» sin su ruta.
- `create_quote` (MCP y API) rechaza importes negativos o fuera de rango y listas o textos desmedidos.
- El MCP usa las mismas consultas que la API (`src/lib/api/`), con la misma salida que antes.
- `bun test` con las pruebas de la autenticación de la API.

## 0.4.16 — 2026-11-10

- Windows: `bun run build` y `bun run start` funcionan sin `--bun` (la imagen Docker no cambia) y `start` usa el puerto 3099, igual que `dev`.
- Explorador de carpetas: las unidades de Windows (C:, D:…) salen como accesos directos, las migas de pan usan la raíz real de cada sistema y la flecha ya no desaparece en el primer elemento.
- Ajustes › Carpetas: se aceptan rutas absolutas de Windows y los avisos al añadir una carpeta dicen el motivo real (ruta corta o no absoluta, carpeta inexistente, escaneo ya en marcha) en lugar del genérico.
- Sesión: la cookie solo pierde `Secure` cuando la petición llega claramente por HTTP, así que el login funciona con `next start` por HTTP directo sin debilitarla detrás de varios proxies.

## 0.4.15 — 2026-11-05

- Ajustes › Repositorios: varios tokens por servidor, cada uno con su cuenta u organización y un nombre (tu cuenta, la asociación, una agencia, un cliente) y también servidores propios de GitLab o Gitea. Cada repositorio se consulta con el token de su dueño; si no hay, con el general de ese servidor.

## 0.4.14 — 2026-11-05

- Ajustes › Repositorios: el proveedor sale en GitHub por defecto y el servidor puede ir vacío (github.com o gitlab.com) o con la URL completa (https://github.com/…); si algo no vale, avisa en lugar de dar un error 500.

## 0.4.13 — 2026-11-05

- Servicios: cada nombre sugerido explica debajo, en letra pequeña, qué va en él (agente: Hermes, OpenClaw…; herramienta: Postiz, Plausible…; base de datos: PostgreSQL, MySQL…; caché, almacenamiento, correo…).

## 0.4.12 — 2026-11-05

- Servicios: tipos nuevos para los servicios Docker: worker, programador (cron), servidor MCP, agente IA (Hermes, OpenClaw, Paperclip, Flowise, Dify…) y herramienta de terceros (Postiz, Plausible, Umami, Listmonk, Chatwoot, Cal.com, Metabase…). Al enlazarlos a un proyecto se llaman como su papel o su producto, y las herramientas y agentes con dominio se vigilan y muestran su versión.
- El nombre de un servicio sugiere también worker, programador, mcp, agente y herramienta.

## 0.4.11 — 2026-11-05

- Repositorio: una rama local creada desde origin/develop u origin/main (git la deja siguiendo a esa rama) ya no sale «por bajar» con todo lo que develop avanzó después. Si no tiene commits propios, aparece en «Ramas locales ya fusionadas (se pueden borrar)».

## 0.4.10 — 2026-11-05

- Servidores: la tarjeta Protección copia o descarga lo pendiente como issue en Markdown (servidor, comandos de cada arreglo y cómo hacerlo sin quedarse fuera), para pasárselo a un agente o abrirlo en GitHub.
- Worktrees: al borrar uno fusionado se elige si también se borra su rama local (marcado por defecto) y la de GitHub (desmarcado; solo si está fusionada en origin). Nunca se fuerza: lo que no se puede borrar con seguridad se queda y se avisa.

## 0.4.9 — 2026-11-05

- Servidores: si el Mac no entra para instalar infobar, la ventana y el aviso explican los pasos en orden: añadir la clave de Central en el proveedor (mejor como clave por defecto, para que cada servidor nuevo se instale a la primera) o guardar en el Mac la clave que dio el proveedor, con su frase en el Llavero.

## 0.4.8 — 2026-11-04

- Clasificación de proyectos: tipos nuevos (servidor MCP, CLI, librería o paquete, agente o subagente, plugin o kit de agente, plantilla o repositorio para clonar, documentación) y plataformas nuevas (GitHub, Claude Code, Codex, npm, PyPI, VS Code / Cursor). El escáner propone MCP, CLI y plugin de agente en lugar de «librería».
- Webs: cada web suelta se puede editar (URL, nombre, tipo, cliente, proyecto, vigilar) y borrar con confirmación; las de un servicio enlazan a la ficha de su proyecto.
- Repositorio: si la rama está al día con origin, el botón «Traer de origin y actualizar» pasa a «Al día con origin» y queda desactivado.

## 0.4.7 — 2026-11-03

- Servidores: los proyectos desplegados con Compose (en Dokploy, junto a servicios de Swarm) vuelven a salir en la lista de servicios Docker del servidor, con su imagen y sus dominios.

## 0.4.6 — 2026-10-31

- Un servicio sin «Vigilar» ya no sale como caído ni en línea con un resultado antiguo: al dejar de vigilarlo se borra su último estado (también el que ya estaba guardado).
- Infraestructura del servidor: el panel (Dokploy, Easypanel, Coolify…) y lo que arranca con él (su base de datos, su caché, su proxy) se reconocen solos, salen aparte en la ficha del servidor y no cuentan como «sin proyecto» ni en Pendientes. También se puede elegir a mano en el desplegable de proyecto.
- El dominio propio del panel rellena «Abrir panel» si estaba vacío, y «Vigilar panel» lo lleva a Webs centralizadas y a Uptime Kuma.
- Webs centralizadas explica qué son: lo compartido que no es de un proyecto (paneles, n8n, APIs comunes).

## 0.4.5 — 2026-10-31

- Webs solo lista las webs vigiladas y las sueltas: un servicio sin «Vigilar» (como una API) no aparece en Webs, solo en la ficha de su proyecto.

## 0.4.4 — 2026-10-31

- Quitar «Vigilar» a un servicio ya no deja su web suelta y vigilada: sigue ligada al servicio, con su nombre, y sale «Sin vigilar» en Webs (ni caída ni en Uptime Kuma). Las webs que se quedaron sueltas vuelven a su servicio por la URL.

## 0.4.3 — 2026-10-31

- Webs: el nombre de la web de un servicio sigue al servicio y al proyecto («Proyecto · api», con «(pruebas)» si es de pruebas) aunque se renombren después.
- Una API o un backend se da por en línea aunque su raíz responda 4xx (en el comprobador propio y en Uptime Kuma).
- Al enlazar un contenedor de backend o API se crea el servicio «api», no «web».

## 0.4.2 — 2026-10-28

- Secretos: copiar del servidor pone al día los secretos con lo desplegado (y guarda copia nueva solo si cambió); el botón solo sale en entornos con contenedores enlazados.
- Ficha del proyecto con cabecera fija al hacer scroll (nombre, estado, datos y botones).
- Worktrees: «Borrar» en los ya fusionados y sin cambios, y «Limpiar» para los huérfanos; desde producción lo hace el trabajador del Mac.
- Servicios con el logo de su tecnología: bases de datos y almacenamiento por la imagen del contenedor (PostgreSQL, MySQL, MongoDB, Redis, MinIO, SeaweedFS, n8n…), la aplicación con el framework del proyecto (Next.js, Nuxt, Astro, Laravel…) y un icono genérico para el resto.
- Orden de los servicios de cada entorno arrastrando (dnd-kit), también con el teclado.

## 0.4.1 — 2026-10-28

- Copias de secretos del entorno desplegado (pruebas y producción) cada día, leídas de los contenedores enlazados; también desde producción con el trabajador del Mac.
- «Copiar del servidor» guarda una versión nueva de la copia sin tocar los secretos; ninguna copia se guarda si es igual a la última.
- `bun run secretos:copias` y tarea diaria en el Mac.

## 0.4.0 — 2026-10-28

- Logo y favicon propios; la versión de Central se muestra en la navegación (sale de `package.json`).
- Qué es cada proyecto: tipo, sistema al que pertenece y plataforma propuestos por el escáner, también en monorepos; dominios sugeridos e instalaciones de plugins. Nuevo tipo «Skill de agente».
- Repositorio local frente a origin: remotos de GitHub, GitLab y Gitea, ramas por delante o por detrás, ramas solo locales, CI, PRs e issues; aviso de proyectos sin remoto.
- Servidores por SSH (modelo infobar): estado, protección con 13 comprobaciones, servicios Docker enlazados con los servicios de cada proyecto, puertos medidos desde fuera y API para CostGuard.
- Uptime Kuma: monitores creados desde las webs vigiladas, métricas en Webs y en la ficha, y monitores push de dependencias y parches de seguridad.
- Auditoría diaria de dependencias (osv-scanner y endoflife.date), tarjeta Seguridad en la ficha y exportación de los avisos como issue en Markdown.
- Centro de alertas: campana en la navegación y página Alertas.
- Secretos por entorno cifrados, con copias y «Traer del servidor» desde los contenedores enlazados.
- Presupuestos por fases o paquetes con PDF y Word, y asistente con Claude Code del Mac.
- Google Calendar y Gmail en solo lectura, ligados a clientes y proyectos.
- Producción en Dokploy (central.sn4p.dev) con el trabajador del Mac en launchd.
- Nombre del proyecto editable en Clasificación.
- Servidores desde producción: la huella confirmada se guarda en la BD y «Instalar» lo hace el trabajador del Mac con sus claves.
- `bun run produccion:subir`: lleva a producción clientes, proyectos, webs y servidores trabajados en el Mac, sin borrar ni tocar presupuestos.

## 0.3.1 — 2026-10-25

- Bun como runtime y gestor de paquetes: scripts con `bun`, CLIs con `bunx`, Next.js con `bun --bun`, Dockerfile sobre `oven/bun`; se retira tsx.
- Uptime Kuma documentado como herramienta de vigilancia y avisos (fase 3a).

## 0.3.0 — 2026-10-25

- Página Ajustes: credenciales de sn4p.dev (contraseña cifrada) con prueba de conexión.
- Claves de API de YouTube y Bunny Stream cifradas (AES-256-GCM, `CENTRAL_ENCRYPTION_KEY`).
- Canales de vídeo conectados a proyectos, con propósito y filtro por título; sincronización desde Ajustes, `npm run videos:sync` o `/api/cron/videos`.
- Bloque Vídeos en la ficha del proyecto: vídeos de los canales y enlaces añadidos a mano.

## 0.2.0 — 2026-10-25

- Despliegue por proyecto en la base de datos: estado (sin desplegar, en pruebas, en producción, retirado), hosting, versión desplegada.
- Servicios y dominios por entorno (web, api, admin, n8n…) desde un formulario en la ficha; los que tienen URL se vigilan en Webs.
- Avisos de información pendiente: contador en la navegación, página Pendientes (activos, nuevos, todos), aviso en la ficha y en el resumen.
- Herramienta MCP `list_pending`.

## 0.1.0 — 2026-10-25

- Esquema de datos de Central (clientes, proyectos, ubicaciones, webs, uptime, notas, presupuestos, fases, tarifas, marca, correo).
- Escáner de carpetas con agrupación de worktrees y copias, clasificación y exportación CSV.
- Páginas de resumen, proyectos, ficha de proyecto, webs y clientes; login monousuario.
- Comprobador de uptime con endpoint de cron.
- Servidor MCP con 5 herramientas.
- Documentación para agentes (CLAUDE.md, AGENTS.md, docs/).
