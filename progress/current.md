# Current Harness Session

Status: active

## Active Feature

- 89 y 90 (2026-12-23), `blocked` hasta la misma salida a producción: precio
  del boleto y conversor de en mano a nominal en el Generador (89); Panda con
  `ticket_price`, `convertNominalHour`, `proposeSaveProduct` y
  `proposeSavePackage` (90). Misma rama que 83 a 88.
  - Migración nueva, aditiva: `20261223140000_agent_catalog_proposals` (dos
    valores del enum `AgentProposalKind`), después de las de 83 a 88.
  - Verificado: tsc, ESLint, harness, `next build` y todos los checks menos
    `check:budget-auth` y `check:agent-sheet` (leen archivos borrados antes) y
    `check:ai-gateway`, sin correr. En pantalla, con Postgres local: los dos
    cuadros a 1280 px claro y 390 px oscuro; cuatro propuestas del catálogo
    confirmadas juntas, tres guardadas y una vieja frenada.
  - Sin probar: Panda con el modelo de verdad.
- 83 a 88 (2026-12-23), `blocked` hasta la salida a producción: líneas de
  equipo (83), de transporte (84), catálogo de productos (85), productos en
  presupuestos (86), inicio con accesos directos (87) y Panda (88). En
  paralelo por pedido explícito del usuario. Contratos en
  `docs/budget-lines.md`; un informe por feature en `progress/impl_83.md` a
  `impl_88.md`.
  - Todo junto en `feature/83-88-lineas` (worktree
    `.claude/worktrees/lineas`), que arranca del commit `34b5a40`, una foto de
    la 82. El checkout principal no se tocó: la 82 sigue ahí sin commitear.
  - Decisión que falta, del usuario: autorizar la salida de la 82 y de estas.
    Orden: migraciones en producción (`20261211130000_budget_price_margin`,
    `20261223120000_budget_lines_products`, `20261223130000_default_products`,
    `20261223140000_agent_catalog_proposals`, aditivas), `scripts/backfill-budget-margins.ts --apply`, merge a `main` y
    push. Las columnas van antes que el deploy: el código nuevo las lee.
  - Verificado: tsc, ESLint, harness, `next build` y todos los checks menos
    `check:budget-auth` y `check:agent-sheet`, que ya fallaban en la base.
    `check:ai-gateway` no se corrió. En pantalla, con el build y un Postgres
    local, a 1440 y 390 px, claro y oscuro: crear, guardar, reabrir, detalle,
    lista, oficial v2, trabajo desde el presupuesto, catálogo, paquete,
    inicio; uno de antes abre sin cambios y con el mismo precio; una
    propuesta de Panda con líneas confirmada desde la tarjeta.
  - Sin probar: Panda con el modelo de verdad, y Excel e impresión en pantalla.
  - A mirar: gastos generales ($ 40/h) ya dice que incluye supervisión; una
    supervisora como línea la suma otra vez.
- La 82 queda `blocked`: hecha y verificada, espera autorización para la
  migración, el backfill, el commit y el merge.

- 82 `budget_price_margin` (2026-12-11), `in_progress`: margen sobre precio
  y recargo sobre costo, selector "Calcular por", los dos en todas partes y
  aviso de margen bajo (20/15/10 en Configuración). Rama
  `feature/82-price-margin`.
  - Hecho: `lib/budget-margin.ts` (M ÷ (1 − M − IRAE), los dos porcentajes por
    opción), `lib/budget-margin-level.ts` (niveles, rangos de la lista y
    textos); migración aditiva `20261211130000_budget_price_margin`
    (`BudgetOption.margin_mode` cost_markup por defecto, `price_margin`,
    `cost_markup`; tres cortes en `BudgetCostSettings`);
    `scripts/backfill-budget-margins.ts` completa los porcentajes con el precio
    y los costos guardados (sin --apply no escribe y compara los precios).
    Generador y editor: "Calcular por" (margen sobre precio por defecto), la
    ganancia con los dos porcentajes y el aviso en vivo. Detalle, oficiales y
    trabajos: "20,1% del precio · 26,1% sobre el costo" y aviso junto al
    desglose. Lista: columna con el margen pintado del nivel, recargo debajo,
    opción con productos con su color, orden por cualquiera de los dos,
    atajos por nivel y rangos en Filtros. Panda: `price_margin` en changes,
    `margins` con aviso en la salida, prompt y tarjetas con los dos nombres.
    Configuración → Presupuestos: "Aviso de margen bajo". Redondeo del
    agente: sigue subiendo al próximo $ 100 (como antes), no al más cercano.
  - Verificado: `check:budget-margin` (nuevo: números del pedido, inversa,
    productos, bordes 20/19,99/15/14,99/10/9,99, agente y prompt),
    budget-real-cost, irae, bse, cache, `verify-budget-calculations`, agent
    tools/proposals/budget-editor/pricing/cost-estimate/instructions/page/
    memory/attachments/hours/visits, official-budgets, workspace,
    profitability, settings-auth, billing, finance, job-export, web-forms,
    tsc, ESLint, `next build`. `agent-sheet` y `budget-auth` fallan como
    antes (archivos borrados). Copia de producción (solo lectura: 423
    presupuestos, 624 opciones) en Postgres 16 + pgvector en Docker
    (descartado): migración y backfill aplicados, 624 precios iguales al
    centavo a producción, todas cost_markup; una opción con `visits` 0
    ("Apartamento 3 horas cada dos semanas") da un margen sin sentido.
    Navegador (`next start` en 3008): detalle con aviso en claro y oscuro,
    lista ordenada y filtrada por nivel, Generador con aviso en vivo,
    guardado por margen, editor de uno viejo en "Recargo sobre costo",
    cortes de Configuración aplicados a la lista, celular. Sin probar: Panda
    en vivo (la clave de Anthropic de `.env` da 401).
  - Falta (con autorización): aplicar la migración y el backfill en
    producción, commit y merge.

- 78 `agent_push_notifications` (2026-11-30), `blocked` hasta la prueba en
  el iPhone:
  aviso push cuando termina un turno que el navegador dejó a mitad
  (`docs/agent.md`, "Avisos push"). Rama `feature/78-agent-push`.
  - Hecho: `PushSubscription` (migración aditiva
    `20261130130000_push_subscriptions`),
    `web-push` 4, `lib/push/send.ts`, `actions/push/subscriptions.ts` (al
    activar manda uno de prueba), `public/sw.js`, "Avisarme cuando responda"
    en el "…" de la página del agente, `notifyTurnFinished` en el `after()`
    de la ruta. Claves VAPID generadas en `.env` local (líneas 40-42).
  - Verificado: tsc, ESLint, `pnpm build`, `check:agent-tools` (asserts
    nuevos), `agent-proposals`, `agent-page`, `agent-attachments`,
    `agent-memory`, `agent-instructions`, `agent-budget-editor`. Postgres en
    Docker (descartado), OpenAI falso y un servicio de avisos falso por
    https que descifra el push con las claves del "aparato": turno con la
    conexión viva → sin aviso; cortado a los 2 s → un aviso (título
    "Panda · …", comienzo de la respuesta, URL de la conversación, TTL 3600,
    urgencia alta, firma VAPID); cortado y detenido → sin aviso. El
    service worker se sirve sin login y se activa; el interruptor del menú
    muestra "Bloqueados" en el navegador interno (avisos negados de fábrica).
  - 2026-11-30, con autorización del usuario: las 3 variables VAPID
    cargadas en Vercel (Production) con la CLI (la pública verificada contra
    `.env`; las secretas no se pueden leer); mergeada a `main` (rama
    borrada); migración aplicada en producción (rama `production`, host
    verificado) en una transacción y registrada con la checksum CRLF.
    Verificado: tabla, 3 índices, clave foránea, 4 usuarios sin cambios,
    `prisma migrate status` al día. Push a `origin/main`.
  - 2026-11-30 (2): en el iPhone no llegó el aviso de un turno. La
    suscripción quedó guardada y Apple aceptó el de prueba (`lastSentAt`),
    pero el servidor nunca vio la desconexión: iOS congela la app sin cerrar
    la conexión y Vercel siguió mandando la respuesta. Ahora la página
    avisa con `sendBeacon` a `/api/agent/presence` al pasar a segundo plano
    y al volver (`AgentConversation.viewerAwayAt`, migración aditiva
    `20261130140000_agent_viewer_away`). Probado
    con la conexión abierta y la página oculta: llegó el aviso; oculta y de
    vuelta antes del final: ninguno. tsc, ESLint, checks del agente, build.
    Migración aplicada en producción (host verificado, una transacción,
    checksum CRLF, `prisma migrate status` al día), mergeada a `main` y
    pusheada.
  - Sin probar: un aviso real de un turno en el iPhone.
- 77 `agent_background_turns` (2026-11-30), `blocked` hasta probarlo en el
  iPhone real (cambiar de app a mitad de un turno): el turno del agente
  sigue en el servidor aunque el navegador se desconecte (teléfono en otra
  app, pestaña cerrada). `docs/agent.md`, "Turnos en segundo plano". Rama
  `feature/77-agent-background-turns`. `blocked` y no `in_progress` porque
  `budget_bse` ya lo está.
  - Hecho: `activeTurnId`, `activeTurnStartedAt` y `stopRequestedAt` en
    `AgentConversation` (migración aditiva
    `20261130120000_agent_background_turns`);
    `lib/agent/active-turn.ts`; la ruta usa su propio `AbortController`,
    `consumeSseStream` + `after()`; Stop por `stopAgentTurn` (mira la base
    cada 1 s); 409 si ya corre un turno; `useBackgroundTurn` en el cliente.
    `finishAgentTurn` pasó a `lib/agent/turn-finish.ts` (turn.ts > 200).
  - Verificado: tsc, ESLint, `pnpm build`, `init.ps1`, `check:agent-tools`
    (con asserts nuevos en `agent-input-checks.ts`), `agent-page`,
    `agent-proposals`, `agent-attachments`, `agent-memory`,
    `agent-instructions`, `agent-budget-editor`. `agent-visits` y
    `agent-sheet` fallan igual en `main` (ver abajo). Postgres 16 +
    pgvector en Docker (descartado) y un OpenAI falso local que responde de
    a una palabra (las claves locales de OpenAI y Anthropic no sirven para
    Luna): corte a los 2,5 s y la respuesta se guardó completa con consumo;
    Stop por la base cortó en ~1 s y quedó `stopped`; segundo mensaje y
    reintento del mismo mientras corre → 409 sin borrar nada; abrir la
    conversación en la página mientras corre → indicador y Detener, y la
    respuesta apareció sola; corte simulado en la página (fetch que falla a
    los 2 s) → sin error y con la respuesta guardada; Detener con la
    conexión ya cortada; Stop y otro mensaje enseguida → espera y sale.
    Una prueba fue a Haiku de verdad (modo por defecto del navegador nuevo):
    US$ 0,004.
  - 2026-11-30, con autorización del usuario: mergeada a `main` (rama
    borrada), migración aplicada en producción (rama de Neon `production`,
    `br-sparkling-night-acqea90i`, host verificado contra `.env`) en una
    transacción y registrada en `_prisma_migrations` con la checksum CRLF.
    Verificado: 3 columnas nulas, ninguna marcada; 166 conversaciones y 1420
    mensajes sin cambios; `prisma migrate status` al día. Push a
    `origin/main`.
  - 2026-11-30 (2): en el iPhone el turno siguió, pero al volver se veía un
    instante el cartel de error (el stream cortado da error antes de mirar
    la base). Ahora un error se muestra recién después de mirar la base y,
    mientras tanto, sigue el indicador de que está pensando. Probado con el
    OpenAI falso: corte a los 2 s sin cartel ni parpadeo (muestreo cada
    50 ms); un 500 real muestra el cartel con Reintentar a los ~300 ms.
  - Falta: volver a probarlo en el iPhone real.
- 76 `web_forms_follow_up` (2026-11-27), `blocked` hasta la salida a
  producción: las respuestas de los clientes a nuestros correos entran al
  hilo del formulario y a la pestaña Seguimiento (`docs/web-forms.md`,
  "Seguimiento"). Rama `feature/76-web-forms-follow-up`. `blocked` y no
  `in_progress` porque `budget_bse` ya lo está.
  - Hecho: `WebFormInboundMessage` + `followUpPending`/`lastInboundAt`
    (migración aditiva `20261127120000_web_form_follow_up`, sin aplicar en
    producción); lectura IMAP de solo lectura de contacto@ (Bandeja de
    entrada y las dos carpetas de la web), por encabezados de hilo y, sin
    ellos, por remitente; pestaña Seguimiento (Por responder · Respondidos ·
    Archivados); "Conversación" en el detalle; volver a contestar con
    "Re:", cita de su último correo e In-Reply-To/References; el agente ve
    la conversación; número de la barra = nuevos + por responder. La tira de
    `OpsViewTabs` ahora se desplaza de costado si no entra (antes, con tres
    pestañas, ensanchaba la página en el teléfono).
  - Verificado: tsc, ESLint, `check:web-forms` (con
    `web-forms-follow-up-checks.ts`), `init.ps1`, `next build`. Postgres 16 +
    pgvector en Docker: `smoke-web-forms-seed.ts` y
    `smoke-web-forms-follow-up.ts` (correo con hilo y adjunto, correo sin
    encabezados de un archivado, automático y ajeno descartados, repetir no
    duplica). Navegador con `next start` en el 3006 y SMTP falso: pestaña y
    contadores, hilo, contestar (In-Reply-To al correo del cliente y
    References con los dos), Marcar respondido / Volver a por responder,
    aviso cuando el buzón no responde, 1440 y 375 px. IMAP real de
    Hostinger en solo lectura con filtro vacío: conecta, encuentra las
    carpetas, busca y trae sobres (~6 s), sin bajar contenido.
  - `pnpm build` completo no corrió: `prisma generate` no puede reemplazar el
    DLL del motor mientras el servidor del 3000 está abierto (el cliente sí
    quedó generado). `next build` pasa.
  - 2026-11-30, con autorización del usuario: mergeada a `main` (rama
    borrada), migración aplicada en producción (rama de Neon `production`,
    `br-sparkling-night-acqea90i`, host verificado contra `.env`) en una
    transacción y registrada en `_prisma_migrations` con la checksum CRLF.
    Verificado: tabla, 3 índices y clave foránea; 15 formularios y 3
    respuestas sin cambios. Push a `origin/main`.
  - Falta: una prueba real contestando desde un correo propio una respuesta
    de la app.
- 75 `web_forms_workspace` (2026-11-27), `blocked` hasta probarla con datos
  reales: ajustes a Formularios pedidos por el usuario (`docs/web-forms.md`,
  "Pantalla", "Ordenar" y "Agente"). Rama `feature/75-web-forms-workspace`,
  sin commit todavía. Sin migración.
  - Hecho: casilla "Incluir saludo al final" (localStorage), mensaje con
    formato (Tiptap; el servidor valida el documento y arma el HTML),
    asunto con el servicio pedido, pestañas Pedidos de servicio /
    Currículums, "Es un currículum" a mano, "Detectar currículums" (Haiku),
    mover avisos del IMAP de contacto@ a Solicitudes de presupuesto / Trabaja
    con nosotros, agente lateral (panel de Facturación extraído a
    `components/agent/agent-floating-panel.tsx`) con habilidad General,
    historial completo, contexto `web-form` y conversación nueva por
    formulario; lista con scroll propio y detalle pegado arriba.
  - 2026-11-27 (2): listas con viñetas y numeradas en el mensaje, pegar
    con formato lo copiado del agente ("Copiar como email" con cursiva) y
    Markdown, y `fillWebFormReply` para que el agente deje la respuesta en
    el campo Mensaje. Probado con `next start` en el 3005 contra Postgres
    en Docker y SMTP falso: botones de lista, pegado de HTML y de Markdown,
    envío con listas en el HTML. Corregido en la prueba: los botones le
    sacaban el foco al editor y los attrs de la lista numerada no viajaban
    en la Server Action (ahora va JSON plano). Sin probar: el agente
    llamando a fillWebFormReply (la clave local da 401).
  - Dependencias nuevas: `@tiptap/react`, `@tiptap/pm`,
    `@tiptap/starter-kit`, `@tiptap/extension-text-style`.
  - Verificado: tsc, ESLint de lo tocado, `check:web-forms` (ampliado),
    `check:agent-page`, `check:agent-tools`, `check:billing`,
    `check:agent-proposals`, `check:agent-memory`,
    `check:agent-instructions`, `check:agent-attachments`, `init.ps1` y
    `pnpm build`. Smoke en
    Postgres 16 + pgvector en Docker con `scripts/smoke-web-forms-seed.ts`
    y un SMTP falso local: respuesta con negrita, cursiva, tamaño y texto
    escapado en el HTML; casillas; pestañas y "Es un currículum" (la pestaña
    sigue al formulario y el asunto cambia); panel del agente (turno con
    contexto `web-form` y 37 tools, conversación nueva al cambiar de
    formulario, historial completo); errores claros de Detectar (sin clave)
    y Mover (IMAP apuntado a localhost); 1440 y 375 px.
  - Falta: Haiku de verdad (la clave local da 401) y mover en el IMAP real
    de Hostinger (no se tocó el buzón real). `check:agent-sheet` falla
    también en `main` (falta `components/budgets/create-budget/Header.tsx`),
    fuera de alcance.
- 74 `web_forms_inbox` (2026-11-26), `blocked` hasta la salida a producción:
  formularios de bambu-servicios.com en `/dashboard/web-forms` y respuesta
  por el SMTP de contacto@ (`docs/web-forms.md`). Rama
  `feature/74-web-forms-inbox` (worktree `.claude/worktrees/web-forms`) y,
  en el repo de la web, `feature/forms-to-system` (worktree
  `bambu-servicios/.claude/worktrees/web-forms`). Mergeada a `main` sin
  push el 2026-11-26 con autorización del usuario; la de la web, commiteada
  en su rama y sin merge. La 74 porque la 73 la tomó `schedule_rules_board`.
  - Migración aditiva `20261126120000_web_forms` aplicada en producción
    (rama de Neon `production`, `br-sparkling-night-acqea90i`) el
    2026-11-26 con autorización del usuario: una transacción y registrada
    en `_prisma_migrations` con la checksum del archivo en CRLF, como las
    anteriores. Verificado: 3 tablas, 2 enums, 11 índices, 4 claves
    foráneas; 4 usuarios y 68 trabajos sin cambios. No está en la rama
    `feature-39-billing`.
  - Importados a producción (2026-11-26, pedido del usuario) los 5 avisos
    "Petición de servicio Web" de la bandeja de entrada de contacto@ (17 al
    25/11) como Nuevos, con su fecha original y `externalId` `mail-<hash del
    Message-ID>` (repetir no duplica; verificado). IMAP en solo lectura.
    Quedaron afuera, por decisión del usuario, las carpetas Solicitudes de
    presupuesto (ya respondidas) y Trabaja con nosotros (1063 postulaciones
    y 70 pedidos de trabajo por el formulario de servicio).
  - Verificado con Postgres en Docker (pgvector:pg16) y un SMTP falso local:
    curl a la ruta (401 sin secreto, 201, repetido 200, archivo falso y sin
    CV 400, CV sin sesión redirige), la web real en el 3074 mandando un
    contacto y una postulación con CV de 2 MB (antes la web cortaba en 1 MB
    y no mandaba el mensaje de la postulación), responder (correo con firma
    y cita, estado Respondido, aviso de "sin copia en Enviados" con el IMAP
    apagado), descargar el CV, archivar, y la vista a 1440 y 375 px.
    `check:web-forms`, tsc y ESLint de lo tocado en los dos repos.
  - Falta (decisión del usuario): `WEB_FORMS_SECRET` en los dos proyectos
    de Vercel, deploy (push de los dos repos), y una prueba
    real de SMTP/IMAP de Hostinger respondiendo a un correo propio.
- 73 `schedule_rules_board` (2026-11-26): mergeada a `main` y pusheada con
  autorización del usuario. Ver history. La 54 vuelve a `in_progress`.
- 70 `home_redesign_pending_visits`: mergeada a `main` y pusheada con
  autorización del usuario el 2026-11-25 (ver history). La 54 vuelve a
  `in_progress`.
- 54 `budget_bse`: `blocked` otra vez mientras se hace la 82 (2026-12-11).
- 54 `budget_bse` (2026-11-12): mergeada a `main` y pusheada con autorización
  del usuario el 2026-11-12. Sigue en progreso hasta el smoke en la app
  (estuvo en `blocked` mientras se hicieron la 55, de la 57 a la 60 y la
  56).
- 58, 59 y 60 mergeadas a `main` y pusheadas el 2026-11-17 con autorización
  del usuario (ver history). Pendiente de la 60: probar la hoja "Más" en el
  iPhone. La 57 (sin Literal E) también, el mismo día (ver history).
- Entorno local (2026-12-11): `ANTHROPIC_API_KEY` de `.env` da "invalid x-api-key"
  (el 2026-12-01 andaba, en la 79); la de OpenAI está vencida.
- Fuera de alcance: `check:agent-visits` falla en `main` porque
  `schemas/agent-tools.ts` tiene 217 líneas (el check pide 200).
- Detalle de la 54:
  - Revisión pedida: el agente veía los extras (getBudget, calculateBudget)
    pero no podía agregarlos, cambiarlos ni quitarlos, y el contexto del
    presupuesto no los nombraba. Ahora `budgetChangesSchema` trae `extras`
    (la lista completa), `bse_contribution` y `calculateBse`; el cálculo
    desglosa `extras` y `bse`; `formatBudgetForAI` agrega "COSTOS EXTRA".
  - BSE: `BudgetOption.bse_contribution` (Float?, % del sueldo nominal, suma
    a las cargas y al costo). null = presupuesto anterior al BSE (las 378
    opciones de la rama de Neon). Nuevos: 5,2 % (el usuario: ~$ 6.000–7.000
    sobre $ 118.000–130.000 nominales), sobre horas × hora nominal completa. "Calcular BSE" en el editor
    (aportes) y un aviso en la página del presupuesto que lleva ahí
    (`?seccion=aportes`): pone 5,2 % y baja solo el margen, el precio queda
    igual al centavo (`lib/budget-bse.ts`).
  - Crear y editar comparten `lib/budget-option-rows.ts`.
  - Arreglo pedido: con un precio objetivo fijado, pasar el selector a
    "Ganancia" no soltaba el precio (el hook seguía en modo objetivo). Ahora
    `selectMode` lo suelta, y entre precio total y precio hora pasa el
    objetivo al otro sin mover el precio. Sin probar en pantalla (login).
  - Migración aditiva `20261112120000_budget_bse` aplicada en producción
    (`migrate deploy`, antes del push) y en la rama de Neon
    `feature-39-billing` (con `db execute` + `migrate resolve`). `next build`
    verde antes del push. Esa rama sigue sin las de la 51 y la 53 y con la
    `billing_invoice_edited` del intento viejo de la 49 (stash
    "feature-49 intento local viejo").
  - Verificado: `check:budget-bse` (nuevo), verify-budget-calculations,
    check-agent-pricing/proposals/budget-editor/tools, check-official-budgets,
    tsc, ESLint de lo tocado, `pnpm harness`. Falla de antes, en main:
    `check:budget-auth`, `check:agent-sheet` y
    `check:official-budget-workspace` buscan archivos borrados.
  - Falta: smoke en el navegador con sesión (el dev server del 3000 tiene el
    cliente de Prisma viejo en memoria: hay que reiniciarlo para guardar) y
    un turno real del agente con extras y calculateBse.
- 51, 52 y 53 hechas y mergeadas a `main` (ver history).
- La 32 sigue bloqueada (abajo).
- Entorno de facturación: `.env` apunta a la rama de Neon `feature-39-billing`
  (copia de producción); la URL de producción quedó comentada en la línea 2.
  Biller test: empresa PEPITO 12, sucursal 928, variables `BILLER_*` en `.env`.

## Blocked Feature

- 32 `agent_mailbox`, commit `e180d99`.
  Bloqueada por: las variables de comercial@ y el smoke del usuario.
- Hecho: se quitaron la vista `/dashboard/email`, `components/mail`,
  `actions/mail`, `data/mail-workspace`, `/api/mail/*` (cron y adjuntos),
  `lib/mail-agent` (salvo `price-grounding.ts`, movido a `lib/agent/`), los
  `check:mail-*` y `nodemailer`. Las tablas `Mail*` quedan en Neon.
- Tools nuevas: `listEmails`, `readEmail` (hasta 8 por llamada) y
  `groupBudgetRequests`; `draftEmail` con `replyToRef`. IMAP en vivo con
  EXAMINE y `BODY.PEEK` (`lib/mailbox/**`).
- Autocontinuado: tramos de 12 pasos, hasta 3 tramos extra por turno, en un
  mismo mensaje (`lib/agent/auto-continue.ts`, `lib/agent/run.ts`, ruta).
- Verificado: tsc, ESLint (sin `.claude/worktrees`, que trae el `.next` de
  otra rama), `next build`, todos los `check:*`. Lectura real de contacto@:
  51 correos en 30 días, abrir uno sin leer lo deja sin leer. Dos turnos
  reales con Haiku 5.5 sin escribir en la base: 15 tools con 1 autocontinuado
  (US$ 0,011) y revisar pedidos, agrupar, sugerir precio y redactar dos
  respuestas (US$ 0,016).
- `init.ps1` con HARNESS_FULL falla solo por el entorno: el dev server del
  puerto 3000 tiene tomado el DLL de Prisma (el build) y ESLint entra a
  `.claude/worktrees/diseno-trabajos-beaa85/.next`.
- Falta: `HOSTINGER_COMERCIAL_MAIL_USER` y `HOSTINGER_COMERCIAL_MAIL_PASSWORD`
  en `.env` y en Vercel (comercial@ sin probar), el smoke del usuario en la
  app con sesión (tarjetas, línea "siguió sola") y decidir commit y merge.

## Queue

- 2026-11-16: Bambú pasó de IVA mínimo a régimen general. Plan en
  `docs/billing-general-regime.md`, features 56 (facturación, antes del lote
  del 1 al 10 de diciembre; hecha el 2026-12-01) y 57
  (nota de Literal E del agente, hecha el 2026-11-17). Decidido por el usuario el 2026-11-16: vale desde el
  16/11 inclusive; se suma el 22 % al precio actual (Bambú no absorbe el IVA); la app
  queda con un solo régimen y lo demás (la nota de crédito de una factura de
  IVA mínimo) se hace en el panel de Biller; los CAE nuevos los sube el
  contador.
- 2026-11-01: facturación, pedidas por el usuario y anotadas en
  `feature_list.json` (en este orden): borrar las del borrador y archivar
  las emitidas (47), filtros en lugar de las pestañas (48), editor lateral
  desde el borrador y desde el diálogo de emitir (49) y fechas por defecto
  del 1 al 10 (50). Las cuatro hechas; 49 y 50 sin migración, mergeadas y
  pusheadas a `main` el 2026-11-01 con autorización del usuario.
- Encontrado en la 49 y fuera de alcance: `next dev` (Next 16) reescribe
  `AGENTS.md` al arrancar ("Generated AGENTS.md for AI agents"); se
  restauró a mano. Se apaga con `agentRules: false` en `next.config.ts`.

- 2026-11-01: migraciones de facturación en producción (rama de Neon
  `production`, `br-sparkling-night-acqea90i`, con el plugin de Neon y
  autorización del usuario): solo estaba la 39; se aplicaron la 43
  (`20261101120000_billing_corrections_jobs`), la 45
  (`20261101180000_billing_new_invoice`) y la 47
  (`20261101200000_billing_invoice_archive`), cada una en su transacción y
  registrada en `_prisma_migrations` con la checksum de la rama
  `feature-39-billing`. Verificado: columnas, `BillingReceiverJob`,
  `MANUAL` y 23 facturas sin cambios. Después, 47 y 48 a `main` y push.
- 2026-10-30: facturación con Biller en `docs/billing.md`, feature 44
  pendiente (salida a producción: variables de Biller en Vercel, historial
  real y el primer lote). Hasta el 2026-11-01 producción tenía solo la
  migración de la 39 (la 43 y la 45 se creían aplicadas). Las features 39
  a 46 se mergearon y pushearon a `main` el 2026-11-01 con su autorización.
- Encontrado en la 46 y fuera de alcance: `check:agent-sheet` falla porque
  busca `components/budgets/create-budget/Header.tsx`, que se quitó en la 36.
- Encontrado en la 43 y fuera de alcance: en producción los envoltorios de
  Facturación que tiran `ValidationError` (sincronizar, repetir, editar el
  borrador, emitir el lote) muestran "Minified React error #441" en vez del
  mensaje. Los de la 43 devuelven el error y lo tira el cliente.
- `feature_list.json` se renumeró el 2026-09-24: las ids 1–10 son contexto
  terminado y la cola va de la 11 a la 20, en orden de prioridad. La tabla de
  equivalencias con los ids viejos está en `progress/history.md`.

## Last Closed Work

- 2026-12-03: IRAE en los presupuestos (80): 3 % de lo facturado sin IVA,
  sumado al precio; los viejos con "Calcular IRAE". Migración aplicada en
  producción, mergeada y pusheada con autorización del usuario. Ver history.
  La 54 vuelve a `in_progress`.

- 2026-12-01: planillas de horas en el agente (79): subir un .xlsx y
  `compareHoursSheet` contra las visitas. Mergeada y pusheada con
  autorización del usuario. Ver history. La 54 vuelve a `in_progress`.

- 2026-12-01: facturación en régimen general (56), mergeada y pusheada con
  autorización del usuario; `BILLER_CAE_ESPECIAL` borrada de Vercel. Ver
  history. Quedan: pasar a 22 % los 2 borradores de noviembre con el 16
  (e-Tickets a consumidor final, $ 13.905 y $ 5.915) en el editor lateral,
  la primera e-Factura real desde Nueva factura antes del lote, y borrar la
  rama de Neon `feature-56-regime` (`br-autumn-cake-acz8xvsm`). La 54 vuelve
  a `in_progress`.

- 2026-11-26: vista de reglas de calendario de todos los servicios (73),
  verificada con PostgreSQL local en Docker y datos ficticios. Ver history.
- 2026-11-25: pendientes en el detalle del trabajo (72), verificada en la
  ruta real con PostgreSQL local y dos trabajos ficticios. Ver history.
- 2026-11-25: actualización de datos autorizada en producción. Los 34
  trabajos activos no puntuales revisados pasaron de «Sin IVA» a «Con IVA».
  Se verificó después de confirmar la transacción que los 34 quedaron con IVA
  y que no quedaron trabajos activos o pausados no puntuales sin IVA. La
  transacción comprobó que los demás trabajos conservaron su configuración.

- 2026-11-25: tabla comparativa de precios del agente (71): `compareBudgets`
  con 2 a 8 escenarios, tarjeta con campos a elegir, sin/con productos
  recordados en el navegador y "Copiar" en Markdown para armar un PDF.
  Mergeada y pusheada a `main` con autorización del usuario. Sin turno real
  del agente (la clave local da 401). Ver history.

- 2026-11-23: tarjetas del agente plegables, barra de pendientes, "N
  pendientes" en el historial, "Pedir de nuevo" y columna de conversaciones
  que se oculta (69). Smoke en el Brave del usuario; mergeada y pusheada a
  `main` con su autorización. Sin probar en pantalla: confirmar y rechazar
  desde la línea plegada y la barra, "Sacar la que se cruza" y "Pedir de
  nuevo" (no había propuestas así en la base). Ver history.

- 2026-11-20: el agente recuerda el último modo elegido en el navegador (68).
  Probado por el usuario y pusheado a `main` (2026-11-20). Ver history.

- 2026-11-20: costo del agente (62 caché en partes y tools en paralelo, 63
  tools 20 % más livianas), avisos (64), confirmar todas (65), panel lateral
  con el diseño actual y oficiales (66) y remitente "Bambú Gestión" (67).
  Pusheadas a `main` con autorización del usuario (2026-11-20). Ver history.

- 2026-11-18: indicador de trabajo del agente (61): fila con el logo, frases
  que rotan según la habilidad y las tools, ícono animado por frase.
  Pusheada a `main` con autorización del usuario (2026-11-18). Ver
  history.

- 2026-11-17: sin la nota de Literal E (57): precios "$ X + IVA" sin nota,
  validador sin `missing_literal_e`, 5 reglas fijas. Turno real en
  producción sin la nota. Mergeada y pusheada a `main`.

- 2026-11-17: panel sin barra de arriba (60): barra lateral abierta y
  compacta, agente destacado "Panda" y Configuración en un diálogo (tema,
  cuenta, memoria e instrucciones). Smoke en el Chrome del usuario. Mergeada
  y pusheada a `main` con autorización del usuario.

- 2026-11-16: Next.js 16.4.6 (55). Lint con las reglas de hooks nuevas en
  tres archivos; build, lint y tsc verdes. Sin smoke con sesión por decisión
  del usuario. Mergeada a `main` sin push.

- 2026-11-01: facturación, fechas por defecto del 1 al 10 (50). Decisiones
  del usuario: después del 10 vence a los 5 días; lo de contado pasa a
  crédito. Emisión hoy o el 1 del mes si no empezó, vencimiento el 10; en el
  lote, la fila, la barra y el diálogo, Nueva factura, guardar en el
  borrador, el editor y el agente. Un borrador abierto antes conserva su
  forma de pago guardada. Sin migración. Biller test: un borrador de
  diciembre emitido el 1/11 salió con 01/12 y vence 10/12 (MT 965026, MF
  673321). La e-Factura con fecha 01/12 seguía "Pendiente DGI" a los 6
  minutos (a revisar si Biller la manda a DGI recién ese día). Mergeada y
  pusheada a `main` con la 49. Informe en
  `progress/impl_50.md`.

- 2026-11-01: facturación, editor lateral del borrador (49): panel con el
  formulario de Nueva factura, "Contra octubre", "Quién la cambió" (audita
  `invoice.edit`, también la fila y el agente), Guardar con compare-and-set,
  Quitar del borrador, Borrar y anterior/siguiente; también desde el diálogo
  de "Emitir", que queda abierto con el total nuevo. Sin migración. Smoke en
  Chromium a 1440 y 390 px con Biller test. Mergeada y pusheada a `main`
  con la 50. Informe en
  `progress/impl_49.md`.

- 2026-11-01: facturación, vistas y filtros (48): Borrador, Emitidas y
  Archivadas con su cuenta, búsqueda por cliente o RUT y filtros de tipo,
  estado DGI y marcadas. Por pedido del usuario, sin chips: panel plegable
  en escritorio y la hoja inferior de Visitas en el teléfono. "Emitir N"
  cuenta todas las marcadas y avisa las que el filtro oculta. Sin
  migración. Smoke en Chromium a 1440 y 390 px con un Postgres local. Rama
  `claude/elegant-edison-wmcobi`, sin merge. Informes en
  `progress/impl_48.md` y `progress/review_48.md`.

- 2026-11-01: facturación, borrar del borrador y archivar lo emitido (47):
  "Borrar" con confirmación solo en filas `DRAFT` de un lote abierto (locks
  del mes y del lote, compare-and-set, mueve el lote: un "Emitir" abierto
  antes se rechaza); "Archivar"/"Desarchivar" en Emitidas con "Deshacer",
  "Archivadas · N" plegable, sigue en el resumen y la sync no la toca.
  Auditado. Migración aditiva `20261101200000_billing_invoice_archive`
  aplicada en la rama de Neon `feature-39-billing`; falta en producción
  antes del merge. Smoke por script y en Chromium a 1440 y 390 px con un
  Postgres local. Rama `claude/elegant-edison-wmcobi`, sin merge. Informes
  en `progress/impl_47.md` y `progress/review_47.md`.

- 2026-11-01: facturación, el agente dentro de Nueva factura (46): panel con
  la habilidad Nueva factura y el formulario como contexto;
  `fillInvoiceForm` completa los campos (la página los aplica al llegar) y
  `findBillingClient` busca clientes; no emite ni guarda. Sin migración.
  Smoke de las tools con un Postgres local y en Chromium a 1440 y 390 px con
  la respuesta del modelo simulada. Falta un turno real. Rama
  `claude/zealous-fermat-q1gea3`, sobre la 45, sin merge.

- 2026-11-01: facturación, Nueva factura (45), pedida antes de la 44:
  `/dashboard/billing/new` con el diseño B, "Nueva factura" en la cabecera,
  emitir en el momento (id por pedido: doble clic y reintento no duplican) o
  guardar en el borrador del mes (lote `MANUAL` si no hay; "Repetir" lo
  completa). Migración aditiva sin aplicar en Neon. Probada en Biller test por
  script y en Chromium a 1440 y 390 px. Rama
  `claude/feature-43-continuation-5ht481`, sin merge.

- 2026-11-01: facturación, notas de crédito y receptores vinculados a
  trabajos (43): nota por el total o parcial desde
  `/dashboard/billing/[id]/credit-note` con lock y compare-and-set,
  "Anulada · NC …" y "NC parcial" en Emitidas, vínculo receptor → trabajo con
  avisos en el borrador y el agente que solo prepara. `referencias` va con el
  ID de Biller y la razón en la adenda (probado en Biller test). Migración
  aditiva aplicada en la rama de Neon `feature-39-billing`. Ramas `claude/beautiful-clarke-ywhsz6` y
  `claude/feature-43-continuation-5ht481`, sin merge.

- 2026-10-30: facturación, el agente arma borradores y nunca emite (42):
  habilidad Facturación en un panel de la página con historial propio,
  `getBillingSummary`, `listInvoices`, `getInvoice`, `lookupRut` y
  `draftInvoices` (lock del mes y del lote, rechaza lo emitido y lo que se
  emite, audita `invoice_draft.*`), tarjeta sin emitir y `check:billing` que
  sigue los imports del agente. Sin migración. Turno real en el Chrome del
  usuario con Haiku 5.5 y smoke en Biller test. Sin commitear, en la rama
  `feature/39-billing-biller-history`, sobre la 41.

- 2026-10-30: facturación, emitir el borrador (41): diálogo "Emitir N" con
  compare-and-set, emisión de a una con `after` y `numero_interno`
  (timeout o 5xx: se busca antes de reintentar, si no se sabe queda
  `UNKNOWN`), "Continuar/Reintentar", estado DGI por sondeo y cron diario,
  PDF por ruta de admin, `BILLER_ISSUE_ENABLED`. Sin migración. Smoke en
  Biller test por script y en el Chrome del usuario. Sin commitear, en la rama
  `feature/39-billing-biller-history`, sobre la 40. Falta `CRON_SECRET` en
  Vercel.

- 2026-10-30: facturación, página con el resumen, lo emitido y el borrador
  (40): diseño B, "Repetir <mes>" con un solo borrador por mes, casillas,
  precio y detalle con compare-and-set. Sin migración. Smoke en el Chrome del
  usuario (escritorio y 390 px). Sin commitear, en la rama
  `feature/39-billing-biller-history`, sobre la 39.

- 2026-10-30: facturación, lectura de Biller y resumen del mes (39): modelos
  `InvoiceBatch` e `Invoice`, GET de solo lectura con guarda de producción,
  copia local idempotente y resumen contra el mes anterior, sin pantalla.
  Migración aplicada solo en la rama de Neon `feature-39-billing`; falta en
  producción. Smoke real contra Biller test. Sin commitear, en la rama
  `feature/39-billing-biller-history`.

- 2026-10-29: edición de presupuestos rediseñada (38): secciones que se abren
  y cierran con resumen, extras, tarjeta de cambios sin guardar con Deshacer,
  Descartar y aviso de versión oficial; en el celular, los pasos del creador.
  Guardar quedó sin probar por decisión del usuario. Mergeada y pusheada a
  `main` junto con la 36 y la 37, con autorización del 2026-10-29.

- 2026-10-29: lista de presupuestos como tabla ops (37): pestañas
  Todos/Borradores/Oficiales con conteo, chips de un toque por grupo, filas con
  precio neto, precio hora, ganancia y acciones Editar/Duplicar/Publicar;
  tarjetas en el celular. Sin migraciones. Mergeada y pusheada con la 38.

- 2026-10-29: creador de presupuestos rediseñado con extras (36): cinco
  secciones con resumen en vivo en escritorio, pasos con hoja de precio y
  ganancia en el celular, y extras con nombre (`BudgetOption.extras`) en todo
  el cálculo. Migración aditiva aplicada en Neon. Smoke en el Chrome del
  usuario con un presupuesto de prueba ya borrado. Sumó 100 px abajo en la
  barra lateral. Pusheada con la 37 y la 38.

- 2026-10-29: instrucciones del equipo (35): versiones de reglas con
  `proposeInstructionChange`, reglas fijas protegidas y pantalla
  `/dashboard/instructions` con restaurar. Migración aditiva aplicada en Neon.
  Mergeada y pusheada a `main` con autorización del 2026-10-29, junto con la
  33 y la 34.

- 2026-10-29: memoria del agente (34): `AgentMemory`, `proposeMemory` y
  `searchMemory` en todas las habilidades, prompt con las vigentes y pantalla
  `/dashboard/memory`. Migración aditiva aplicada en Neon. Probada por el
  usuario. Mergeada en `main` sin push.

- 2026-10-27: Empleados como tabla (30), diseño "Empleados Bambu 1a":
  casillas, orden por nombre o tarifa, pestañas con conteo y barra en lote
  (activar, desactivar, CSV, archivar) con `setEmployeesActive` y
  `archiveEmployees`; el celular sigue con tarjetas. Sumó el selector de
  mes con grilla ("Octubre 2026"), desde/hasta de la empleada atados al mes
  global y la flecha de volver en detalle, resumen y visitas. Sin
  migraciones. Smoke con datos de ejemplo; falta el del usuario con sesión
  (lotes reales, CSV, celular). Mergeada en `main` sin push.

- 2026-10-27: Trabajos como tabla (31), diseño "Trabajos Bambu 1a": pestañas
  de estado con conteo, "Requiere atención", rentabilidad del mes como
  columna y acciones en lote (reactivar, pausar, exportar, archivar) con
  `setJobsStatus` en una transacción. Sin migraciones. Probada por el
  usuario en su Brave. Mergeada en `main` sin push.
- 2026-10-27: tarjetas de lotes de visitas con casillas (29): en agendar
  y en el nuevo `proposeUpdateVisits` (`UPDATE_VISITS`, el mismo cambio en
  2 a 20 visitas con una tarjeta) se desmarcan las visitas que no van; solo
  las marcadas se re-validan y se escriben, todas o ninguna. Migración
  aditiva aplicada en Neon. Smoke con Haiku 5.5, datos archivados. Mergeada
  y pusheada a `main` con autorización del 2026-10-27. Queda: los avisos
  de sueldos cuentan también las visitas desmarcadas.
- 2026-10-21: el agente agenda lotes de visitas (27b): `proposeCreateVisits`
  con hasta 20 visitas de un trabajo, días sueltos o repetición expandida en
  el servidor, tarjeta con cada visita y `createJobOccurrences` que escribe
  todas o ninguna. Migración aditiva aplicada en Neon. Smoke con Haiku 5.5
  (sin OpenAI, por decisión del usuario), datos de prueba archivados.
  Mergeada en `main` y pusheada junto con la 28 con autorización del
  2026-10-21.
- 2026-10-21: endurecimiento del auth (28): rate limits de contraseña,
  2FA, mails y registro con `AuthAttempt` (también en
  `/api/auth/callback/credentials`), `sessionVersion` que corta sesiones al
  cambiar la contraseña o borrar el usuario, y registro sin contraseña (C3).
  Migración aditiva aplicada en Neon. Smoke local con Postgres descartable.
  Mergeada en `main`; pusheada con la 27b el 2026-10-21. Queda del reporte: normalizar emails, errores
  de Resend, headers y avisos al email anterior.
- 2026-10-21: el agente cambia y elimina visitas (27a): `proposeUpdateVisit`
  y `proposeArchiveVisit` con confirmación, re-validación de `updatedAt` y
  equipo, avisos de sueldos y cruces, `queryOperations` por día con el día
  de la semana. Migración aditiva aplicada en Neon. Smoke con Haiku 5.5 sobre
  datos de prueba, ya archivados. Mergeada en `main` sin push. La
  conversación de prueba sigue en el historial del agente.
- 2026-10-21: visitas de regla movidas y aviso de sueldos (27c):
  `generatedStartAt` evita que "Generar visitas" vuelva a llenar el inicio de
  una visita movida, separada o archivada; backfill de 1338 visitas en Neon;
  "Eliminar visita" avisa las horas y el transporte que se restan de sueldos.
  Migración aditiva aplicada en Neon. Mergeada en `main` sin push. Los
  posibles duplicados (Lazarina 18/9, Formula 24/9, Godoy 2/10) quedan como
  están por decisión del usuario.
- 2026-10-20: rediseño de Visitas (26): Agenda, Día por empleada y
  Cronograma con pines en escritorio; agenda por empleada y cronograma
  deslizable con hojas en el celular. Se quitaron Lista y Tarjetas. Sin
  migraciones. Probada por el usuario (registrar, asignar e iPhone).
  Mergeada en `main` sin push.
- 2026-10-09: Claude como proveedor del agente (25): Haiku 5.5 Alto (default
  y recomendado) y Extra alto, Sonnet 5.5 Alto y Opus 5.5 Medio, con selector
  de modelo y esfuerzo y costo por mensaje. Migración aditiva aplicada en
  Neon. Mergeada y pusheada a `main` con autorización del 2026-10-09. El
  smoke en la app lo hace el usuario.
- 2026-10-08: rediseño del agente (24), diseño de claude-design "Agente
  Bambu 2a-2b": columna del historial con grupos (Fijados, Hoy, Ayer,
  Anteriores) y costo del mes, modo dentro del composer, mensajes y tarjetas
  nuevas; en el teléfono el historial es el inicio y la conversación va a
  pantalla completa sin tabs; tabs flotantes en toda la app instalada.
  Migración aditiva `pinnedAt` aplicada en Neon. Mergeada y pusheada a `main`
  con autorización del 2026-10-08.
- 2026-10-08: ajuste de la 23, dictado estilo ChatGPT: el "+" desaparece
  mientras graba, onda de la voz, ■ deja el texto y ➤ lo envía. Mergeado y
  pusheado a `main` con autorización del 2026-10-08.
- 2026-10-08: dictado e imágenes en el agente (23): micrófono con
  `gpt-transcribe` (texto al composer, costo por minuto en "Costos de IA") y
  "+" para subir hasta 7 imágenes por mensaje, achicadas en el navegador y
  subidas una por pedido. Migración aditiva aplicada en Neon. Mergeada y
  pusheada a `main` con autorización del 2026-10-08. Sin smoke de punta a
  punta: el usuario eligió no crear datos de prueba.
- 2026-10-08: Bambú como app en iOS (22): manifest, íconos y meta de iOS;
  tabs Inicio · Visitas · Presupuestos · Agente · Más solo en la app
  instalada; agente a pantalla completa y acomodado al teclado; selector de
  modo compacto con costo estimado por mensaje; sin sugerencias ni chips.
  Probada por el usuario en su iPhone por Wi-Fi. Mergeada y pusheada a
  `main` con autorización del 2026-10-08.
- 2026-09-29: modos del agente (21): Bajo/default Luna 6 xhigh;
  Medio Sol 6.1 low; Alto Sol 6.1 medium. Checks, TypeScript, init y smoke
  autenticado del selector verdes. Commit y push a main autorizados el
  2026-09-29 junto con los commits locales pendientes.
- 2026-09-28: intents explícitos del diálogo de visitas, "Tarjetas" y error
  con Reintentar en la agenda (17), en `main` sin push. Queda fuera: contadores
  del mes en 0 cuando el mes no carga, Refrescar colgado si las opciones de
  filtro se pausan y el toast en inglés de un server action fallido.
- 2026-09-28: calendario y fechas de operaciones en es-UY (16), en `main` sin
  push. El calendario queda en "septiembre" por decisión del usuario. Queda
  fuera: el selector de mes muestra "Setiembre De 2026" (`capitalize`), el
  desborde a 390 px del selector de vistas de Visitas y de Finanzas, y el
  `Close` en inglés de los Sheet y Dialog. (El desborde de Visitas se
  arregló en la 17.)
- 2026-09-28: Resend perezoso, sin Cloudinary y "¿Olvidaste tu contraseña?"
  arreglado (15), en `main` sin push. Queda fuera: `lib/mail.ts` ignora el
  `{ error }` de `resend.emails.send`.
- 2026-09-28: caché de presupuestos (14), en `main` sin push.
- 2026-09-28: limpieza de pruebas del agente (13), solo datos: 7
  conversaciones borradas. En `main` sin push (solo documentación).
- 2026-09-28: huecos de sueldos (12), pusheada.
- 2026-09-28: parche de dependencias con avisos altos (11), pusheado
  (`origin/main` en `2a464de`). Hay que confirmar que el cron de correo
  sincronice bien con mailparser 3.9.20.
- Fuera de alcance, ya estaba en `main`: error de hidratación del botón
  "Nuevo correo" en `/dashboard/email`.

## Decisiones pendientes del usuario

- Qué hacer con los precios con centavos de los presupuestos guardados antes
  de las reglas de precio del agente.
- Si "Abrir en página" se ofrece también desde el Sheet de crear del agente.
- Un `replaceState` durante una navegación pendiente en la página del agente,
  a confirmar.
- Qué período usa la rentabilidad de Trabajos cuando el control de mes deje de
  ser global (se decide en la 18).
- Cargar en Finanzas → Pagos los sueldos de agosto pagados en septiembre (lo
  hace el usuario). Hasta entonces, septiembre muestra $ 120.354 pendientes.
