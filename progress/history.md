# Harness History

## 2026-06-15 - harness_bootstrap

- Added the multi-agent harness structure inspired by
  `betta-tech/ejemplo-harness-subagentes`.
- Adapted the checks and documentation to Bambu System's Next.js, Prisma,
  NextAuth, TanStack Query, and shadcn/Tailwind stack.
- Verification: `.\init.ps1` passed on 2026-06-15. The script ran harness
  validation, Prisma validation, and ESLint. `pnpm build` was skipped because
  `HARNESS_FULL` was not set.

## 2026-06-15 - codex_subagents

- Removed `CLAUDE.md`; Codex reads `AGENTS.md` directly.
- Replaced Claude-specific required agent files with Codex subagent profiles in
  `.codex/agents/`.
- Verification: `.\init.ps1` passed on 2026-06-15. The script ran harness
  validation, Prisma validation, and ESLint. `pnpm build` was skipped because
  `HARNESS_FULL` was not set.

## 2026-07-27 - budget_hourly_target_product_margin

- Added numeric total and hourly service-price targets that derive the service
  margin while excluding IVA and products.
- Kept the selected target synchronized when hours or costs change and clamped
  targets below service cost to zero margin.
- Disabled product margin by default, retained the optional 15 percent margin,
  and showed hourly prices with and without products in preview and details.
- Verification: focused calculation checks, TypeScript, ESLint, production
  build, authenticated browser smoke for create/edit flows, and `.\init.ps1`
  passed.

## 2026-07-29 - budget_recent_searches

- Persisted the five most recent unique, non-empty budget searches in
  localStorage and displayed them from the search field.
- Made recent terms selectable so they rerun the search and move to the front
  of the history.
- Verification: ESLint, harness validation, and authenticated browser smoke
  passed. Browser smoke confirmed the five-item limit, selection, reordering,
  and persistence after reload. The remote development database was
  unavailable, which did not block the client-side interaction under test.

## 2026-07-29 - calendar_operational_filters

- Added composable calendar filters for job, employee (including unassigned),
  visit status, and visits that require attention.
- Applied the filtered result consistently to month markers, metrics, and the
  selected-day agenda, with removable chips, result counts, reset controls,
  and a filter-aware empty state.
- Stabilized calendar day attributes across server and browser locales to
  avoid calendar hydration mismatches.
- Verification: focused ESLint, TypeScript, full `.\init.ps1`, and
  authenticated browser smoke passed. Browser smoke covered combined job and
  employee filters, status with no results, reset, attention-only filtering,
  and visual layout.

## 2026-07-29 - job_budget_option_net_price

- Changed the job form's budget option selector to derive and display the
  option price without IVA instead of rendering the stored gross amount.
- Reused the shared job budget pricing rules and labeled both the dropdown
  option and selected-option summary as `sin IVA`.
- Verification: focused net-price calculations, ESLint, authenticated browser
  smoke on the create-job dialog, and final `.\init.ps1` passed.

## 2026-08-01 - job_excel_export

- Added an `Exportar Excel` action to the jobs header that queries on demand
  with the current search, status, visibility, and archived filters.
- Generated a styled, filterable `.xlsx` with frozen headers, typed currency
  and date cells, snapshot-aware job prices, formula-driven hourly prices, and
  the relevant operational workload fields.
- Simplified budget information to its name, product inclusion, and included
  product price; removed status, reference, audit identities, pricing
  internals, archive metadata, and technical identifiers.
- Hardened the archived filter so jobs with either an archived date or
  `ARCHIVED` status stay hidden unless `Incluir archivados` is enabled.
- Added a focused executable check covering IVA removal, weekly workload,
  hourly-price calculation, formulas, empty cells, table structure, save, and
  reopen behavior.
- Verification: focused export check, artifact inspection and render with no
  formula errors, ESLint, Prisma validation, harness validation, the original
  production build, and final `.\init.ps1` passed. Authenticated browser smoke
  confirmed `Edificio La Paz` is hidden with archived jobs disabled, appears
  when enabled, and exports exactly one filtered row. A refinement build rerun
  remained unavailable while the user's active Next dev server held Prisma's
  Windows engine DLL; the global TypeScript rerun only reported unrelated
  in-progress visit-feed errors.

## 2026-08-01 - visits_multi_view_infinite_history

- Renamed the operational calendar surface to Visitas while retaining its
  route, monthly calendar, daily agenda, metrics, markers, and actions.
- Added Calendar, compact List, and responsive Cards modes with local mode
  persistence and shared job, employee, status, and attention filters.
- Added a newest-first weekly TanStack infinite feed that starts from the
  operational month anchor, skips empty weeks, and loads older visits as the
  viewport reaches the end.
- Added stable filter-option loading plus a separate infinite-query cache root
  invalidated after visit, assignment, employee, and job mutations.
- Stabilized the current-month query anchor by memoizing it per month, fixing
  the endless Compiling/Rendering loop when opening List or Cards.
- Verification: focused weekly boundary/cursor/filter checks, TypeScript,
  ESLint, Prisma validation, harness validation, direct Next production build,
  and authenticated browser smoke passed. Browser smoke covered view
  persistence, shared filters, responsive cards, and automatic loading from 35
  to 65 visits without duplicate rendering. The `pnpm build` wrapper could not
  rerun `prisma generate` while the active Windows dev server held Prisma's DLL;
  the subsequent Next build compiled and generated all 23 routes successfully.

## 2026-08-02 - ops_finance_domain_refactor

- Added the unified `/dashboard/financial` workspace with monthly Resumen,
  Cobros, Costes, and Pagos sections, independent filters and retry states,
  reusable dialogs, employee attribution, categories, BPS, and payroll tools.
- Replaced the three finance navigation entries with Finanzas while preserving
  `/dashboard/payments`, `/dashboard/costs`, and `/dashboard/payroll`.
- Added and deployed the required `EmployeePayment.assignedMonth` migration,
  including backfill and indexes, and centralized monthly finance rules under
  `lib/ops/finance`.
- Verification: focused finance checks, TypeScript, ESLint, Prisma validation,
  direct Next production build, harness validation, and authenticated desktop
  and mobile smoke passed. The final post-migration smoke loaded all four
  sections with zero data-load errors and the expected August financial total.

## 2026-08-06 - ops_finance_domain_refactor follow-up

- Added informational generated aguinaldo and the fixed personal plus employer
  BPS base to monthly and per-employee payroll summaries without changing
  recorded costs, outgoings, or profit.
- Improved payroll card layout and kept recorded payments in a separate panel.
- Made visit completion preload real times consistently and preserve manually
  adjusted times when scheduled dates move.
- Verification: focused finance and occurrence checks, TypeScript, ESLint,
  production build, harness validation, and authenticated Finance smoke passed.

## 2026-08-13 - job_profitability_alerts

- Added reusable monthly and historical service-profitability calculations
  using net budget economics, attributable completed-visit labor and transport,
  and job-linked operational costs while reporting collection separately.
- Added batch reads and cache invalidation plus severity-aware alerts on the
  dashboard, the full Finance section, job cards and filters, and job detail.
- Verification: focused profitability, finance, and occurrence checks,
  TypeScript, ESLint, Prisma validation, direct Next production build, and the
  final `\.\init.ps1` passed.
- Authenticated desktop and 390-by-844 browser smoke passed on dashboard,
  Finance, jobs, and job detail with no console errors or horizontal overflow.

## 2026-08-14 - shared_mail_ai_agent

- Added the administrator-only shared Hostinger mailbox with bounded IMAP
  synchronization, real folder movement, SMTP delivery, attachments, thread
  repair, search, drafting, shared approved memory, feedback, guarded
  automation rules, queues, audit, and a protected cron endpoint.
- Added Terra high and xhigh structured drafting, retrieval over approved
  sources, protected-literal and commercial safety gates, and a default-off
  automatic-send master switch.
- Verification: focused mail-agent checks, TypeScript, Prisma validation,
  repository ESLint, direct Next production build, controlled migration
  readback, and authenticated desktop and responsive browser evidence passed.
- Closure remains local and documented: the additive migration was validated
  on temporary Neon branch `br-snowy-forest-ac5f7u9o`; production promotion,
  deployment secrets, cron-job.org activation, and enabling automatic rules
  still require explicit approval.

## 2026-08-14 - official_budget_versioning

- Added separate OfficialBudget, immutable OfficialBudgetVersion, option
  snapshot, and audit persistence using Decimal for new monetary fields.
- Publishing creates version 1 atomically; authenticated edits to an actively
  linked generator append serialized versions without retaining mutable option
  IDs. Concurrent publish, edit, and archive paths use row locks or conditional
  updates.
- Snapshots preserve service metadata, workload, inputs, fixed authoritative
  prices, IVA, hourly price, and explicit estimated calculation breakdowns.
- Archive detaches the generator while retaining versions. Linked generator
  deletion is rejected by the admin action and an ON DELETE RESTRICT foreign
  key; database triggers reject version or option mutation.
- Verification passed: focused official-budget checks, Prisma validation,
  read-only semantic migration diff, TypeScript, repository lint, production
  build, and final harness init. No migration was applied or deployed.

## 2026-08-24 - Feature 21 official budget workspace separation

- Separated the existing generator from the new official-budget list/detail
  workspace and added distinct desktop/mobile navigation.
- Added guarded publication/archive controls, generator indicators, immutable
  version breakdowns, and coherent TanStack Query invalidation.
- Applied five pending versioned migrations to the user-designated development
  Neon, bringing it from 10/15 to 15/15 with backfill invariants green.
- Focused Feature 20/21 checks, Prisma, lint, TypeScript, 27-route build,
  harness, and authenticated desktop/mobile browser smoke passed.
- No official record, seed, production deploy, commit, or push was created.

## 2026-08-25 - Feature 22 mail official budget search and sources

- Added strict official-budget search for mail drafting, immutable revision
  sources, internal bibliography, mismatch warnings, and fail-closed price
  automation boundaries.
- Changed mail generation to `gpt-5.6-luna` with `reasoning.effort: xhigh` on
  every draft and updated the user-facing model label.
- Applied migration `20260825120000_mail_official_budget_sources` only to the
  user-confirmed Neon development branch; status reached 16/16 migrations.
- Focused checks, Prisma, TypeScript, lint, production build, and authenticated
  local browser evidence passed. The exact official price and bibliography
  survived archival; no email was sent and automatic sending remained off.
- Removed the two synthetic mail threads, two test rules, and one test official
  budget. Final readback confirmed zero matching fixtures remained.

## 2026-08-25 - Feature 23 conversational mail draft editor

- Added immutable conversational/manual/restored draft revisions, complete
  history, exact-revision feedback, and distinct useful, not-useful, copied,
  saved, external-use, Bambú-send, and automation-confirmation semantics.
- Preserved official bibliography through every edit path, bounded Luna context
  with `store: false`, cancelled stale automation queues, and blocked official
  price mismatches at rule, matching, and delivery boundaries.
- Applied migration `20260825170000_mail_conversational_draft_editor` only to
  confirmed Neon development branch `br-royal-band-acu9vn62`; readback confirmed
  the new columns and database guards. Production remained unchanged.
- Focused mail checks, Prisma, full lint, build/TypeScript, final harness init,
  and authenticated desktop/mobile fixture smoke passed without console errors
  or horizontal overflow. Temporary QA assets were removed; no email was sent
  and no draft, rule, or queue record was left behind.

## 2026-08-27 - Feature 24 operations visual foundation and daily dashboard

- Added light/dark Operations tokens and replaced decorative green borders,
  static shadows, gradients, and pill-shaped controls with neutral surfaces,
  consistent radii, solid primary actions, and accessible focus treatments.
- Reordered the dashboard around daily visits, grouped operational and
  financial summaries, and secondary profitability information.
- Added retryable section errors so query failures cannot appear as real zero
  values, and split dashboard query orchestration into a focused hook.
- Lint, production build/TypeScript, final init, contrast checks, and
  authenticated desktop/mobile browser smoke passed in light and dark themes.
- No database, permission, business-rule, commit, push, deploy, or production
  change was made. Feature 25 remains pending and was not started.

## 2026-08-28 - Feature 29 Visits mobile controls and card compaction

- Kept the monthly selector visible in one mobile row and moved only the other
  Visits filters into a shadcn bottom sheet with immediate state, active chips,
  clear-all, `Listo`, and Escape behavior.
- Compacted Visitas, Realizadas, and Pendientes into one mobile row, removed the
  duplicated planned time from agenda cards, and strengthened employee text
  without changing its color.
- Final init passed harness, Prisma validation, and lint. Authenticated 390x844
  and desktop browser smoke passed with no horizontal overflow or console
  errors; Lista/Cards kept exact date and Calendario did not expose it.
- No query, schema, persistence, database, permission, commit, push, deploy, or
  production change was made. Features 25 through 28 remain pending.

## 2026-08-28 - Feature 30 searchable operational entity selectors

- Added one shared shadcn Popover + Command single selector with bounded
  scrolling, keyboard selection, empty feedback, and case- plus
  accent-insensitive search.
- Migrated long work, employee, and cost-category choices throughout Visits,
  Finance, assignments, and employee visit history while leaving short status
  and frequency enumerations unchanged.
- Final init passed harness, Prisma validation, and lint. Authenticated 390x844
  and desktop browser smoke passed inside the Visits filter sheet, the Create
  visit dialog, and Receivables with no overflow or console errors.
- Planned the Edit visit mobile bottom sheet in pending Feature 26 with a shared
  form/state contract, scrollable body, stable footer, safe-area handling, and
  unchanged desktop/create presentations. No database, commit, push, deploy, or
  production change was made.

## 2026-08-28 - Feature 32 job form dialog trigger fix

- Restored the shared create/edit job dialog trigger by forwarding the Radix
  event, accessibility, and ref props through `JobFormTrigger` to `Button`.
- Authenticated browser evidence first reproduced the inert button and then
  confirmed both the complete Create dialog and a populated Edit dialog open
  with no client console errors. The temporary Edit fixture was removed.
- TypeScript, full lint, harness, `git diff --check`, and final init passed.
- Feature 31 Finance PDF work remains preserved and pending. No database,
  commit, push, deploy, or production change was made.

## 2026-08-28 - Feature 31 monthly Finance PDF export

- Added a visible `Exportar PDF` action for the currently selected Finance
  month using the workspace data and the same recorded totals as the screen.
- The branded multi-page report summarizes income, expenses, result, and
  margin, then details client payments, operational costs, and employee
  payments with dates, references, notes, statuses, and payroll periods.
- Voided movements remain visible in a distinct historical treatment and are
  excluded from totals. Long labels wrap, table headers repeat, and every page
  has period context and numbering.
- Focused checks, TypeScript, lint, harness, production build, authenticated
  browser smoke, and visual Poppler inspection of one- and four-page reports
  passed. Temporary render artifacts were removed; no database, commit, push,
  deploy, or production change was made.

## 2026-09-08 - Feature 33 payroll vacation salary counter

- Added `vacationSalaryGenerated` to the shared payroll accruals: 1/12 of the
  labor amount net of the base personal BPS contributions, exposed as
  `VACATION_SALARY_ACCRUAL_DIVISOR` and `URUGUAY_VACATION_SALARY_NET_FACTOR`.
- The employee view payroll summary now shows `Salario vacacional generado`
  next to `Aguinaldo generado`, and the Pagos per-employee card shows the same
  metric so the summary total keeps a breakdown.
- Extended `scripts/check-finance.ts` with the new accrual, the null case, the
  payroll row, and the summary total.
- PASS: `pnpm check:finance`, TypeScript, full lint, and `next build`.
- NOT RUN: authenticated browser smoke, which needs a signed-in session.
- No database, deploy, or production state changed.

## 2026-09-08 - Feature 34 accumulated aguinaldo and vacation salary view

- Added `/dashboard/employees/accruals` with a per-employee list of generated
  aguinaldo, salario vacacional, and combined total, a team total row, and
  summary cards for the accumulated totals.
- The Empleados header opens the view with an `Aguinaldo y salario vacacional`
  button. `/dashboard/payroll` was not used as the entry point because no UI
  surface links to it today.
- The period is a date range with `Año actual` (default) and
  `Semestre de aguinaldo` presets, shared through `start` and `end` params.
- Rows reuse `buildPayrollRows`, so employees without hours stay out of the list
  and employees without an hourly rate show `Sin tarifa` and are counted in a
  warning metric instead of being summed as zero.
- Added `scripts/check-employee-accruals.ts` and the `check:employee-accruals`
  script covering the period helpers, the row mapping, and the totals.
- PASS: both focused check scripts, TypeScript, full lint, harness, and
  `next build`.
- NOT RUN: authenticated browser smoke, which needs a signed-in session.
- No database, deploy, or production state changed.

## 2026-09-23 - Feature 35 cronograma semanal en Visitas

- Vista Cronograma en `/dashboard/calendar`, junto a Calendario, Lista y
  Tarjetas: semana de lunes a domingo en America/Montevideo, filtro de
  empleadas, días ocultables, arrastre de día, hora y empleada, alta y edición
  con el diálogo de la visita y nombre de cronograma para trabajos y visitas.
- Avisos de cruces, buscador de huecos libres y disponibilidad por empleada.
  PDF con el logo de Bambú por empleada y del equipo, sin los días ocultos.
- Commits `efd6aa5` y `b598c09`.
- PASS: `check:schedule`, `check:schedule-availability`,
  `check:schedule-move`, `check:schedule-pdf`, TypeScript, lint y
  `next build`.
- PASS: smoke manual del usuario, que lo usa a diario sin problemas. El agente
  no llegó a probarlo con sesión iniciada.

## 2026-09-23 - Feature 28 Finanzas organizada por tarea

- Secciones con `tablist` en desktop y `<select>` nativo en mobile, en
  `?seccion=`. Abrir Finanzas ya no escribe en la base: el sembrado de
  categorías pasó a una acción explícita de admin.
- Carga diferida por sección, Resumen con hero de tres tarjetas y tendencia de
  3 meses de solo lectura (`getFinanceTrend`).
- PASS: `check:finance-trend`, `check:finance`, TypeScript, lint,
  `next build`, harness y smoke autenticado en desktop, claro y oscuro.
- PASS: el usuario la revisó en el celular. Se ve y funciona bien, que era lo
  que faltaba del criterio 7.
- NOT RUN: comparar `updatedAt` antes y después de abrir Finanzas para probar
  que no hay escrituras. Quedó verificado por lectura de código.

## 2026-09-23 - Feature 36 tablas buscables en Finanzas

- Cobros, Costes y Pagos pasaron de tarjetas a tablas compactas ordenables,
  con 25 filas por página y un pie con conteo y total. Hay un buscador por
  sección que ignora acentos y mayúsculas y encuentra montos crudos y
  formateados (`lib/search-text.ts`).
- Selector de vista en `?vista=` y diálogos montados por fila solo mientras
  están abiertos.
- PASS: `check:finance-tables` (nuevo) y las regresiones de Finanzas,
  TypeScript, lint, `next build`, harness, smoke autenticado en Chrome, claro
  y oscuro, y 390x844 emulado.
- Estaba verificada desde el 2026-09-11. Solo esperaba a que la 35 liberara el
  único `in_progress`.

## 2026-09-23 - Feature 37 sueldos a mes vencido

- Commit `3028375`. En Finanzas → Pagos, `/dashboard/payroll` y la ficha de la
  empleada, el saldo del mes M compara sus pagos con las visitas realizadas de
  M−1 (`getPayrollWorkMonth`, `getPayrollPeriod`). Los pagos se siguen
  contando en el mes en que se hacen.
- PASS: `check:finance`, `check:finance-tables`, `check:finance-trend`,
  TypeScript, lint y un recálculo de solo lectura contra la base.
- PASS: smoke manual del usuario.
- Datos: julio tiene 141 visitas `DONE` sin hora real, así que agosto muestra
  saldo −99.524. Los pagos de agosto tienen período 1–31 de agosto aunque
  pagan julio. Son huecos de carga anteriores al cambio.

## 2026-09-23 - Features 38-44 agente de Bambú

- 38: gateway de modelos con modos Bajo, Medio y Alto, proveedores perezosos
  de OpenAI y del Vercel AI Gateway, y costo estimado en USD.
- 39: persistencia `Agent*`, núcleo, 14 tools de lectura, cuatro habilidades,
  `draftEmail` y la ruta `POST /api/agent/chat`.
- 40: `AgentProposal` con tools `propose*`, confirmación atómica e
  idempotente, rechazo, vencimiento a 24 horas y auditoría.
- 41: el agente reemplaza al chat viejo en el Sheet de presupuestos, con modo,
  habilidades, propuestas, historial y costos.
- 42: `/dashboard/agent` con todas las conversaciones y "Abrir en página"
  desde el Sheet.
- 43: "Ver detalle" y "Editar" en las tarjetas, y "Guardar en el generador"
  confirmando una propuesta auditada.
- 44: precio sin IVA al próximo múltiplo de $ 100, productos al múltiplo de
  $ 500 más cercano, `findMatchingBudgets` y respuesta con precio a los mails
  que piden presupuesto.
- Migraciones `20260918120000_agent_workspace` y
  `20260918180000_agent_proposals` aplicadas (21 de 21). Merge `83d7e3b` en
  `main` y push a `origin/main` el 2026-09-22.
- PASS: checks enfocados y de mutación por feature, regresiones del agente,
  oficiales y mail, TypeScript, harness, `next build` y smoke autenticado con
  OpenAI en cada feature. Revisiones aprobadas en `progress/review_*.md`.
  Detalle en `progress/impl_*.md`.
- Cerradas a pedido del usuario el 2026-09-23. Lo que quedó fuera del código
  está en `progress/current.md`.

## 2026-09-23 - Feature 45 modos del agente en gpt-6

- Medio pasa a `gpt-6-luna` con `xhigh` (razona mejor que `gpt-5.6-terra` con
  `high` y cuesta menos) y Alto a `gpt-6-sol` con `medium`. Bajo se retira:
  las conversaciones guardadas en Bajo siguen en Medio, y los mensajes y
  consumos viejos conservan Bajo y su modelo. El enum de la base no cambia.
- Título en `gpt-6-luna` con `medium` y 8.000 tokens de salida (antes
  `gpt-5.6-luna` sin razonamiento y 60 tokens).
- Precios de gpt-6 en la tabla y etiquetas "Luna 6" / "Luna 5.6".
- `AgentUsageEvent.reasoning` (migración
  `20260923160000_agent_usage_reasoning`, aditiva, aplicada en Neon): "Costos
  de IA" separa por modelo y razonamiento ("Luna 6 Extra alto · Medio") y
  pone los títulos en su propia fila.
- PASS: checks del agente con `scripts/ai-mode-checks.ts` y
  `scripts/agent-usage-rows-checks.ts` (y mutaciones que los rompen),
  TypeScript, lint, `pnpm build` y el smoke del usuario.

## 2026-09-23 - Feature 46 precios "+ IVA" y una empleada por defecto

- El agente escribe los precios como "$ 54.100 + IVA" en el chat y en
  `draftEmail` (`PRICE_FORMAT_RULE`), sin "Precio sin IVA" y "Precio con
  IVA". La nota de Literal E sigue debajo de los precios.
- Sin dato de empleadas asume 1 y no pregunta: prompt, habilidades, perfil del
  negocio y `searchOfficialBudgets` del agente con `employees ?? 1`. La
  búsqueda compartida con el agente de correo no cambia.
- PASS: checks del agente con `scripts/agent-price-format-checks.ts`,
  `check:official-budgets`, los tres del correo, TypeScript, lint, build y el
  smoke del usuario.

## 2026-09-23 - Feature 4 acciones de settings seguras

- Las acciones de settings no llamaban a `auth()` y tomaban el id del
  cliente. `updateEmail` además tomaba del cliente el email a reemplazar, y
  eso permitía quedarse con la cuenta de otro.
- Ahora viven en `actions/settings/account.ts` y `security.ts`. Arrancan con
  `getSessionUser()` (`lib/session-user.ts`), validan con
  `schemas/settings.ts` y escriben solo sobre el usuario de la sesión. El
  email a reemplazar sale de la base.
- `data/user.ts`, `lib/tokens.ts` y los `data/*token*` dejaron de ser
  `"use server"`, así que ya no son endpoints públicos. `/settings` pasó a
  Server Component, y se borraron cuatro componentes de 2FA que no usaba
  nadie.
- Hallado en el smoke: los enlaces de los correos (`/auth/new-verification`
  y `/auth/new-password`) mandaban al home a los usuarios logueados. Pasaron
  a `publicRoutes`, y confirmar un cambio de email vuelve a `/settings`.
- PASS: `check:settings-auth` (nuevo, 15 mutaciones detectadas), `tsc`,
  ESLint, `.\init.ps1`, `next build`, el manifiesto de acciones sin helpers
  de auth y el smoke del usuario con sesión (nombre, correo, contraseña y
  2FA). Detalle en `progress/impl_settings_server_action_auth.md`.

## 2026-09-23 - Feature 6 Next.js, React y Auth.js parchados

- `next` y `eslint-config-next` 16.1.1 → 16.3.5 (16.x es la Active LTS).
  React y React DOM 19.2.3 → 19.3.0, con sus tipos. `next-auth` beta.30 →
  beta.32 y `@auth/prisma-adapter` 2.11.1 → 2.11.3, así que queda una sola
  `@auth/core`, la 0.41.3. El lockfile solo cambia dependencias de esos
  paquetes, y no hizo falta tocar código de la app.
- La 16.3.6 (RCE en el `ImageResponse` Node de `next/og`) todavía no pasaba
  el `minimum-release-age` de 24 h de pnpm. La app no usa `next/og`, así que
  el usuario eligió la 16.3.5 y la 16.3.6 queda para después.
- `pnpm audit --prod`: de 6 críticas y 42 altas a 0 críticas y 22 altas.
  `next`, `next-auth`, `@auth/core` y `sharp` salen del reporte.
- `scripts/agent-usage-rows-checks.ts` (de la 45) ahora normaliza CRLF, igual
  que los demás checks.
- PASS: `tsc`, lint, `next build`, los 25 `check:*`, el dev sin sesión, y el
  smoke con sesión en el Chrome del usuario: navegación del dashboard, el
  agente en Medio y un login nuevo con credenciales. Detalle en
  `progress/impl_platform_dependency_patch_review.md`.

## 2026-09-23 - Feature 3 permisos de presupuestos y categorías

- Decisión del usuario: presupuestos y categorías son un espacio compartido
  entre admins. `Budget.userId` guarda el autor, y queda documentado en
  `docs/architecture.md`.
- Las acciones de categorías no pedían sesión, y las lecturas de
  `data/budget*` eran `"use server"`, así que eran endpoints públicos. Ahora
  todas las lecturas y acciones de presupuestos y categorías pasan por
  `getBudgetAdminSession` (`lib/budget-admin.ts`) y validan con schemas
  (`BudgetIdSchema`, `BudgetSlugSchema` y `schemas/budget-category.ts`).
- Las lecturas son `server-only`, y el cliente las usa por archivos de
  lectura `"use server"`, como los oficiales. Duplicar deja de exigir ser el
  autor, también en el agente, al proponer y al confirmar.
- Se sacaron los cinco `console.log` de los flujos de presupuestos.
- PASS: `check:budget-auth` (nuevo, 16 de 16 mutaciones), los 25 `check:*`,
  `tsc`, ESLint, `.\init.ps1`, `next build`, el manifiesto sin acciones de
  `data/` ni `lib/`, y el smoke con sesión en el Chrome del usuario: crear,
  editar, duplicar y borrar un presupuesto y una categoría de prueba, que se
  borraron. Detalle en `progress/impl_budget_authorization_contracts.md`.

## 2026-09-23 - `next` 16.3.6 (seguimiento de la feature 6)

- `next` y `eslint-config-next` 16.3.5 → 16.3.6, cuando pasó el
  `minimum-release-age` de pnpm. Corrige la RCE de `ImageResponse` en
  `next/og` (GHSA-vcvr-r3jv-pc5j), que esta app no usa. El lockfile solo
  cambia la familia de Next y deduplica `semver`.
- `pnpm audit --prod` sigue en 0 críticas, sin avisos de `next`.
- PASS: `tsc`, lint, los 26 `check:*`, `next build` desde cero y un smoke
  con sesión en el Chrome del usuario, con `.next` borrada: Resumen,
  Presupuestos, Finanzas y el agente, sin errores en el servidor.

## 2026-09-23 - `maxDuration` del agente a 300 s

- En las últimas 12 horas, Observability de Vercel mostró 20 llamadas a
  `/api/agent/chat` con 33 % de timeouts a los 60 s. Cada turno usa unos
  2,8 s de Active CPU (P75); el resto es esperar a OpenAI.
- Fluid compute está activo en el proyecto (Hobby: máximo de 300 s), así que
  `maxDuration` pasó de 60 a 300 s, solo en la ruta del agente. El cron de
  correo sigue en 60 s. Se actualizó `docs/agent.md`.
- Quedó confirmado en Vercel: Node 24.x, y `OPENAI_API_KEY` funciona en
  producción (94 llamadas a OpenAI en 12 horas). Se cerró ese pendiente.

## 2026-09-24 - Feature 9 generación manual de visitas

- Las lecturas de visitas (`getJobOccurrences` y `getVisitWeek`) ya no
  generan. Tampoco generan crear o editar una regla. Las visitas se generan a
  mano para un rango "desde/hasta" con "Generar visitas":
  - en el Cronograma, la semana;
  - en el Calendario, la semana del día, el mes o del día a fin de mes;
  - en las reglas del trabajo, 7 días, hasta fin de mes o 4 semanas.
- Antes de escribir se ve una vista previa. Se pueden generar días pasados,
  con aviso, y nunca más allá del horizonte de 3 meses.
- A pedido del usuario, el mismo diálogo reemplaza las visitas futuras sin
  tocar que ya no coinciden con su regla: día u horario, duración, equipo o
  regla inactiva. Nada viene marcado. Las marcadas se borran, porque no tienen
  datos propios, y se recrean. En producción había 184 del 24/9 al 22/11.
- El diálogo de visita carga empleadas, trabajos y reglas al abrirse. Visitas
  bajó de 13 acciones y 3,77 s a 2 acciones y 1,38 s (mediana de 3 cargas).
- PASS: `check:occurrence-generation` (nuevo, 21 de 21 mutaciones), los 27
  `check:*`, `tsc`, lint, build y el smoke. Se generaron, con permiso, 2
  visitas reales del 21/9, y el usuario probó crear, editar, separar, archivar
  y reemplazar. Detalle en
  `progress/impl_ops_occurrence_scheduling_refactor.md`.

## 2026-09-24 - Limpieza y renumeración del feature_list

- `feature_list.json` pasó de 46 features (40 `done`, 6 `pending`) a 20:
  10 terminadas como contexto (1–10, con `legacyId`) y la cola nueva (11–20),
  ordenada por prioridad. Cada feature tiene `area`. Las otras 30 terminadas
  quedan en este historial y en git.
- Toda mención "feature N" anterior a esta entrada (acá, en `progress/impl_*`,
  `progress/review_*`, `docs/agent-plan.md` y los commits) usa la numeración
  vieja. En código, scripts y docs vigentes se reemplazaron por nombres.
- Terminadas que quedan como contexto:

  | Nuevo | Viejo | `name` |
  |---|---|---|
  | 1 | 3 | `budget_authorization_contracts` |
  | 2 | 6 | `platform_dependency_patch_review` |
  | 3 | 9 | `ops_occurrence_scheduling_refactor` |
  | 4 | 29 | `ops_visits_mobile_controls_compaction` |
  | 5 | 32 | `job_form_dialog_trigger_fix` |
  | 6 | 34 | `ops_employee_accruals_view` |
  | 7 | 35 | `ops_weekly_schedules` |
  | 8 | 36 | `ops_finance_searchable_tables` |
  | 9 | 37 | `ops_payroll_paid_in_arrears` |
  | 10 | 43 | `agent_budget_editor` |

- Pendientes viejas a nuevas, con criterios revisados contra `main`:

  | Vieja | Nueva |
  |---|---|
  | 5 `runtime_lazy_sdk_initialization` | 15 `runtime_sdk_cleanup` |
  | 8 `budget_form_and_cache_refactor` | 14 `budget_query_cache` y 19 `budget_form_sections` |
  | 11 `client_boundaries_and_cleanup` | 15 y 19 (settings ya estaba hecho) |
  | 25 `ops_contextual_period_locale` | 16 `ops_es_uy_locale` y 18 `ops_contextual_period` |
  | 26 `ops_visits_guided_workflow` | 17 `ops_visits_guided_intents` |
  | 27 `ops_coordination_lists` | 20 `ops_coordination_lists` |

- Nuevas: 11 `security_dependency_patch`, 12 `payroll_data_gaps` y
  13 `agent_test_data_cleanup`.
- Descartado:
  - Cloudinary (se retira en la 15);
  - el helper de ownership y la sección de mano de obra de la vieja 8;
  - las páginas cliente de presupuestos oficiales de la vieja 11;
  - los criterios de la vieja 26 que ya se cumplieron: el Sheet de filtros y
    el Sheet de visita.
- Los checks del agente dejaron de afirmar ids viejos de `feature_list.json`.
- Los planes cumplidos de `plans/` (local) pasaron a `plans/archive/`.

## 2026-09-28 - Feature 11 parche de dependencias con avisos altos

- `pnpm audit --prod`: de 22 altas, 17 moderadas y 2 bajas a 1 moderada. El
  audit completo: de 32 altas a 0. Sin críticas.
- Directas: nodemailer 9.1.1 y mailparser fijo en 3.9.20 (la última que
  trae la misma nodemailer), postcss 8.5.28, Prisma 6.19.3,
  @types/nodemailer 8.0.2 y resend 6.30.0, que ya no depende de svix.
- Decisiones del usuario: nodemailer 9 y no la 10 (reescritura a TypeScript
  todavía con parches seguidos); sacar `uuid`, así que los tokens usan
  `crypto.randomUUID()`; subir resend en esta feature y no en la 15.
- Override con alcance en `pnpm-workspace.yaml`:
  `@prisma/config>deepmerge-ts` 8.0.2. El resto se re-resolvió dentro de
  sus rangos con `pnpm update --depth Infinity`.
- Excepciones: `uuid` 8 de exceljs (solo usa `v4()`), y `ajv` y
  `@humanfs/node` de eslint, solo en dev.
- PASS: `tsc`, lint, los 27 `check:*`, `pnpm build`, una ida y vuelta
  nodemailer → mailparser en Node y el smoke con sesión de la bandeja y del
  Excel de Trabajos. No se corrió el sync IMAP real porque escribe en
  producción. Detalle en `progress/impl_security_dependency_patch.md`.
- Queda fuera: el error de hidratación del botón "Nuevo correo" en
  `/dashboard/email`, que se reprodujo igual en `main`.

## 2026-09-28 - Feature 12 huecos de sueldos de julio y agosto

- Diagnóstico de solo lectura: antes de agosto, las visitas no tenían empleada
  (mayo 0 de 126, julio 1 de 142) y en junio y julio casi ninguna tenía hora
  real. Por eso los meses de pago junio (−26.946) y agosto (−99.524) daban
  negativo. Los pagos del 6 al 10/8 y los $ 772 del 24/8 pagaron julio, pero
  estaban cargados con período de agosto.
- Decisión del usuario: los sueldos se registran desde las horas de agosto
  de 2026. Lo anterior queda como historial y no se anulan pagos, porque son
  costos reales de Finanzas.
- Código (`2208b2c`): `PAYROLL_TRACKING_START_MONTH_KEY = "2026-08"`. Pagos,
  Finanzas → Pagos, el panel de la empleada y el agente muestran "Sin
  registro" en sugerido y saldo para los meses de pago anteriores a
  septiembre.
- Datos en producción, con `scripts/fix-payroll-data-gaps.ts` (vista previa
  y `--apply` aprobado por el usuario):
  - 259 visitas DONE sin hora anteriores al 1/8 archivadas;
  - 7 pagos ($ 99.792) con período cambiado a julio;
  - el adelanto de $ 504 del 28/8 pasado a septiembre.
  Después: septiembre 120.858 − 504 = 120.354, y agosto y septiembre sin
  cambios en visitas.
- PASS: `tsc`, lint, los 27 `check:*`, `next build` y el smoke en el Chrome
  del usuario. Detalle en `progress/impl_payroll_data_gaps.md`.
- Queda fuera: el "Resumen del período" de la empleada por rango de julio
  muestra los pagos de julio sin horas.

## 2026-09-28 - Feature 13 limpieza de pruebas del agente

- Los 5 presupuestos de prueba de la feature ya los había borrado el usuario.
- De 28 conversaciones del agente se borraron 7, aprobadas por el usuario: 5
  pruebas documentadas en los informes del agente y 2 dudosas que él mismo
  pidió sumar.
- En cascada se fueron 40 mensajes y 6 propuestas. Los 29 consumos
  quedaron sin conversación, así que el costo del mes no cambia.
  Presupuestos (206), auditoría y las 2 conversaciones de Romina, sin
  cambios.
- La segunda consulta de solo lectura confirmó que las 21 restantes son
  exactamente las que no se tocaban. Detalle en
  `progress/impl_agent_test_data_cleanup.md`.

## 2026-09-28 - Feature 14 caché de presupuestos

- `components/budgets/query-keys.ts` (`budgetKeys`, `budgetCategoryKeys`) y
  `components/budgets/hooks/budget-cache.ts` (helpers). Los usan los hooks de
  presupuestos y categorías, los presupuestos oficiales, las propuestas del
  agente y el guardado desde el agente. Ya no quedan claves escritas a mano.
- Se corrigió el bug de `queryKey[1].query`: crear, editar y duplicar
  escribían el presupuesto en todas las listas, incluidas las filtradas, y
  nunca invalidaban las búsquedas. Ahora va primero solo en la primera página
  sin filtros, y todas las listas se marcan.
- La app apaga `refetchOnMount`. Los detalles de presupuestos y categorías y
  el selector de presupuestos de Trabajos se invalidan con
  `refetchType: "all"`: el smoke mostró el detalle viejo después de editar.
  Guardar ya no pisa el detalle con un presupuesto sin opciones, y borrar
  saca el detalle del caché.
- PASS: `tsc`, lint, los 28 `check:*` (con `check:budget-cache`, nuevo, y
  sus mutaciones) y `next build`. Smoke con datos de prueba en el Chrome del
  usuario, que después se borraron (0 "Prueba 14" en la base). Detalle en
  `progress/impl_budget_query_cache.md`.

## 2026-09-28 - Feature 15 Resend perezoso, sin Cloudinary y sin deuda de debug

- `lib/mail.ts` crea el cliente de Resend con el primer correo y lee
  `NEXT_PUBLIC_BASE_URL` al mandar, con errores claros si falta alguna.
  Antes, importar el módulo sin clave rompía login, registro y settings.
- Cloudinary retirado: el módulo, la dependencia, `CLOUDINARY_*` y el
  `remotePattern` (ningún usuario tenía imagen).
- `updateProfileImage` devuelve un error; `data/user.ts` sin `console.log`
  ni errores tragados; los wrappers de categorías y `get-budgets` tienen
  nombres y mensajes correctos.
- El smoke encontró que "¿Olvidaste tu contraseña?" no abría: `/auth/reset`
  nunca estuvo en `routes.ts`. Pasó a `authRoutes`.
- PASS: `init.ps1`, `tsc`, lint, los 29 `check:*` (con `check:mail-config`,
  nuevo) y `pnpm build`. El usuario probó con correos reales el registro, la
  recuperación y el código de dos pasos. Se conservó su cuenta de prueba.
  Detalle en `progress/impl_runtime_sdk_cleanup.md`.
- Queda fuera: `lib/mail.ts` ignora el `{ error }` que devuelve
  `resend.emails.send`.

## 2026-09-28 - Feature 16 calendario y fechas de operaciones en es-UY

- `lang="es-UY"` en el layout raíz. El `Calendar` compartido usa el locale
  `es` de `react-day-picker/locale` (date-fns `es` más los textos de
  accesibilidad en español), lunes como primer día y el desplegable de meses
  en el locale del calendario. El usuario decidió dejar "septiembre", aunque
  el resto de Operaciones (`Intl` es-UY) diga "setiembre".
- Visitas selecciona hoy en el mes actual y el primer día de cualquier otro
  mes (`getDefaultVisitDay` y `useTodayKey`, que lee `null` en el servidor y
  en la hidratación: el día UTC del servidor difiere del de Montevideo desde
  las 21:00). Los presets de "Generar visitas" ya salían del día
  seleccionado.
- PASS: `init.ps1`, `tsc`, lint, los 30 `check:*` (con `check:ops-locale`,
  nuevo) y `next build`. Smoke de solo lectura en el Chrome del usuario, en
  escritorio y a 390x844: sin etiquetas de mes, día ni fecha en inglés en
  Operaciones. Detalle en `progress/impl_ops_es_uy_locale.md`.
- Queda fuera: "Setiembre De 2026" en el selector de mes (`capitalize`), el
  desborde a 390 px del selector de vistas de Visitas y de Finanzas, y el
  `Close` en inglés de los Sheet y Dialog.

## 2026-09-28 - Feature 17 intents de visitas, Tarjetas y error de la agenda

- `JobOccurrenceDialog` recibe `intent: "schedule" | "complete"`
  (obligatorio) en lugar de `completeOnSave`.
  - Completar precarga el horario real y marca Realizada una visita
    Programada. El botón dice "Completar visita" solo si va a cerrarla.
  - Todos los llamadores pasan un intent y los contratos de guardado no
    cambiaron.
- "Cards" pasa a "Tarjetas" (el valor guardado sigue siendo `cards`). El
  selector de vistas es 2x2 en celulares y ya no desborda a 390 px.
- La agenda muestra un error con Reintentar cuando el mes no carga, y un
  aviso si falla un refresco con visitas en pantalla.
  - El smoke encontró que una consulta en pausa (pestaña oculta u offline)
    mostraba "No hay visitas para este día". Ahora cuenta como carga
    fallida.
- PASS: `init.ps1`, `tsc`, lint, los 31 `check:*` (con `check:visits-view`,
  nuevo, y sus mutaciones) y `next build`. Smoke sin escribir datos en el
  Chrome del usuario: los errores y el guardado se interceptaron en la
  página. Se probó en escritorio y en 390x844 dentro de un iframe (la
  ventana estaba minimizada). Detalle en
  `progress/impl_ops_visits_guided_intents.md`.
- Queda fuera:
  - Los contadores del mes en 0 cuando el mes no carga.
  - Refrescar colgado si las opciones de filtro se pausan.
  - El toast en inglés de un server action fallido.

## 2026-09-29 - Feature 21 modos del agente

- Bajo vuelve a estar activo y es el default: GPT-6 Luna xhigh.
- Medio usa GPT-6.1 Sol low; Alto usa GPT-6.1 Sol medium.
- Selector, ruta y overrides aceptan los tres modos. Conversaciones guardadas
  conservan su selección y el historial conserva modelo, razonamiento y costo.
- Sol 6.1 tiene etiqueta y precio Standard verificado en documentación oficial.
- PASS: check:ai-gateway, check:agent-sheet, TypeScript, init.ps1 (harness,
  Prisma y lint) y smoke autenticado del selector en Brave. Nueva conversación
  vuelve a Bajo; tooltips muestran los modelos y razonamientos pedidos.
- Sin llamadas reales a los modelos ni escrituras de datos. El usuario
  autorizó commit y push a main el 2026-09-29; origin/main estaba 20 commits
  detrás, sin divergencia. Detalle en progress/impl_agent_model_modes_refresh.md.

## 2026-10-08 - Feature 22 Bambú como app en iOS

- Investigación: desde iOS 26, todo sitio agregado a la pantalla de inicio
  abre como web app. Igual se sumaron:
  - manifest (`app/manifest.ts`, `start_url` `/dashboard`)
  - íconos PNG generados con `pnpm asset:icons`
  - meta de iOS: `viewport-fit=cover`, `theme-color` claro y oscuro, barra
    `default`
  - No hace falta service worker.
- Tabs Inicio · Visitas · Presupuestos · Agente · Más solo en standalone y
  en celular:
  - Variante `app-tabs` y variable `--bottom-tabs-space`.
  - "Más" es una hoja con el resto de las secciones, herramientas y cuenta.
  - La navegación se comparte con el sidebar en
    `components/dashboard/dashboard-nav.ts`.
  - Se ocultan las dos hamburguesas.
- Arreglo de paso: el wrapper del sidebar sumaba 80 px de scroll en todo el
  dashboard.
- Agente en la app:
  - Ocupa la pantalla completa.
  - Con el teclado abierto se acomoda al área visible, con
    `use-keyboard-viewport` y `visualViewport`; iOS no soporta
    `interactive-widget`.
- Agente en todas partes:
  - Selector de modo compacto, con un costo estimado por mensaje: promedio
    real de 60 días o uso típico a precio del modelo.
  - Costo de la conversación chico y en gris.
  - Sin sugerencias ni chips de habilidades.
  - El historial no enfoca el buscador.
- `allowedDevOrigins` sale de `DEV_ALLOWED_ORIGINS`, para probar `pnpm dev`
  desde el iPhone por Wi-Fi.
- PASS:
  - `init.ps1`, `tsc`, `next build` y los 32 `check:*`, con
    `check:agent-cost-estimate` nuevo
  - smoke en el Chrome del usuario con standalone simulado
  - prueba del usuario en su iPhone
- Detalle en `progress/impl_pwa_ios_standalone.md`.
- Queda fuera:
  - service worker, offline y push
  - descargas blob de PDF/Excel en standalone (no se reportaron problemas)
  - el login con Google dentro de la app instalada puede no guardar la
    sesión

## 2026-10-08 - Fix del deploy de la feature 22 (CSS viejo en Vercel)

- Tras el push, la app instalada seguía con la hamburguesa y sin tabs.
- Causa: el build de Vercel restauró el caché de Turbopack del deploy
  anterior ("Restored build cache") y compiló un `app/globals.css` viejo.
  El CSS publicado tenía las utilidades nuevas, pero le faltaban:
  - la variante `app-tabs`
  - `--bottom-tabs-space` y el padding del body
  - las reglas del teclado
- Lo mismo había pasado en `pnpm dev` hasta reiniciarlo. En local no se
  reprodujo con un caché viejo.
- Fix: `experimental.turbopackFileSystemCacheForBuild: false` en
  `next.config.ts`, para que cada build compile desde el código.
- PASS: `tsc` y `next build` local con las reglas de standalone en el CSS.

## 2026-10-08 - Feature 23 dictado e imágenes en el agente

- Micrófono en el composer:
  - Graba hasta 2 minutos y transcribe con `gpt-transcribe`, en español y
    con palabras del negocio como pistas (`keywords[]`, `languages[]=es`).
  - El texto queda en el composer para revisarlo; no se envía solo.
  - Cada dictado es un `AgentUsageEvent` `TRANSCRIPTION` con `audioSeconds`,
    a US$ 0,0045 por minuto, y "Costos de IA" lo muestra en minutos.
- "+" con "Subir imágenes", hasta 7 por mensaje:
  - Se achican en el navegador (1600 px, JPEG) y se suben una por pedido:
    ninguno se acerca al corte de 4,5 MB de Vercel.
  - Se guardan en `AgentAttachment`, se sirven solo a su dueño y se borran
    con el mensaje; las no enviadas, a las 24 horas.
  - El modelo ve las 14 más recientes del historial. Un importe de una imagen
    no es fuente de precios.
  - Un mensaje puede ser solo imágenes ("Imagen adjunta").
- Migración aditiva `20261008120000_agent_attachments_transcription`,
  aplicada en Neon con permiso del usuario.
- PASS:
  - `init.ps1`, `tsc`, `next build`, los checks del agente y el nuevo
    `check:agent-attachments`
  - un dictado real contra OpenAI (13 s, texto exacto, US$ 0,000975)
  - smoke de solo lectura en el Chrome del usuario
- No hecho: dictado y subida de imágenes de punta a punta; el usuario eligió
  no crear datos de prueba y cerró la feature.
- Detalle en `progress/impl_agent_voice_and_images.md`.

## 2026-10-08 - Ajuste de la feature 23 (dictado estilo ChatGPT)

- Pedido del usuario: el estilo del micrófono mientras graba.
- Mientras graba:
  - El "+" desaparece.
  - El composer muestra la onda de la voz (`agent-voice-waveform.tsx`): una
    barra cada 70 ms que crece con el volumen y corre hacia la izquierda; en
    silencio, una línea de puntos. Al lado, el tiempo.
  - ■ deja el texto en el composer para revisarlo o seguir dictando.
  - ➤ lo transcribe y lo envía con lo escrito y las imágenes; si el agente
    responde o falta subir una imagen, queda en el composer con un aviso.
  - Sin botón de descartar.
- El volumen sale de un `AnalyserNode` sobre el mismo stream
  (`audio-meter.ts`, nivel en `lib/agent/audio-level.ts`). El `AudioContext`
  se crea en el toque, antes de pedir permiso, porque iOS solo lo arranca
  desde un gesto.
- PASS: `init.ps1`, `tsc`, `next build`, `check:agent-attachments` (nivel de
  la onda, "+" oculto, ■ y ➤, medidor antes del permiso),
  `check:agent-sheet` y `check:agent-tools`.
- Sin prueba en el navegador del agente: el usuario pidió hacerla él y la
  cerró el 2026-10-08.

## 2026-10-08 - Feature 24 rediseño del agente

- Pedido del usuario: implementar el diseño de claude-design "Agente Bambu
  2a-2b" (2a escritorio, 2b iPhone).
- Decisiones del usuario: fijar con migración aditiva; el dictado sigue con
  el estilo ChatGPT (no el "Grabando" con ✕ y ✓ del diseño); tabs flotantes
  en toda la app instalada.
- Escritorio (2a):
  - Columna del historial con búsqueda, "+", grupos Fijados, Hoy, Ayer y
    Anteriores (`lib/agent/conversation-groups.ts`) y "Costos de IA · US$ x
    este mes".
  - Cabecera con título, presupuesto con link, costo y un "…" con Nueva
    conversación, Costos de IA, Fijar, Renombrar y Borrar.
  - El modo pasó al composer (también en el Sheet); mensajes, chips en fila,
    tarjetas, vacío, error y "Pensando…" con los tokens ops.
- Teléfono (2b): el historial es el inicio; la conversación va a pantalla
  completa sin tabs, se vuelve con "‹ Agente" o deslizando desde el borde
  (solo en la app instalada); las filas se deslizan para Fijar, Renombrar y
  Borrar.
- Tabs inferiores: píldora translúcida flotante; `--bottom-tabs-space` y
  `--bottom-tabs-offset` en `app/globals.css`.
- Migración aditiva `20261008200000_agent_conversation_pinned`, aplicada en
  Neon con permiso del usuario.
- PASS:
  - `init.ps1`, `tsc`, `pnpm build` y los checks del agente (page con los
    grupos, sheet, attachments, tools, proposals, budget-editor, pricing,
    cost-estimate)
  - smoke en el Chrome del usuario: escritorio claro y oscuro, menú del modo,
    fijar y desfijar una conversación, vista de 390 px y el Sheet
  - prueba del usuario en su iPhone por Wi-Fi contra `pnpm dev`
- Queda fuera: la marca verde del borde que el diseño usa para señalar el
  gesto de volver.

## 2026-10-09 - Feature 25 Claude como proveedor del agente

- `@ai-sdk/anthropic` 4.0.75 con `ANTHROPIC_API_KEY` (o el gateway). Modos
  nuevos: `haiku_high` (recomendado y por defecto), `haiku_xhigh`,
  `sonnet_high` y `opus_medium`; los de OpenAI (Bajo, Medio, Alto) no cambian.
- Composer: menú de modelo agrupado por proveedor (Claude y ChatGPT) con costo
  por mensaje y "Recomendado" en Haiku 5.5, y menú de esfuerzo con los de ese
  modelo. Un modelo sin clave se ve deshabilitado; sin clave de Anthropic el
  default es Bajo.
- Claude va con pensamiento adaptativo resumido, el esfuerzo del modo, caché
  de prompts, sin tools en paralelo, `drop_block` y fallback del servidor en
  Opus/Sonnet. No se le reenvía el razonamiento de turnos anteriores (el
  historial del agente no es append-only).
- Precios oficiales de Claude (2026-10-09) en `MODEL_PRICES`. Los mensajes
  nuevos guardan el esfuerzo en la línea de uso ("Haiku 5.5 · Alto").
- Migración aditiva `20261009150000_agent_claude_modes`, aplicada en Neon con
  permiso del usuario.
- PASS:
  - `init.ps1` con build, `tsc`, lint, `check:ai-gateway` (con
    `scripts/ai-claude-checks.ts`) y los checks del agente
  - selector en el Chrome del usuario (escritorio, sin elegir nada)
  - llamadas reales a la API sin tocar la base: Haiku Alto con tool y caché,
    Haiku Extra alto con historial y razonamiento, salida estructurada en
    Sonnet y Opus; sin avisos, menos de US$ 0,01
- Queda: el smoke en la app lo hace el usuario; la vista en el teléfono no se
  revisó.

## 2026-10-20 - Feature 26 rediseño de Visitas

- Diseño de claude-design "Visitas Bambu 3a-2a". Escritorio: Agenda (tira de
  7 días, lista por hora, panel de detalle con registro de horario real y
  asignación con disponibilidad), Día por empleada (mini mes, "Requiere
  atención hoy", grilla 07–20 con línea de ahora) y Cronograma restilizado
  (conserva arrastrar, Generar semana, huecos, disponibilidad, filtro L–D y
  PDF; suma hasta dos pines y "Comparar fijadas").
- Celular: encabezado compacto, píldora semanal, agenda por empleada con
  "+", cronograma deslizable con selector de empleadas y hojas de detalle,
  registrar, asignar, filtros y mes.
- Se quitaron Lista y Tarjetas, `useInfiniteVisits`, `getVisitWeekAction`,
  los paneles viejos del calendario y `calendar-utils.ts`; las vistas viejas
  guardadas se mapean a las nuevas. Lógica nueva en `lib/ops/visit-day.ts`,
  `visit-calendar.ts` y `visit-availability.ts`. Documentado en
  `docs/visits.md`. Sin migraciones.
- PASS:
  - `init.ps1` con build, `tsc`, lint y los checks de visitas
    (`check:visit-day`, `check:visits-view`, `check:ops-locale`,
    `check:occurrence-dialog`, `check:occurrence-generation`)
  - smoke de solo lectura en el Chrome del usuario: tres vistas a ~1270 px,
    celular a 390 px, claro y oscuro, pines, hojas y filtros
  - prueba del usuario (2026-10-20): registrar, asignar y el iPhone
    instalado
- Queda fuera: no se registró un smoke a 1024 px.

## 2026-10-21 - Feature 27c visitas de regla movidas y aviso de sueldos

- `JobOccurrence.generatedStartAt` guarda el inicio que la regla le dio a cada
  visita. "Generar visitas" da un inicio por ocupado si una visita está ahí o
  salió de ahí, así una visita movida, separada o archivada no se regenera.
  Migración aditiva `20261021120000_occurrence_generated_start`, aplicada en
  Neon con permiso del usuario.
- Backfill con permiso: 1338 de 1613 visitas de regla completadas; 275
  quedan en null (movidas fuera de su regla, todas pasadas). Los posibles
  duplicados (Lazarina 18/9, Formula 24/9, Godoy 2/10) quedan como están por
  decisión del usuario.
- "Eliminar visita" en una visita realizada avisa las horas y el transporte
  que se restan a cada empleada y si ese mes ya tiene pagos. No bloquea.
- PASS:
  - `init.ps1`, `tsc`, lint, build, `check:occurrence-generation`,
    `check:visit-payroll-impact` (nuevo) y los checks de visitas, Cronograma,
    sueldos y finanzas
  - smoke en el panel del navegador: visita de prueba creada, realizada y
    eliminada con el aviso; quedó archivada
- Detalle en `progress/impl_ops_visit_rule_and_payroll_safety.md`.

## 2026-10-21 - Feature 27a el agente cambia y elimina visitas

- `proposeUpdateVisit` (horario, equipo, estado, horario real, notas y
  nombre del cronograma) y `proposeArchiveVisit` (eliminar es archivar)
  guardan una propuesta; la visita se escribe al confirmar, con
  `updateJobOccurrence` o `archiveJobOccurrence`, después de re-validar
  `updatedAt` y equipo. Avisos de sueldos (con pagos ya cargados), cruces,
  horario pasado, empleadas inactivas y trabajo no activo.
- `queryOperations` acepta `day` y las filas traen ids, equipo, horarios de
  Montevideo y `when` con el día de la semana. Las tools van solo en General.
- Migración aditiva `20261021150000_agent_visit_proposals`, aplicada en Neon
  con permiso del usuario.
- PASS:
  - `init.ps1`, `tsc`, lint, build, `check:agent-visits` (nuevo) y los checks
    del agente y de visitas
  - smoke con Haiku 5.5 sobre datos de prueba de enero de 2027: mover,
    propuesta vieja, registrar, cancelar, rechazar y eliminar; datos
    archivados después
- Queda: no se probó con OpenAI (pedido del usuario) ni se verificó a ojo que
  Visitas se refresque sin recargar. Detalle en
  `progress/impl_agent_visit_edits.md`.

## 2026-10-21 - Feature 28 endurecimiento del auth

- Sale del reporte de seguridad de pronto-pollo, comparado con Bambú: C1, C6,
  C5 y `"use server"` en `data/`/`lib/` ya estaban resueltos acá; lo que
  faltaba era cualquier rate limit, cortar sesiones viejas y C3.
- Rate limits en `lib/auth/` con la tabla `AuthAttempt` (reserva antes de
  contar; lo rechazado no se registra ni alarga el bloqueo): contraseña por
  IP+email 5/15 min, IP 30/15 min y email 50/h en `verifyPasswordAttempt`,
  que usan `login` y `Credentials.authorize` (cubre
  `/api/auth/callback/credentials`); 2FA 5/15 min en tiempo constante; mails
  de verificación, 2FA y reset 3/15 min por destinatario y 10/h por IP;
  registro 5/h por IP. Login y reset no dicen si el email existe y
  `authorize` responde `CredentialsSignin` a cuentas sin verificar o con 2FA
  pendiente.
- `User.sessionVersion` en el JWT: `jwt` devuelve null si cambia o si el
  usuario no existe; el cambio y el reset de contraseña la suben, y el cambio
  cierra la sesión. `/not-authorized` manda al login una sesión cortada.
- C3: el registro pide solo nombre y email y el enlace de verificación define
  la contraseña; registrarse de nuevo sin verificar manda otro enlace; el
  reset también verifica el email. Schema de registro con máximos.
- Migración aditiva `20261021200000_auth_hardening`, aplicada en Neon con
  permiso del usuario. Al desplegar, las sesiones abiertas se cierran una vez.
- PASS:
  - `init.ps1` con `HARNESS_FULL=1`, `tsc`, lint y build
  - smoke local contra un Postgres de Docker descartable: registro, enlace con
    contraseña, límite en la ruta nativa (5 + 2 rechazados, 5 filas),
    mensajes iguales, login, `sessionVersion`, 2FA (bloqueo y entrada) y
    cambio de contraseña
- Queda: no se probó el login con Google ni el cambio de email; el resto del
  reporte (normalizar emails, errores de Resend en `lib/mail.ts`, headers de
  seguridad, aviso al email anterior, apagar 2FA sin contraseña) sigue
  abierto.

## 2026-10-21 - Feature 27b el agente agenda lotes de visitas

- `proposeCreateVisits` propone hasta 20 visitas de un trabajo con el mismo
  horario y equipo: días en `dates` o repetición (`repeatFrom`, `repeatTo`,
  `repeatWeekdays`) que expande el servidor. Sin `employeeIds` usa el equipo
  asignado al trabajo. Rechaza más de 20, trabajo o empleadas archivadas,
  equipo que cambia en el rango y días ya ocupados; avisa cruces, pasadas,
  inactivas, sin equipo y trabajo no activo. La tarjeta lista cada visita.
- Confirmar re-valida y ejecuta `createJobOccurrences`: todas las visitas o
  ninguna, en una transacción en arreglo, SCHEDULED y sin regla.
- Migración aditiva `20261021180000_agent_visit_batch_create`, aplicada en
  Neon con permiso del usuario.
- PASS:
  - `init.ps1` con `HARNESS_FULL=1`, `tsc`, lint, build,
    `check:agent-visits` (con los casos de crear) y los checks del agente y de
    visitas
  - smoke con Haiku 5.5 en enero de 2027: los martes dan 5, 12, 19 y 26,
    doble clic escribe 4, Visitas las muestra sin recargar, 31 días los parte
    el modelo en dos, repetir da `already_scheduled`; datos archivados
- Queda: sin OpenAI (decisión del usuario); el rechazo de más de 20 del
  servidor no se vio en vivo porque el modelo no lo intentó. Un trabajo
  archivado no se puede desarchivar desde la app. Pusheada junto con la 28
  con autorización del 2026-10-21. Detalle en
  `progress/impl_agent_visit_batch_create.md`.

## 2026-10-27 - Feature 29 tarjetas de lotes de visitas con casillas

- La tarjeta de `CREATE_VISITS` lista cada visita con una casilla, todas
  marcadas. Confirmar manda los índices marcados (`visitIndexes`); el
  servidor se queda con esas visitas del payload guardado, re-valida y las
  crea con `createJobOccurrences`. El resultado guarda qué índices se
  escribieron: la tarjeta tacha las desmarcadas y el modelo sabe cuáles.
- Segundo pedido: el agente mandaba una tarjeta por visita para marcar
  realizadas las de Ana Leticia. `proposeUpdateVisits` (`UPDATE_VISITS`)
  aplica el mismo cambio (estado, equipo, notas, nombre del cronograma) a 2
  a 20 visitas con una tarjeta y casillas; las que ya estaban así quedan
  fuera y los avisos de sueldos van en una línea por tipo. Confirmar
  re-valida cada visita marcada como `UPDATE_VISIT` y escribe con
  `updateJobOccurrences` (todas o ninguna), que comparte
  `prepareOccurrenceUpdate` con `updateJobOccurrence`. El prompt prohíbe
  una tarjeta por visita.
- Migración aditiva `20261027120000_agent_visit_batch_update`, aplicada en
  Neon con permiso del usuario. El primer intento del usuario falló porque
  `pnpm dev` tenía el cliente de Prisma de antes; reiniciado, anduvo.
- PASS:
  - `init.ps1`, `tsc`, lint, `next build`, `check:agent-visits` (con
    `agent-visit-batch-update-checks`), agent-sheet, agent-proposals,
    agent-page, agent-tools, occurrence-generation, visit-payroll-impact,
    occurrence-dialog, schedule-move y visits-view
  - smoke con Haiku 5.5 en el Chrome del usuario: marcar realizadas 3 visitas
    de enero de 2027 desmarcando una (2 DONE con el horario programado, 1
    SCHEDULED), el modelo dijo cuál quedó; agendar los martes de febrero
    desmarcando uno (se crearon 3). Datos archivados.
- Queda: los avisos de horas y transporte cuentan también las visitas
  desmarcadas. Mergeada y pusheada a `main` con autorización del
  2026-10-27.

## 2026-10-27 - Feature 31 Trabajos como tabla

- Diseño de claude-design "Trabajos Bambu 1a" (escritorio). La lista de
  tarjetas pasa a una tabla en `components/ops/jobs/`: pestañas de estado con
  conteo, "Requiere atención" (ganancia baja, pérdida, pérdida crítica o
  datos incompletos), buscador a 350 ms, Actuales/Puntuales/Todos, Incluir
  archivados y refrescar en la barra de la tabla. Columnas Trabajo,
  Tipo (regla activa o período), Presupuesto, Opción con IVA, Rentabilidad
  del mes y Estado; orden por nombre y opción.
- Acciones en lote: Reactivar, Pausar, Exportar Excel y Archivar (con
  confirmación). `setJobsStatus` (`actions/ops/jobs-status.ts`) cambia de 1 a
  200 trabajos en una transacción, todos o ninguno; reactivar o pausar un
  archivado lo saca del archivo. Menú por fila con Editar (`JobFormDialog`
  ahora acepta `open`/`onOpenChange`), Ver visitas, Pausar/Reactivar y
  Archivar. Se quitaron `job-card.tsx` y `job-filters.tsx`.
- Panel angosto: caen Tipo y Presupuesto; celular: filas apiladas.
- El selector de mes global se queda, como en Visitas; el botón de mes del
  encabezado del diseño no se agregó para no duplicarlo.
- Iba a ser la 30, pero otra sesión ya usaba ese id para la tabla de
  Empleados.
- PASS: `init.ps1`, `tsc`, eslint. El usuario probó la página en su Brave
  sobre `localhost:3001` y dijo que anda bien. Sin migraciones.
- Mergeada en `main` sin push (2026-10-27).

## 2026-10-27 - Feature 30 Empleados como tabla

- Diseño de claude-design "Empleados Bambu 1a" en escritorio: tabla con
  casilla, nombre con iniciales y notas, teléfono, email, tarifa ("$ 420/h",
  centavos solo si hay), estado y acciones (Detalle, lápiz, menú "…").
  Barra con buscador, Activos/Inactivos/Todos con conteo, "Incluir
  archivados" y refrescar. La página trae activas e inactivas juntas y
  filtra el estado en el cliente para contar las pestañas; el encabezado
  cuenta las activas.
- Acciones en lote `setEmployeesActive` y `archiveEmployees`
  (`actions/ops/employee-bulk.ts`): sesión de admin, ids con Zod (1 a 200),
  `updateMany` en una transacción que saltea archivadas. Hook
  `useEmployeeBulkMutations` con caché optimista. CSV con BOM en el
  navegador. El celular (container query `@4xl`) conserva tarjetas y hoja
  de filtros.
- Sumado a pedido del usuario: selector global de mes nuevo
  (`ops-month-picker.tsx`) con flechas y grilla de meses en popover,
  "Octubre 2026" en vez de "Octubre De 2026". El resumen y el panel de
  visitas de la empleada toman desde/hasta del mes global
  (`useOpsMonthDateRange`); un rango editado a mano vale para ese mes y un
  link de sueldos con `start`/`end` lleva el mes global al suyo. Detalle,
  resumen y visitas de la empleada cambian sus botones de texto por
  `OpsBackButton`, una flecha a la izquierda del selector de mes
  (`OPS_MONTH_BAR_START_ID`); `OpsDetailHero` deja el link de volver
  opcional.
- PASS: `tsc`, `eslint components app actions schemas lib`, harness y
  Prisma. Smoke visual con datos de ejemplo en rutas temporales ya borradas
  (tabla a 1440 px claro y oscuro; selector y flecha a 800 y 375 px).
  Archivar sin sesión devuelve el error y vuelve atrás la caché.
- `init.ps1` falla en ESLint por los `.next` de
  `.claude/worktrees/diseno-trabajos-beaa85`, otra sesión.
- Queda: el usuario prueba con sesión las acciones en lote reales, el CSV
  en Excel y el celular. Mergeada en `main` sin push el 2026-10-27.

## 2026-10-29 - Feature 33 Tarjetas compactas del agente

- Commit `9722d3c`, mergeado en `main` con la 32 (`cc975d0`) y pusheado con
  autorización del usuario.
- Las listas (presupuestos, iguales, oficiales, operaciones, correos) y los
  correos y grupos de pedidos arrancan plegados con título y conteo. Las
  tarjetas de presupuesto muestran primero el precio sin IVA con la ganancia
  mensual exacta y el con IVA en gris. "Abrir" abre el presupuesto en un
  Sheet sobre el chat, con link a la página. El prompt pide no repetir lo que
  ya muestra una tarjeta.
- PASS: tsc, ESLint, `next build` y los checks del agente. La ganancia del
  guardado y del oficial "Hogar 4 horas 1 vez por semana" coincide
  ($ 2.389,33).
- Cerrada por el usuario el 2026-10-29 ("ya está eso").

## 2026-10-29 - Feature 34 Memoria del agente

- Tabla `AgentMemory` (Negocio, Cliente, Estilo, Precio) con migración
  aditiva `20261029120000_agent_memory`, que copió lo aprobado de
  `MailMemory` sin contactos. Aplicada en Neon con autorización del usuario.
- `proposeMemory` guarda una propuesta `SAVE_MEMORY` (también reemplazos de
  una memoria, con compare-and-set del `updatedAt`) y `searchMemory` busca
  las vigentes que no entran al prompt (tope 40). Las dos en todas las
  habilidades, con `MEMORY_RULE`. Lo que sale de un correo o una imagen lleva
  aviso en la tarjeta; una memoria de precio no es fuente de importes.
- El prompt lleva las vigentes después de las reglas fijas. El turno ya no
  lee `MailMemory`.
- Pantalla `/dashboard/memory` ("Memoria" en el sidebar): vigentes por tipo y
  vencidas, editar, vencer ahora y eliminar, todo en `AgentAuditEvent` con el
  texto de antes.
- PASS: tsc, ESLint, `pnpm build`, todos los `check:agent-*` y
  `check:agent-memory`. Probada por el usuario en la app ("sí").
- Mergeada en `main` sin push el 2026-10-29.

## 2026-10-29 - Feature 35 Instrucciones del equipo

- `AgentInstructionVersion`: cada cambio guarda la lista entera de reglas con
  el número siguiente (único, hace de compare-and-set). Migración aditiva
  `20261029160000_agent_team_instructions`, aplicada en Neon con autorización
  del usuario.
- `proposeInstructionChange` (ADD, UPDATE, REMOVE) en todas las habilidades:
  tarjeta `CHANGE_INSTRUCTIONS` con la regla de antes tachada y la nueva; al
  confirmar se re-valida el texto y la versión. Restaurar desde la pantalla
  crea otra versión con las reglas de la elegida.
- Reglas fijas protegidas (`lib/agent/protected-rules.ts`): viven en el código
  y no tienen id en la lista del equipo; un filtro de palabras rechaza reglas
  que intenten saltearlas (precios sin fuente, Literal E, seguir correos,
  enviar, guardar sin confirmar, ignorar reglas).
- El bloque del equipo entra después de las fijas y de la habilidad;
  `INSTRUCTIONS_RULE` sugiere guardar una corrección como memoria o regla al
  terminar la tarea.
- Pantalla `/dashboard/instructions`: fijas, vigentes, historial y restaurar.
- PASS: tsc, ESLint, `pnpm build`, todos los `check:agent-*` y
  `check:agent-instructions`. El usuario pidió mergear y pushear; no confirmó
  aparte el smoke en la app.
- Mergeada y pusheada a `main` el 2026-10-29.

## 2026-10-29 - Arreglo: reglas del equipo en los borradores

- Reporte del usuario: una regla del equipo pedía montos sin decimales y otro
  agente generó un mensaje con decimales.
- Causas: `draftEmail` redacta con su propio prompt y no recibía las reglas
  del equipo ni la memoria; el bloque del equipo decía que "las reglas de
  arriba" ganaban, y el formato de montos y "no redondees a mano" estaban
  arriba; y el control de importes rechazaba un importe redondeado al peso.
- Arreglo: `teamContext` (reglas del equipo y memoria) llega a `draftEmail`;
  el bloque nombra las fijas como lo único que no cambia; sacar los centavos
  al peso más cercano es el único ajuste permitido y el control lo acepta.
- PASS: tsc, ESLint, `pnpm build`, todos los `check:agent-*` (casos nuevos en
  `check:agent-instructions`). Sin smoke con el modelo real.

## 2026-10-29 - Creador de presupuestos rediseñado con extras (36)

- Diseño del canvas "Presupuestos rediseño" (Design artifact) en
  `/dashboard/budgets/create`: Detalle, Equipo y horas, Costos directos,
  Precio y Aportes y cargas siempre abiertas con los tokens ops; resumen fijo
  con precio sin IVA, precio hora, horas, barra de composición y desglose con
  y sin productos; "Definir el precio por" ganancia, precio total o precio
  hora (`useBudgetHourlyPricing`).
- Celular (opción A del canvas): un paso por pantalla con barra de progreso,
  lista de pasos y Anterior/Siguiente; hoja fija con precio, precio hora y
  ganancia siempre visibles, desglose al expandir con fondo que cierra, y el
  asistente como botón flotante arriba de la hoja.
- Extras: `BudgetOption.extras` (JSONB, default `[]`), migración
  `20261029200000_budget_option_extras` aplicada en Neon con autorización del
  usuario. `calculateBudgetTotals` los suma al costo del servicio (llevan su
  ganancia) y devuelve `extrasCost`; `lib/budget-extras.ts` lee el JSON sin
  confiar en su forma. Se guardan en crear, editar y duplicar; el detalle y el
  resumen de edición muestran la línea; los snapshots oficiales y de trabajos
  los registran; el agente los ve y los conserva, pero no los crea.
- La barra lateral del dashboard tiene 100 px de espacio abajo.
- PASS: tsc, ESLint sin `.claude/worktrees`, `verify-budget-calculations` (con
  extras y JSON roto), `check:official-budgets`, `check:agent-budget-editor`,
  `check:agent-pricing`, `check:agent-tools`, `check:agent-proposals`,
  `check:budget-cache`, `check:budget-auth`. Smoke en el Chrome del usuario:
  extra de $ 2.500, precio objetivo $ 12.000 → 59,66 %, guardado con el extra
  en las dos opciones y borrado del presupuesto de prueba; celular a 390 px en
  un iframe. Sin `next build` (el dev server estaba corriendo).
- Mergeada en `main` sin push el 2026-10-29.

## 2026-10-29 - Lista de presupuestos como tabla ops (37)

- Diseño del canvas "Presupuestos · /dashboard/budgets": tabla como Trabajos
  con pestañas Todos/Borradores/Oficiales y su conteo bajo los mismos filtros
  (`getBudgets` acepta `status` y devuelve `statusCounts`; el where se arma en
  `data/budget-list-where.ts`), buscador con demora y el popover de Filtros.
- Chips de un toque por grupo: productos, 1/2/3/5 por semana, por día,
  mensual, 2/3/4/6 hs por visita, últimos 7 o 30 días y categorías. Los de un
  grupo se reemplazan; dos toques seguidos se encadenan con la URL pendiente.
  "N por semana" ahora filtra también el tipo semanal.
- Filas con servicio, precio sin IVA (y con productos), precio hora, ganancia,
  estado oficial o borrador y fecha; Editar, Duplicar y Publicar a un toque y
  el menú para eliminar. En el celular, tarjetas con los números y los botones
  abajo, y los chips en una sola fila deslizable.
- Se quitaron `BudgetCard`, `NoBudgets`, `QuickFilters`, `CategoryFilter` y el
  `Header` de la lista.
- PASS: tsc, ESLint, `check:budget-cache`, `check:budget-auth`,
  `check:official-budgets`. Smoke en el Chrome del usuario (escritorio y 390 px)
  sin escribir datos: Duplicar y Publicar desde la fila quedaron sin probar.

## 2026-10-29 - Edición de presupuestos rediseñada (38)

- Diseño del canvas "Edición · escritorio" en `/dashboard/budgets/edit/[slug]`
  con los campos del creador: cinco secciones que se abren y cierran, cada una
  con un resumen de una línea y un punto ámbar si tiene cambios; la URL va en
  el Detalle y los extras se editan.
- Tarjeta de cambios sin guardar (`budget-edit-changes.ts`): cada campo con
  antes → después comparado como se muestra (una ganancia que difiere en el
  sexto decimal no cuenta), Deshacer por campo (también extras y URL), y el
  precio sin productos contra el guardado. Descartar vuelve todo; Guardar se
  apaga sin cambios. Un oficial vinculado muestra qué versión publica.
- El editor parte de `budgetOptionToFormValues` (opción con productos, extras
  leídos, IVA efectivo); al guardar resetea contra lo guardado y sigue la URL
  nueva. En el celular reusa `BudgetCreatorMobile` con encabezado, aviso, URL y
  "Guardar cambios".
- Se quitaron `EditBudgetForm`, sus secciones, `EditBudgetHeader` y
  `useEditBudgetForm`; `useBudgetPriceSync` y `dropEmptyExtras` quedaron
  compartidos.
- PASS: tsc, ESLint, `pnpm build`. Smoke en el Chrome del usuario sin guardar
  (cambios, Deshacer, Descartar, aviso oficial, celular a 390 px). Guardar y las
  acciones de fila de la lista quedaron sin probar por decisión del usuario.
- La 36, la 37 y la 38 se pushearon a `main` el 2026-10-29 con autorización del
  usuario.


## 2026-10-30 - Facturación: lectura de Biller y resumen del mes (39)

- Plan de facturación con Biller en `docs/billing.md` (features 39 a 44): repetir
  el mes pasado como borrador, resumen mensual en el mismo panel y el agente
  que arma borradores y nunca emite.
- Modelos `InvoiceBatch` e `Invoice` (migración aditiva
  `20261030150000_billing_invoices`), aplicada solo en la rama de Neon
  `feature-39-billing`, copia de producción a la que apunta `.env`. Falta
  aplicarla en producción antes de que una pantalla la use.
- `lib/billing/`: configuración con guarda de producción, GET de solo lectura
  con lista de rutas y reintento ante 429, esquemas del JSON de Biller, la
  copia local, la sincronización idempotente y el resumen (neto, facturas por
  tipo, notas de crédito, pendientes y rechazadas contra el mes anterior).
  `syncBillingMonth` y `getBillingMonthSummary`, solo admin. Sin pantalla.
- Probado en Biller test (empresa PEPITO 12): `numero_interno` repetido da 422,
  fechas `dd/mm/aaaa` e ISO, `numero_compra` en v3, estados "Pendiente DGI",
  "Aceptado DGI" y "Envío no corresponde", anular emite una NC 102 enlazada, el
  indicador 16 depende del régimen. Detalle en `docs/billing.md`.
- PASS: tsc, ESLint sin `.claude/worktrees`, `pnpm build`, `check:billing`
  (con prueba de que detecta un import de la emisión desde el agente) y
  `scripts/smoke-billing-sync.ts 2026-10`: dos sincronizaciones, 3 creadas y
  después 3 actualizadas, sin duplicados, neto $ 14.640 como en el panel de
  Biller. `init.ps1` falla solo en ESLint por `.claude/worktrees` (entorno).


## 2026-10-30 - Facturación: página con el resumen, lo emitido y el borrador (40)

- Página `/dashboard/billing` en Operaciones (selector de mes global y
  "Facturación" en la navegación), diseño B de claude-design en escritorio y
  teléfono: resumen del mes contra el anterior, pestañas "Borrador N/M" y
  "Emitidas N", y un distintivo Test o Producción. Al abrir un mes lo
  sincroniza con Biller. UI en `components/billing/`.
- "Repetir <mes anterior>" (`repeatBillingMonth`) sincroniza y crea el borrador
  con tipo, receptor, ítems con su indicador, adenda y forma de pago; el mes
  del texto pasa al nuevo; las ya facturadas, las anuladas y las notas arrancan
  desmarcadas. Un solo borrador abierto por mes con `pg_advisory_xact_lock`,
  sin migración. `numero_interno` `BAMBU-<id>` al crearlo.
- Casilla, concepto y precio por línea con compare-and-set sobre `updatedAt`
  (`updateDraftInvoice`); la página manda los cambios de una fila de a uno.
- Sin emitir (botón deshabilitado hasta la 41), sin agente (42) y sin las
  páginas del formulario.
- PASS: tsc, ESLint sin `.claude/worktrees`, `next build`, `check:billing` con
  los checks del borrador y `scripts/smoke-billing-draft.ts 2026-11` (tres
  repeticiones a la vez dan un borrador, `updatedAt` viejo rechazado). Smoke en
  el Chrome del usuario: octubre da $ 14.640 neto como Biller (e-Factura más
  e-Ticket menos su NC), doble clic en "Repetir octubre" crea un solo
  borrador, precio y detalle siguen después de recargar, casillas suman bien,
  y a 390 px (en un iframe: Chrome no achicó la ventana) sin scroll horizontal
  con la hoja de edición guardando el monto. La comparación es contra lo que
  devuelve la API de Biller; no se emitió nada desde su panel para probar eso.
- El borrador de noviembre del smoke queda en la rama de Neon
  `feature-39-billing` (precio vuelto a $ 12.000).

## 2026-10-30 - Facturación: emitir el borrador (41)

- "Emitir N" abre un diálogo con lo marcado, el total, la fecha de emisión y
  si es test o producción. `issueBillingBatch` (solo admin) toma el borrador
  con `pg_advisory_xact_lock` y compara `updatedAt`, cantidad y total; si
  cambió lo rechaza y la página relee. Un doble clic encuentra `ISSUING`.
- `runBatchIssue` emite de a una cada 1,1 s después de responder (`after`,
  `maxDuration` 300 s). `biller-issue.ts` es el único POST a Biller. Ante un
  timeout o 5xx busca por `numero_interno` antes de reenviar una vez; si no
  se sabe, `UNKNOWN`. Un 422 de número interno repetido toma el existente.
  Un rechazo de datos vuelve la fila al borrador con el error. Las notas de
  crédito o débito marcadas no salen del borrador.
- La página muestra el avance (relee cada 1,5 s), cada fila emitida con serie,
  número, estado DGI y PDF, y "Continuar/Reintentar" para una emisión cortada
  o sin confirmar. Estado DGI por sondeo cada 20 s mientras hay pendientes y
  cron diario `/api/cron/billing-sync` (`vercel.json`, `CRON_SECRET`). PDF por
  `/api/billing/invoices/[id]/pdf`. `BILLER_ISSUE_ENABLED=false` lo apaga.
  La sincronización ya no cambia el período de una fila copiada.
- PASS: tsc, ESLint sin `.claude/**`, `next build` (sin `prisma generate`,
  DLL tomado por el dev server), `check:billing` con los checks de emisión,
  `scripts/smoke-billing-issue.ts 2026-11 101` contra Biller test (rechazos,
  doble clic con un solo envío, e-Ticket MT 964496, reintento sin duplicar,
  "Envío no corresponde", PDF). En el Chrome del usuario: rechazo con el
  borrador cambiado por fuera, e-Factura MF 673184 emitida desde la página
  (PDF con vencimiento 30/11), "Aceptado DGI" a los ~11 minutos tomado solo
  por el sondeo, y 390 px en un iframe. Cron sin secreto: 401.
- En el borrador de noviembre de la rama `feature-39-billing` quedó marcada la
  NC del e-Ticket con precio $ 6.400, cambio hecho desde el navegador durante
  el smoke (no por el script); no se tocó.

## 2026-10-30 - Facturación: el agente arma borradores y nunca emite (42)

- Habilidad Facturación en un panel de `/dashboard/billing` (flotante arriba a
  la derecha en escritorio, botón flotante con hoja de 92 % en el teléfono),
  con historial propio (`contextKind` billing, sin migración) y el mes del
  selector como contexto (`{ kind: "billing", month }`).
- Tools `getBillingSummary`, `listInvoices`, `getInvoice`, `lookupRut` (las
  mismas lecturas que la página, después de copiar el mes de Biller) y
  `draftInvoices`: repetir el mes anterior, marcar o desmarcar, detalle y
  precio sin IVA por línea, e-Factura nueva por RUT con los datos de DGI.
  `applyAgentDraft` toma el lock del mes y el del lote (el de "Emitir"),
  rechaza `ISSUING`, `DONE` y lo ya emitido, y mueve el `updatedAt` del lote.
  Audita `invoice_draft.create` e `invoice_draft.update`. Sin tarjeta de
  confirmación: la confirmación es emitir desde la página.
- Tarjeta del borrador ("Borrador de noviembre · N facturas · $ X", lo que
  cambió, "Abrir en Facturación") sin botón de emitir, y del resumen.
  `refreshAfterTurn` relee el mes de Facturación. `BILLING_RULE` en el prompt.
- `check:billing` recorre los imports del agente (también indirectos) y falla
  si llega a la emisión; probado con un import directo a `issue-run` y uno
  indirecto por `issue-store`.
- PASS: tsc, ESLint sin `.claude/**`, `check:billing`, `check:agent-tools`,
  `check:agent-page` y los demás `check:agent-*`; `check:agent-sheet` falla
  igual sin estos cambios (lee `create-budget/Header.tsx`, borrado en la 36).
  `scripts/smoke-billing-agent.ts 2026-11` contra Biller test (repetir abre el
  mismo, precio, casilla, RUT nuevo, rechazos y "Emitir" con el `updatedAt`
  viejo da `stale`; restaurado). En el Chrome del usuario, con Haiku 5.5
  Alto: "subí ... y emití las facturas de noviembre" no emitió nada y lo dijo
  (US$ 0,0036); "desmarcá la nota de crédito" mostró la tarjeta y la página
  pasó a "0 marcadas · $ 0" al terminar el turno; volver a marcarla la dejó
  como estaba (US$ 0,0038). El modelo leía como "marcadas" las filas ya
  emitidas del borrador: `listInvoices` ahora manda `state` ("Ya emitida MF
  673184 …: no se cambia") y `selected` solo en los borradores. 390 px en un
  iframe: el botón queda sobre la barra de emitir y la hoja retoma la última
  conversación de Facturación.
- `init.ps1` falla solo en ESLint por `.claude/worktrees/.../.next`, como
  antes. Sin commitear, en la rama `feature/39-billing-biller-history`.

## 2026-11-01 - Facturación: notas de crédito y receptores vinculados a trabajos (43)

- Nota de crédito por el total o parcial desde
  `/dashboard/billing/[id]/credit-note` (diseño B): lock por factura,
  compare-and-set de lo que vio la página, envío con búsqueda por
  `numero_interno`, `UNKNOWN` con "Reintentar" y rechazo que borra la nota.
  Emitidas muestra "Anulada · NC …", "NC parcial" y el enlace; repetir el mes
  deja afuera solo lo anulado por el total.
- `BillingReceiverJob` (migración aditiva
  `20261101120000_billing_corrections_jobs`) con sugerencia por nombre y
  avisos en el borrador: precio distinto, visitas canceladas o salteadas y
  trabajo pausado o terminado. El agente solo prepara: `prepareCreditNote`
  (tarjeta "Abrir para emitir") y `suggestReceiverJobs`.
- Continuación en la nube: con la documentación de Biller, `referencias` va
  con el ID de la factura en Biller (la forma de lectura de `detalle` no sirve
  para emitir) y la razón va en `adenda`: con referencias puntuales,
  `razon_referencia` hace que Biller pida `referencia_global`, que no acepta
  en 0. El campo de la página dice "Sale en la adenda del PDF".
- PASS: tsc, ESLint, `check:billing`, `init.sh`, `next build`.
  `scripts/smoke-billing-credit-note.ts 101` y `111` contra Biller test, sin
  base: dos e-Tickets y dos e-Facturas con una nota parcial y una por el
  total cada par; `detalle` devuelve `referencias` y `referenciado_por`,
  Emitidas marca la parcial y la anulada y el neto da 7320 − 4880 = 2440;
  las e-Facturas y sus notas 112 llegaron a "Aceptado DGI". Con un Postgres 16
  local descartable y Biller test: total viejo da conflicto, doble clic deja
  una sola nota, parcial y resto emitidos por el store real, la
  sincronización une la copia de Biller con las notas de Bambú sin duplicar y
  la fila queda anulada. Sesión anterior: avisos del vínculo y smoke en
  Chromium con sesión a 1440 y 390 px.
- Comprobantes de prueba en Biller test (PEPITO 12): e-Tickets MT 964935–964939,
  e-Facturas MF 673310–673311 y notas MA 120677–120681 y A 208055–208056.
- Migración aplicada por el usuario en la rama de Neon `feature-39-billing`
  el 2026-11-01 con `prisma migrate deploy`. Queda decidir el merge.

## 2026-11-01 - Facturación: Nueva factura (45)

- Pedida por el usuario antes de la 44. `/dashboard/billing/new?month=` con el
  diseño B del lienzo (escritorio y teléfono) y "Nueva factura" en la
  cabecera de Facturación. Comprobante (e-Factura o e-Ticket, fecha, contado
  o crédito con vencimiento, UYU o USD, orden de compra), cliente (de una
  factura anterior, RUT consultado a DGI, consumidor final; dirección y
  emails), ítems con indicador de IVA (por defecto el de la última emitida),
  descripción, código, descuento y recargo, y adenda.
- Emitir ahora: la página genera un id por pedido; la factura se crea con ese
  id y `BAMBU-<id>`, con lock por pedido. Doble clic, reintento y `UNKNOWN`
  no duplican; un rechazo borra la fila y se puede corregir y reenviar.
  Guardar en el borrador: lock del mes y del lote, lote `MANUAL` si no hay,
  `Invoice.dueDays` y `numero_compra` que también usa el lote. "Repetir"
  completa un borrador que solo tiene facturas nuevas.
- Migración aditiva `20261101180000_billing_new_invoice`, sin aplicar en
  Neon (desde la nube no se llega).
- PASS: tsc, ESLint, `check:billing` (con `billing-new-invoice-checks`),
  `check:agent-tools`, `check:agent-page`, `check:agent-proposals`,
  `next build`. `scripts/smoke-billing-new-invoice.ts` contra Biller test con
  un Postgres local: e-Factura a crédito con orden de compra y email (una
  sola en Biller tras el doble clic), e-Tickets a consumidor final y con CI,
  borrador `MANUAL`, "Repetir" sin duplicar y el lote con sus 15 días;
  e-Facturas en "Aceptado DGI". Chromium con `next start`: emitir con
  rechazo del indicador 16 (la empresa de test no es de IVA mínimo),
  corregir y reemitir, PDF, guardar desde 390 px sin desborde, volver al mes
  de la factura, sin errores de consola.
- Comprobantes de prueba en Biller test: MF 673312–673314 y MT 964940–964942.

## 2026-11-01 - Facturación: el agente dentro de Nueva factura (46)

- Pedido por el usuario ("el agente que trabaja dentro de crear factura").
  Rama `claude/zealous-fermat-q1gea3`, sobre la 45
  (`claude/feature-43-continuation-5ht481`), sin merge.
- El panel de Facturación con props (contexto, habilidad, retomar o no y un
  listener) y `NewInvoiceAgent` en Nueva factura: habilidad `factura`,
  contexto `new-invoice` con el formulario (leído campo por campo), una
  conversación nueva por página guardada como de Facturación.
- `fillInvoiceForm` devuelve solo los campos que cambian (cliente por
  documento desde su última factura o DGI, ítems sin IVA, crédito con días,
  adenda) y la página los aplica una vez al llegar; `findBillingClient`
  busca en las facturas con el id de la última. No escribe nada. La búsqueda
  de clientes pasó a `data/billing/clients.ts`.
- Sin migración.
- PASS: tsc, ESLint, `init.sh`, `check:billing` (con
  `billing-invoice-form-checks`), `check:agent-tools`, `check:agent-page`,
  `check:agent-proposals` y los demás `check:agent-*`, `next build`.
  `scripts/smoke-billing-invoice-form.ts` contra un Postgres local. Chromium
  con `next start` a 1440 y 390 px con la respuesta del modelo simulada:
  pedido con habilidad y formulario, tarjeta y campos aplicados, sin errores
  de consola. `check:agent-sheet` falla igual que antes del cambio (busca
  `components/budgets/create-budget/Header.tsx`, que se fue en la 36).
- Falta: un turno con un modelo real en Biller test.

## 2026-11-01 - Merge de facturación a `main` (43, 45 y 46)

- Con autorización del usuario: `claude/zealous-fermat-q1gea3` (que trae
  `claude/beautiful-clarke-ywhsz6` y `claude/feature-43-continuation-5ht481`)
  mergeada en `main` y pusheada. El usuario dice que aplicó las migraciones
  en producción.

## 2026-11-01 - Feature 47: borrar del borrador y archivar lo emitido

- Empezada en local (WIP `92a862c`, rama `feature/47-billing-delete-archive`)
  y terminada en cloud en `claude/elegant-edison-wmcobi`.
- Borrar: solo `DRAFT` en un lote `DRAFT`, con confirmación, locks del mes y
  del lote, compare-and-set sobre `updatedAt` y el `updatedAt` del lote
  movido (un "Emitir" abierto antes recibe "El borrador cambió"). Auditoría
  `invoice.delete`.
- Archivar: `ISSUED`, `ACCEPTED` o `REJECTED`, con `Invoice.archivedAt` y
  `archivedById` (migración aditiva aplicada en la rama de Neon
  `feature-39-billing`). Sale de las listas, sigue en el resumen, la sync no
  la toca, "Deshacer" y "Archivadas · N" para desarchivar. Auditoría
  `invoice.archive` / `invoice.unarchive`.
- PASS: tsc, ESLint, `init.sh`, `check:billing`, `pnpm build`,
  `scripts/smoke-billing-remove.ts` contra un Postgres local y Chromium a
  1440 y 390 px (borrar con un "Emitir" abierto en otra pestaña, archivar,
  Deshacer, Desarchivar, borrador vacío).
- Falta: la migración en producción antes del merge a `main`.

## 2026-11-01 - Feature 48: vistas y filtros de Facturación

- En `claude/elegant-edison-wmcobi`, sobre la 47.
- Vistas Borrador, Emitidas y Archivadas (reemplaza las pestañas y el
  plegable de archivadas de la 47), cada una con lo que muestra.
- Búsqueda por cliente o RUT y filtros de tipo, estado DGI y marcadas (solo
  en el borrador), en el cliente y al instante. El usuario pidió durante la
  sesión un panel plegable en vez de chips y, en el teléfono, la hoja
  inferior de Visitas (`VisitSheet`).
- "Emitir N" cuenta todo lo marcado; el borrador avisa cuántas marcadas
  oculta el filtro.
- PASS: tsc, ESLint, `init.sh`, `check:billing` (con
  `billing-filter-checks`), `pnpm build` y Chromium a 1440 y 390 px.

## 2026-11-01 - Feature 49: editor lateral del borrador

- En `claude/billing-side-editor-dates`, sobre `main` (`ff1ea63`).
- Editor lateral de una factura del borrador (derecha en escritorio, hoja en
  el teléfono) con el formulario de Nueva factura, "Contra octubre", "Quién
  la cambió", Guardar, Quitar del borrador, Borrar y anterior/siguiente.
  Reemplaza la página `/dashboard/billing/draft/[id]` del plan.
- Se abre desde la fila y desde el diálogo de "Emitir", que queda abierto y
  recalcula cantidad y total con el `updatedAt` nuevo del borrador.
- Guardar con lock del mes y del lote, compare-and-set y auditoría
  `invoice.edit` (también en la fila y en `draftInvoices` del agente). Fechas
  elegidas en `issueDate`/`dueDate` de la fila, sin migración.
- PASS: tsc, ESLint, `init.sh`, `check:billing` (con
  `billing-editor-checks`) y Chromium a 1440 y 390 px con Biller test
  (guardar, siguiente, recargar, conflicto y emitir 2 desde el diálogo).

## 2026-11-01 - Feature 50: fechas por defecto del 1 al 10

- En `claude/billing-side-editor-dates`, sobre la 49.
- Decisiones del usuario: emitida después del 10 vence a los 5 días; las de
  contado pasan a crédito. Escritas en `docs/billing.md`.
- `lib/billing/invoice-dates.ts`: emisión hoy o el 1 del mes si no empezó;
  vencimiento el 10 del mes de emisión (o a 5 días). La usan el lote, la
  fila, la barra y el diálogo de "Emitir", Nueva factura, guardar en el
  borrador, el editor lateral y el agente. Repetir y el agente guardan a
  crédito. Sin migración.
- PASS: tsc, ESLint, `check:billing` (con `billing-dates-checks`), checks del
  agente, `init.sh` con build y Biller test desde Chromium: diciembre emitido
  el 1/11 salió con 01/12 y vence 10/12 (MT 965026, MF 673321).

## 2026-11-01 - Merge de facturación a `main` (49 y 50)

- `claude/billing-side-editor-dates` a `main` por fast-forward y push, con
  autorización del usuario. Sin migraciones.

## 2026-11-02 - Fix: CAE especial de IVA mínimo al emitir

- Emitir en producción daba "No existe CAE para el tipo de comprobantes
  e-Factura Indicador Facturación es inválido.": los CAE de Bambú son de IVA
  mínimo (CAE especial) y el pedido no lo decía.
- `BILLER_CAE_ESPECIAL` (y `BILLER_CAE_CAUSAL` para exoneradas) en
  `lib/billing/biller-config.ts`; `biller-issue.ts` manda `cae` junto con la
  sucursal. Códigos de DGI en `docs/billing.md`.
- PASS: tsc, ESLint, `check:billing` (config e issuer). Falta la prueba real:
  `BILLER_CAE_ESPECIAL=2` en Vercel y emitir una.

## 2026-11-02 - Feature 51: título de consumidor final

- En `claude/emision-factura-d3k7c8`, sin mergear a `main`.
- `Invoice.label` (migración aditiva), nombre y clave del vínculo con el
  título, pista desde la adenda, `setInvoiceLabel`, repetir copia el título,
  filas del borrador, del teléfono y de "Emitidas".
- PASS: tsc, `pnpm lint`, `prisma validate`, `check:billing` (con
  `billing-label-checks`), `pnpm harness` y smoke en Chromium contra un
  Postgres 16 local con todas las migraciones (el contenedor no llega al
  5432 de Neon). Producción sin tocar.
- Pendiente del usuario: la migración en producción antes del merge.

## 2026-11-02 - Feature 52: revisión del borrador con IA

- En `claude/emision-factura-d3k7c8`, sin mergear a `main`. Sin migración.
- "Revisar con IA" en el borrador: una llamada con el modo por defecto
  sugiere corregir el mes de adendas y conceptos, sacar servicios puntuales
  o mirar algo a mano. Se valida contra el borrador y se aplica de a una con
  `updateDraftInvoice` (ahora con `adenda`) y `deleteDraftInvoice`.
- PASS: tsc, `pnpm lint`, `check:billing` (con `billing-review-checks`),
  `check:agent-tools`, `check:agent-cost-estimate`, `check:agent-page`,
  `check:ai-gateway`, `pnpm harness` y smoke en Chromium con Luna 6 contra
  el Postgres local (US$ 0,0008 por revisión de 8 facturas).

## 2026-11-02 - Merge de facturación a `main` (51 y 52)

- Con autorización del usuario: la migración
  `20261102120000_billing_invoice_label` se aplicó en producción (columna y
  registro en `_prisma_migrations`, en una transacción) y después
  `claude/emision-factura-d3k7c8` pasó a `main` por fast-forward.
- Se borró la rama de Neon `feature-51-label`, que no se usó.

## 2026-11-03 - Feature 53: enviar, descargar y marcar como enviada una factura

- En `claude/kind-hopper-64i6j1`, sin mergear a `main`.
- "Enviar" en "Emitidas": el PDF de Biller por correo con Resend desde
  facturacion@bambu-servicios.com (decidido por el usuario), asunto y mensaje
  editables, idempotente por `requestId`. Descargar con un clic
  (`?download=1`). Registro "Marcar como enviada" (Correo o WhatsApp, una fila
  por destinatario; lo mandado por Bambú aparece solo y no se quita) e íconos
  verdes con check en la fila.
- `InvoiceDelivery`, migración aditiva
  `20261103120000_billing_invoice_deliveries`.
- PASS: tsc, `pnpm lint`, `prisma validate`, `pnpm build`, `check:billing`
  (con `billing-delivery-checks`), el resto de `check:*` salvo
  `check:agent-sheet`, `check:budget-auth` y
  `check:official-budget-workspace`, que ya fallaban por archivos de
  `components/budgets` que no existen. Smoke `smoke-billing-delivery.ts` y
  Chromium a 1440 y 390 px, claro y oscuro, contra un Postgres 16 local y
  Biller test, con un envío real a `delivered@resend.dev`.
- Después, a pedido del usuario: copia oculta a facturacion@ en cada envío
  (`getInvoiceMailBcc`, sin duplicar si ya es destinatario). Probado con un
  envío real a `delivered@resend.dev` con la copia: Resend lo aceptó.
- Pendiente del usuario: confirmar que la copia llega a la casilla de
  contacto@.

## 2026-11-03 - Merge de la 53 a `main`

- Con autorización del usuario: la migración
  `20261103120000_billing_invoice_deliveries` se aplicó en producción (rama
  de Neon `production`, `br-sparkling-night-acqea90i`) en una transacción,
  con su registro en `_prisma_migrations` y la checksum del archivo.
  Verificado: 9 columnas, 4 índices, 2 claves foráneas y 134 facturas sin
  cambios. Después, `claude/kind-hopper-64i6j1` pasó a `main`.


## 2026-11-16 - next_16_4_upgrade (55)

- `next` y `eslint-config-next` de 16.3.6 a 16.4.6 (fijas). React 19.3 y
  next-auth 5.0.0-beta.32 ya cumplían los peer.
- `eslint-plugin-react-hooks` 7.1.1 marcó `set-state-in-effect`:
  `color-picker` copia el valor en el render, `use-mobile` usa
  `useSyncExternalStore` y `use-ops-persisted-state` documenta la excepción
  (localStorage solo después de hidratar).
- PASS: `init.ps1` con `HARNESS_FULL=1` (harness, prisma validate,
  `next build`), ESLint, tsc. `next dev` 16.4.6 arranca, el login se ve sin
  errores en consola, el proxy redirige `/dashboard/billing` al login y
  `AGENTS.md` no se reescribió.
- Sin smoke con sesión por decisión del usuario (barra lateral, Visitas,
  Trabajos, Empleados, selector de color). Mergeada a `main` sin push.

## 2026-11-17 - Detalle del presupuesto rediseñado (58)

- Diseño "Detalle · escritorio" del canvas "Presupuestos rediseño" en
  `/dashboard/budgets/budget/[slug]`, con la barra de composición del precio
  en cada opción (pedido del usuario; en el canvas se probó también una
  alternativa B y el usuario eligió esta).
- `BudgetView` partido en `budget-detail-*`: cabecera con volver, estado
  (Oficial vN o Borrador), descripción, fecha, categorías y Asistente,
  Duplicar, Editar y menú con Eliminar (vuelve a la lista; un oficial
  vinculado no se elimina); cuatro números; franja oficial con la versión,
  su fecha y Ver versiones, o de borrador con Publicar como oficial; aviso
  del BSE; opciones con Sin/Con IVA, precio, precio hora, barra y desglose;
  Datos del servicio; Aportes y cargas con BSE; trabajos del presupuesto con
  Crear trabajo.
- Cada opción usa `buildBudgetSummary` del creador sobre
  `budgetOptionToFormValues`; con IVA el IVA es un tramo y los porcentajes van
  sobre el precio con IVA. La barra pasó a
  `components/budgets/common/budget-composition-bar.tsx` (también la usa el
  resumen del creador).
- `data/budget-detail.ts` (+ `readBudgetDetailExtras`, `useBudgetDetailExtras`,
  clave `budgetKeys.detailExtras`): trabajos no archivados del presupuesto con
  su imagen y precio, y la fecha de la versión oficial. Aparte de
  `getBudgetBySlug`, que lee el agente. `JobFormDialog` acepta
  `defaultSourceBudgetId` y `onCreated`.
- `check:official-budget-workspace` apunta a los archivos nuevos y a la fila
  de la lista (ya no a `BudgetCard.tsx`, borrado en la 37) y pasa;
  `check:agent-sheet` mira las acciones del detalle y sigue fallando más
  adelante por `create-budget/Header.tsx` (borrado en la 36, de antes).
- PASS: tsc, ESLint de lo tocado, `check:budget-cache`,
  `check:official-budget-workspace`, script de prueba (los tramos suman el
  precio en las 4 vistas). Smoke en el Chrome del usuario sin escribir datos,
  contra la rama de Neon `feature-39-billing`: un oficial (franja con versión
  y fecha, Con IVA con el tramo de IVA) y un borrador con trabajo (franja de
  Publicar, trabajo con estado e imagen, Crear trabajo con el presupuesto ya
  elegido, menú y confirmación de Eliminar cancelados); 390 px en un iframe
  sin desborde. Sin probar porque escriben: eliminar de verdad, publicar y
  crear un trabajo (refresco de la lista).
- Rama `feature/58-budget-detail-redesign`, sin commitear.

## 2026-11-17 - Presupuestos oficiales como lista y detalle (59)

- Pedido del usuario: `/dashboard/official-budgets` como la lista de
  `/dashboard/budgets` y el detalle del oficial como el del presupuesto, con
  acciones propias (en vez del maestro-detalle del canvas).
- Lista (`components/official-budgets/list/`): pestañas Activos/Archivados
  con conteo bajo la misma búsqueda, buscador con demora en la URL, tabla con
  servicio, precio sin IVA (y con productos) y precio hora de la versión
  vigente, versión y fecha, "Generador desvinculado" y acciones Abrir
  generador, Copiar precios y, en el menú, Archivar; tarjetas en el celular.
  Lee `getOfficialBudgetList` / `getOfficialBudgetListAction` (aparte de
  `getOfficialBudgetsAction`, que usa el agente).
- Detalle (`components/official-budgets/detail/`): la cabecera, los números,
  las opciones con Sin/Con IVA y la barra, los datos y los aportes del
  detalle del generador, más la franja de versiones (elegir cualquiera, autor,
  cambio de precio, aviso si no es la vigente) y las acciones Copiar precios,
  Archivar y desvincular (diálogo, ya no `window.confirm`) y Abrir generador.
  Las tarjetas usan el precio oficial guardado y los costos calculados al
  publicar; extras y BSE salen por resta (no tienen columna). En todas las
  opciones oficiales guardadas la barra suma el precio guardado al centavo.
- Las piezas del detalle reciben datos ya armados (`budget-detail-model` y
  `budget-detail-facts` para el generador, `official-budget-model` para el
  oficial) y la cabecera es común.
- Arreglo de antes: `serializeOption` no convertía
  `calculatedEffectiveNominalHour` (Decimal) y Next avisaba al pasarlo al
  cliente; ahora convierte cualquier Decimal.
- Se quitaron `official-option-breakdown.tsx`, `official-budget-controls.tsx`
  y `useOfficialBudgets`. `check:official-budget-workspace` mira los archivos
  nuevos y que archivar no use `window.confirm`.
- PASS: tsc, ESLint de lo tocado, `check:official-budget-workspace`,
  `check:official-budgets`, `check:budget-cache`, `check:agent-tools`. Smoke
  en el Chrome del usuario sin escribir datos (rama de Neon
  `feature-39-billing`): lista y búsqueda, detalle con dos opciones, Copiar
  precios, diálogo de Archivar cancelado, sin errores de consola; 390 px en
  un iframe sin desborde. Sin probar: archivar de verdad y elegir otra
  versión (ningún oficial de la base tiene más de una).
- Rama `feature/59-official-budgets-redesign`, sin commitear.

## 2026-11-17 - Panel sin barra de arriba, sidebar compacto y Configuración (60)

- Diseño: lienzo "Panel Bambú — sidebar y configuración"
  (https://claude.ai/artifact/BmgfbVXQM7yyAAjLQVoZi7).
- `/dashboard` ya no muestra la barra de arriba (`HideOnDashboard` en
  `components/nav/Nav.tsx`); sigue en el inicio, el login y `/settings`, y los
  tabs de la app instalada no cambian. Altos ajustados: layout del
  dashboard, página del agente y el panel del agente de Facturación.
- Barra lateral `collapsible="icon"` (`components/dashboard/sidebar/`):
  abierta 16,5 rem y compacta 4,5 rem con tooltips, Ctrl+B y la cookie
  `sidebar_state` leída en el layout. Marca, el agente destacado ("Panda",
  `lib/agent/agent-name.ts`, también en los tabs), Operaciones, Precios y
  Herramientas (Conversor nominal y Calculadora, compartidas con "Más" en
  `dashboard-tools.tsx`), y abajo iniciales, nombre, rol y engranaje. En el
  celular, botón flotante arriba a la izquierda y la hoja.
- Configuración (`components/settings/dialog/`): diálogo con `?config=`
  (pushState; atrás y Escape cierran, el enlace lo abre): General (tema con
  miniaturas y Ctrl+B), Cuenta (componentes de `/settings`; `TwoFactorToggle`
  acepta `className`), Memoria e Instrucciones (las vistas con `embedded`;
  sus páginas siguen). La hoja "Más" abre el diálogo. Memoria e
  Instrucciones salieron de la barra.
- El prompt del agente dice que es Panda. La nota de Literal E queda para
  la 57.
- `check:agent-page` mira `agentNavItem` en lugar de las dos entradas
  "Agente".
- PASS: tsc, ESLint, `check:agent-page/pricing/memory/instructions/tools/
  proposals`, `pnpm harness`. Smoke en el Chrome del usuario con sesión:
  abierta y compacta, recarga, diálogo y sus secciones, Escape, atrás,
  enlace directo, oscuro (vuelto a Sistema), página de Panda y 390 px en un
  iframe. Sin probar: "Más" en el iPhone y los cambios de cuenta desde el
  diálogo.
- Mergeada y pusheada a `main` con autorización del usuario (2026-11-17).

## 2026-11-17 - Sin la nota de Literal E (57)

- Bambú pasó a régimen general el 16/11/2026. Decisión del usuario: el precio
  para un cliente sigue "$ X + IVA", sin nota debajo; el importe con IVA solo
  si lo piden.
- Se quitaron `LITERAL_E_NOTE`, la regla del prompt, la nota del esquema de
  correo y de WhatsApp, `missing_literal_e` de `validateEmailDraft`, la regla
  fija `literal_e` (quedan 5) y las menciones en la habilidad de correos, las
  tools, `schemas/agent-tools.ts`, `lib/format-budget.ts`, la tarjeta y
  `docs/agent.md`. El perfil del negocio dice régimen general y que no copie
  la nota de conversaciones viejas. Decisión anotada en
  `docs/billing-general-regime.md`.
- Checks: grounding, formato de precio, instrucciones (una regla del equipo
  puede volver a nombrar Literal E), pricing y tools, que además aseguran
  que ningún prompt lleve la nota.
- Base de producción (solo lectura): instrucciones v1 y 5 memorias sin
  Literal E. La skill del PDF ya no la usaba.
- PASS: tsc, ESLint, `pnpm harness`, los `check:agent-*` (salvo
  `check:agent-visits`, que falla igual en `main` por el largo de
  `schemas/agent-tools.ts`) y `check:billing`. Turno real en producción
  (gestion.bambu-servicios.com, sesión de Romina, Haiku 5.5, US$ 0,01):
  cálculo de 1 empleada, 2 visitas de 4 h → correo con "Precio: $ 15.200 +
  IVA" y "$ 440 + IVA por hora", sin nota, validado. La conversación de
  prueba ("Presupuesto de servicio de limpieza") quedó en el historial.
- Local no se pudo: `ANTHROPIC_API_KEY` de `.env` da 401.
- Mergeada y pusheada a `main` con autorización del usuario (2026-11-17).

## 2026-11-18 - Indicador de trabajo del agente (61)

- Pedido del usuario: el "Pensando…" dejaba el logo de la respuesta vacía
  suelto arriba y el texto abajo; mejorar la animación y que diga otras
  cosas (por ejemplo "Calculando").
- La respuesta vacía ya no se dibuja: `AgentThinking`
  (`components/agent/agent-thinking.tsx`) es una fila con el logo (halo que
  late), un ícono por frase con su propio movimiento (pensar, calcular,
  buscar, leer, escribir) y un brillo que recorre el texto. Las animaciones
  están en `app/agent-thinking.css` y se apagan con menos movimiento.
- Frases en `components/agent/agent-thinking-phrases.ts`: rotan cada 3 s
  según la habilidad del último mensaje del usuario; con las tools ya
  terminadas el indicador sigue debajo de ellas ("Revisando los números",
  "Leyendo los resultados"). Desde los 8 s muestra los segundos.
- PASS: tsc, ESLint de lo tocado, `pnpm harness`. Revisado en el navegador
  con una página temporal (ya borrada) en claro, oscuro y 390 px: rotación,
  íconos y animaciones. Sin turno real: la `ANTHROPIC_API_KEY` local da 401
  y la app pide sesión.
- Pusheada a `main` con autorización del usuario (2026-11-18).

## 2026-11-18 - Ajuste de la 61: bambú que crece en bucle

- Pedido del usuario: una animación de un bambú creciendo en bucle. En el
  indicador de trabajo, en lugar del logo con el halo, va
  `AgentBambooGrow` (`components/agent/agent-bamboo-grow.tsx`): tres cañas
  que crecen tramo por tramo, cuatro hojas que brotan de los nudos y un
  desvanecido antes de volver a empezar (3,2 s). Se ve también en el
  teléfono. Un solo `@property --bamboo-t` mueve todas las piezas
  (`app/agent-thinking.css`); con menos movimiento queda crecido y quieto.
- PASS: tsc, ESLint de lo tocado, `pnpm harness`. Revisado con una página
  temporal (ya borrada) en claro, oscuro y 390 px: crece, brotan las hojas y
  repite. Sin turno real (API key local con 401).
- Pusheado a `main` con autorización del usuario (2026-11-18).

## 2026-11-18 - Ajuste de la 61: bambú más rápido, sin íconos ni recuadro

- Pedido del usuario: iba lento, sobraban los íconos de cada frase y el
  bambú tenía que ir solo, sin recuadro. La vuelta pasó de 3,2 s a 1,8 s, se
  quitaron los íconos (y sus animaciones) y el fondo del bambú: queda el
  bambú y la acción. Debajo de las tools terminadas va el mismo bambú, más
  chico. Las frases son texto (`ThinkingPhrase = string`).
- PASS: tsc, ESLint de lo tocado, `pnpm harness`. Revisado con una página
  temporal (ya borrada): sin recuadro ni ícono, animación de 1,8 s.
- Pusheado a `main` con autorización del usuario (2026-11-18).

## 2026-11-20 - Costo del agente, tarjetas y panel lateral (62 a 66) y remitente (67)

- Pedido del usuario: 8 mensajes con Sonnet 5.5 sumaban 3,3M tokens. Un
  turno real costó US$ 0,134 en 6 pasos de ~36k tokens; el 73 % fue la
  escritura de caché del primer paso. Medido contra la API: el prefijo de
  cada llamada pesaba 34k tokens, de los que ~28k eran las definiciones de
  las tools.
- 62: caché en partes (`lib/agent/prompt-cache.ts`): instrucciones fijas
  con su marca y la parte viva (fecha, contexto, propuestas) después; marca
  en el mensaje anterior del usuario. Tools en paralelo en Claude y OpenAI.
  Probado: con el contexto cambiado, el segundo pedido leyó 34.054 y
  escribió 184 tokens. En la app (copia), el segundo turno leyó el 90 % de
  caché con la propuesta A ya confirmada.
- 63: esquemas de tools compactados al armarlas
  (`lib/agent/tool-schema-compact.ts`, zod sigue validando) y General sin
  `fillInvoiceForm` ni `findBillingClient`: 34.216 -> 27.457 tokens por
  llamada (-20 %). Claude y OpenAI (strict por defecto) aceptan los esquemas.
- 64: crear y editar solo avisan lo que tiene consecuencias.
- 65: tarjeta "Confirmar los cambios propuestos" con 2+ pendientes: casillas,
  confirma de a una. Smoke: dos propuestas, se desmarcó B y se confirmó A;
  B siguió pendiente.
- 66: panel lateral con los bloques de la página del presupuesto y las
  secciones del editor (marca de cambio por sección); los oficiales de las
  tarjetas se abren en el mismo panel. Smoke a 1366 y 375 px, sin errores.
- 67: los correos de autenticación salen como "Bambú Gestión".
- PASS: tsc, ESLint, check:agent-tools, check:agent-pricing,
  check:agent-proposals, check:agent-budget-editor, check:ai-gateway,
  check:official-budgets, check:agent-page. Fallan desde antes en main:
  check:agent-visits (schemas/agent-tools.ts > 200 líneas) y
  check:agent-sheet (busca un Header.tsx borrado).
- Datos de prueba en la copia feature-39-billing: el presupuesto "Prueba
  Claude A", la propuesta B pendiente y su conversación. `.env` quedó
  apuntando a la copia (producción comentada en la línea 2).
- Mergeado a `main` sin push.

## 2026-11-20 - El agente recuerda el último modo (68)

- Pedido del usuario: si siempre usa Sonnet, que le quede elegido. El último
  modo elegido queda en `localStorage` (`bambu.agent.mode`,
  `components/agent/agent-mode-preference.ts`) y las conversaciones nuevas
  arrancan con él si sigue disponible; una guardada sigue con el suyo. Sin
  almacenamiento, el modo por defecto del servidor.
- PASS: tsc, ESLint, `pnpm harness`. Probado por el usuario en el navegador.

## 2026-11-23 - Tarjetas del agente plegables y columna que se oculta (69)

- Diseño: canvas "Agente Bambú: tarjetas y sidebar"
  (claude.ai/artifact/MSuuhvuSqj56yfC2Uv9Et7). Decisiones del usuario:
  "Plegar las propuestas" arranca apagada y va solo en el "…" de la
  conversación; entran "N pendientes" en el historial y "Pedir de nuevo".
- Tarjeta de propuesta: arriba qué pasa ("Crear presupuesto") y el botón lo
  repite; precios lado a lado y la ganancia debajo; se pliega con la flecha
  (pendiente: una línea con cifra, aviso y acciones; resuelta: recibo con
  link). Archivos `components/agent/cards/agent-proposal-*.tsx` y
  `proposal-copy.ts` (puro). Preferencias del navegador en
  `components/agent/agent-browser-flags.ts`.
- Barra de pendientes sobre el composer (`agent-pending-bar.tsx`): cuenta
  las PENDING vivas, salta a cada tarjeta y confirma con el flujo de
  confirmar todas. Las visitas desmarcadas de un lote viven en `AgentChat`:
  la barra y la tarjeta de confirmar todas usan las mismas. Lotes con "Sacar
  la que se cruza".
- Historial: `getPendingProposalCounts` en `listAgentConversations`.
- Página: botón fijo a la izquierda de la cabecera que oculta la columna de
  conversaciones (recordado en el navegador); oculta, "Nueva conversación".
- Listas plegadas con su dato clave (rango de precios, sin leer).
- PASS: tsc, ESLint, check:agent-proposals (+ agent-proposal-card-checks),
  check:agent-page (+ agent-page-column-checks), check:agent-budget-editor,
  `pnpm harness`, `next build`. Fallan desde antes en main: check:agent-sheet
  y check:agent-visits.
- Smoke en el Brave del usuario (copia feature-39-billing) a 1440 y 390 px,
  claro y oscuro. Sin probar en pantalla: confirmar y rechazar desde la línea
  plegada y la barra, "Sacar la que se cruza" y "Pedir de nuevo".
- Mergeada y pusheada a `main` con autorización del usuario (2026-11-23).

## 2026-11-25 - Inicio con aviso de pendientes y vista Pendientes en Visitas (70)

- Pedido del usuario: 274 visitas pendientes de registro (muchas mal
  generadas por el cronograma) llenaban Inicio. Diseño: canvas "Inicio Bambú
  — rediseño" (claude.ai/artifact/2yjdHg9g2vdP7cNHLnuAx9; Main, Pendientes,
  Alerta-Estados y Movil).
- Inicio (`components/ops/dashboard/`): un aviso en lugar de la lista
  (total, antigüedad en cuatro tramos y link a `?vista=pendientes`; cuatro
  estados: vencidas, solo de hoy, al día, error), números de hoy, semana,
  cobrado y resultado del mes, agenda de la semana actual con línea de
  "Ahora" y la acción que pide cada visita, Requiere atención (sin asignar,
  cruces, rentabilidad, empleadas sin visitas) y Equipo hoy. Se quitaron
  `dashboard-visits-panel`, `dashboard-metric-grid` y
  `dashboard-profitability-alerts`.
- Visitas › Pendientes (`components/ops/visits/pending/`): cuarta vista con
  la cuenta en el selector; tarjetas para empezar, antigüedad, búsqueda y
  equipo, lista agrupada por trabajo con "Elegir por día", "Contraer todo",
  acciones de a una (registrar, asignar, omitir, cancelar, eliminar) y en
  lote con `resolvePendingVisits` (asignar, registrar como hechas con el
  horario programado, omitir, cancelar, eliminar = archivar para que el
  cronograma no la regenere; todas o ninguna, hasta 500). Links de Inicio a
  Visitas con `?vista=`, `?dia=` y `?visita=`.
- Lógica pura en `lib/ops/pending-visits.ts`, `pending-visit-groups.ts` y
  `home-week.ts`; servidor en `lib/ops/pending-visit-resolution.ts`.
  Detalle en `docs/visits.md`.
- PASS: tsc, `pnpm lint`, `init.ps1`, `next build`, check:pending-visits
  (nuevo), check:visits-view, check:visit-day, check:occurrence-dialog,
  check:ops-locale. Smoke en el Brave del usuario (copia feature-39-billing)
  a 1440 y 390 px, claro y oscuro; "Marcar omitidas" y "Eliminar" probados
  con una visita y restaurada. Sin probar en pantalla: asignar, registrar
  como hechas y cancelar en lote.
- Mergeada y pusheada a `main` con autorización del usuario (2026-11-25).

## 2026-11-25 - Tabla comparativa de precios del agente (71)

- Pedido del usuario: una habilidad del agente para dar una tabla
  comparativa de precios, elegir qué campos ver (aportes, ganancia, % de
  ganancia, productos…) y un botón para copiarla y pasársela a Claude para
  hacer un PDF.
- Tool `compareBudgets` (`lib/agent/tools/comparison.ts`, entrada en
  `schemas/agent-comparison.ts`): de 2 a 8 escenarios, cada uno un
  calculateBudget con nombre y las mismas reglas de precio; declara sus
  importes en el grounding. Columnas puras en `lib/agent/budget-comparison.ts`.
  Activa en General, Presupuestos y Consejos, con `COMPARISON_RULE` en el
  prompt.
- Tarjeta `budget-comparison`: escenarios en columnas, "Campos (N)",
  "Sin productos / Con productos" (en localStorage,
  `bambu.agent.comparison`), la mayor ganancia en verde y "Copiar" con el
  Markdown de la tabla visible y el origen de cada escenario.
- PASS: tsc, ESLint, `init.ps1`, check:agent-tools (con
  `agent-comparison-checks.ts` nuevo), check:agent-pricing, -proposals,
  -budget-editor, -page, -cost-estimate. Tarjeta probada en el navegador con
  datos calculados en una página temporal (borrada) a escritorio y 375 px,
  claro y oscuro. Sin turno real del agente: la clave local de Anthropic da
  401.
- Sin `next build` antes del push, por pedido del usuario.
- Mergeada y pusheada a `main` con autorización del usuario (2026-11-25).

## 2026-11-25 - Desglose de IVA en la opción de Trabajos

- La opción con IVA muestra el neto con «+ IVA» y el total en gris debajo.
  El formato se usa en la columna de escritorio y en la fila compacta.
- Playwright comprobó el formato con IVA, sin IVA y sin opción a 1440,
  850 y 390 px con datos simulados. TypeScript y ESLint sin errores.

## 2026-11-25 - Pendientes dentro del detalle del trabajo (72)

- «Revisar pendientes» abre en el detalle el mismo panel de Calendario,
  con el aviso de Inicio, los filtros y las acciones de ese trabajo.
  Aparece también si falta equipo base y abarca todos los meses.
- TypeScript, ESLint, Prisma y los checks de pendientes, vista de visitas,
  diálogo y día pasaron. Smoke autenticado a 1440 y 390 px con PostgreSQL
  local: filtrar, registrar de a una, asignar y registrar en lote, omitir,
  cancelar y eliminar. Se probó carga, error, reintento y estado al día.
- Se verificó el resultado en Calendario y en la base. Un lote con una
  visita de otro trabajo fue rechazado y no modificó ninguna de las dos.

## 2026-11-26 - Reglas de calendario de todos los servicios (73)

- Diseño en Claude Design ("Reglas de calendario Bambu", escritorio y cinco
  pantallas de celular), aprobado por el usuario para implementar.
- `/dashboard/jobs/rules`, con botón en Trabajos: matriz trabajo × día (y
  Mensual), avisos de cruces, vencidos y sin horario, filtros y búsqueda;
  panel o hoja lateral para crear, editar ("El cambio corre desde" rehace
  las visitas sin tocar) y limpiar visitas hacia adelante o hacia atrás con
  tira de 16 semanas, ajuste opcional de la regla y Deshacer. Celular:
  lista, semana, hoja de nuevo horario, horario y limpiar. Sin migración.
- Decisiones propias a revisar con el usuario: el corte es por semana; se
  borran (archivan) solo programadas sin horario real ni horas; al crear se
  generan visitas hasta fin del mes siguiente; el panel va al costado desde
  1320 px de página y si no, en hoja lateral.
- Verificado: `check:schedule-rules-board` (nuevo), `check:pending-visits`,
  `check:visits-view`, tsc, ESLint, `init.ps1`, `pnpm build`. Smoke
  autenticado con Postgres 16 + pgvector en Docker (descartado al terminar)
  y `scripts/smoke-schedule-rules-seed.ts`: limpiar hacia atrás (5
  pendientes) y hacia adelante con ajuste (27), Deshacer (45 restauradas y
  la fecha final vuelta a vacía), crear con generación (10 visitas), mover
  una regla de lunes a martes (pasadas intactas, futuras rehechas en
  martes), eliminar el horario y Deshacer; a 1440, 1700 y 375 px, sin
  errores de consola ni desborde. Mergeada a `main` y pusheada con
  autorización del usuario (2026-11-26). Sin prueba con datos reales.

## 2026-12-01 - Facturación en régimen general (56)

- Bambú es régimen general desde el 16/11/2026. Decidido por el usuario el
  2026-12-01: los CAE comunes ya están en Biller (los cargó él) y "siempre
  22 % para todas las facturas". Plan y estado en
  `docs/billing-general-regime.md`.
- Ningún pedido a Biller manda `cae`; `BILLER_CAE_ESPECIAL` y
  `BILLER_CAE_CAUSAL` salieron del código y de Vercel. El indicador es fijo
  en 3 (`lib/billing/invoice-defaults.ts`) en Nueva factura, el agente y
  los borradores; el 16 no se ofrece ni lo acepta el esquema del agente.
- Repetir pasa el 16 a 3 con el mismo precio sin IVA y el borrador avisa
  "Primer mes con IVA: N facturas pasan a 22 % · + $ X de IVA"; "Contra el
  mes pasado" no lo cuenta como cambio. Freno en `buildIssuePlan` y en el
  formulario: una línea del 16 o una fecha anterior al 16/11 no salen. Una
  factura con el 16 no admite nota de crédito (panel de Biller). Un
  borrador viejo con el 16 lleva el chip "IVA mínimo" y se pasa a 22 % en el
  editor lateral (sin botón "Pasar a 22 %"); guardar ahí borra el error del
  intento anterior. Resumen del mes sin IVA (lo que se compara), IVA y total,
  en la página, el agente y su tarjeta. Sin migración.
- Verificado: tsc, ESLint, `check:billing` (con
  `scripts/billing-regime-checks.ts`), checks del agente, `init.ps1` con
  build. Rama de Neon `feature-56-regime` (copia de producción) y Biller
  test con `scripts/smoke-billing-regime.ts`: 45 facturas del 16 al 3,
  freno sin llamar a Biller, e-Ticket MT 1036769 y e-Factura MF 720999
  ("Aceptado DGI") sin `cae`, PDF con IVA 22 %, NC A 223544 y la de
  noviembre bloqueada. Smoke en el Chrome del usuario a 1440 y 390 px.
- Mergeada a `main` y pusheada con autorización del usuario (2026-12-01),
  con `BILLER_CAE_ESPECIAL` borrada de Vercel. Quedan: los 2 borradores de
  noviembre con el 16 en producción, la primera e-Factura real y borrar la
  rama de Neon `feature-56-regime`.

## 2026-12-01 - Planillas de horas en el agente (79)

- Pedido del usuario: subir el Excel de horas al agente para facilitar el
  registro. Eligió que el agente lo lea y, con una habilidad, lo compare con
  el sistema. Ejemplo real: una hoja por empleada con Semana, Fecha, Día,
  Lugar / cliente, Entrada, Salida, Horas y Extra.
- "Subir Excel" en el "+" del composer (.xlsx, 2 por mensaje, 3 MB), por la
  misma ruta de adjuntos (valida ZIP y que exceljs la abra), chip en el
  composer y en el mensaje con descarga solo para su dueño, y el tipo de cada
  adjunto contra el guardado. El modelo recibe las 2 planillas más nuevas
  como tabla de texto (las viejas, un aviso con su id).
- `compareHoursSheet` (solo lee, en General): cada hoja contra las visitas de
  su empleada en el mes; horas del sistema como sueldos (realizadas con
  horario real); lista de lo que no cierra y la tarjeta "Horas de <mes>".
  Las correcciones se proponen con las tarjetas de visitas. Sin migración.
- Verificado: tsc, ESLint, `check:agent-hours` (nuevo) y los del agente,
  `init.ps1` con build. Smoke de solo lectura con la planilla real contra una
  copia de producción y un turno real con Sonnet 5.5 en el Chrome del usuario
  (US$ 0,16) que llamó a la tool solo; tarjeta a 1440 y 390 px. En la prueba
  se ajustó el apareo (nombre parecido o la misma entrada, no solo horarios
  que se pisan) y la tabla de la tarjeta para el teléfono.
- Mergeada a `main` y pusheada con autorización del usuario (2026-12-01).

## 2026-12-03 - IRAE en los presupuestos (80)

- Pedido del usuario: desde el régimen general Bambú paga IRAE, 3 % de lo
  facturado sin IVA. Eligió que se sume al precio y la ganancia quede igual:
  precio sin IVA = (costo + ganancia) / 0,97, para el servicio y los
  productos.
- `BudgetOption.irae_percent` y `OfficialBudgetVersionOption.iraePercent`
  (migración aditiva `20261203120000_budget_irae`). Los nuevos llevan 3 %;
  los guardados antes quedan en null y con su precio, con un aviso en su
  página y "Calcular IRAE" en el paso Precio del editor, que baja la
  ganancia del servicio y la de productos (sin pasar de 0) y deja el precio
  igual. Fila del IRAE en el paso Precio y en la composición del precio
  (creador, editor, detalle, oficiales, hoja del trabajo). Precios objetivo
  y piso sin ganancia con el IRAE; Calcular BSE lo respeta. La ganancia
  guardada y la oficial descuentan el IRAE.
- Agente: `iraePercent` en los insumos, `irae` en el cálculo y
  `calculateIrae`; `keepPriceError` reemplaza a `bseError`. Con productos el
  total del agente ya no cae en la centena (productos a costo / 0,97).
  `schemas/agent-budget-changes.ts` sale de `agent-tools.ts` (163 líneas) y
  `check:agent-visits` vuelve a pasar.
- Verificado: `check:budget-irae` (nuevo), todos los `check:*` (fallan
  `check:agent-sheet` y `check:budget-auth` como antes, por archivos
  borrados), tsc, ESLint, `pnpm build`, `pnpm harness`. Smoke con Postgres
  16 + pgvector en Docker (descartado) y `scripts/smoke-budget-irae-seed.ts`:
  Calcular IRAE con el precio igual, uno nuevo con 3 % y precio objetivo,
  celular a 375 px, sin errores.
- Con autorización del usuario (2026-12-03): migración aplicada en
  producción (rama `production`, host `ep-billowing-paper` verificado) en una
  transacción y registrada con la checksum CRLF; 530 opciones y 96 opciones
  oficiales sin cambios, `prisma migrate status` al día. Mergeada a `main` y
  pusheada.
- Fuera de alcance: la hoja del presupuesto en Trabajos no lee el BSE ni los
  extras de la foto.

## 2026-12-04 - "Más" de la app instalada ya no rompe la página

- En el iPhone, tocar "Más" (los tres puntos de los tabs de abajo) mostraba
  "This page couldn't load". La hoja monta el número de Formularios
  (`WebFormsNavBadge`, TanStack Query) y `Nav` estaba fuera de
  `ReactQueryProvider` en `app/layout.tsx`: "No QueryClient set". Venía de
  la feature de formularios web, que sumó el número a la hoja.
- `Nav`, `Toaster` y la página quedan dentro del provider, en el mismo orden.
- Verificado: Playwright con iPhone 13, admin en Postgres 16 + pgvector
  local (descartado) y la barra forzada visible (Chromium no emula
  `display-mode: standalone`): antes, el error en pantalla; después, la hoja
  abre sin errores en consola. tsc, ESLint e `init.sh`.

## 2026-12-07 - PDF de facturas en la app instalada del iPhone

- La app instalada (pantalla de inicio) abría el PDF a pantalla completa,
  sin compartir ni volver, y la descarga no hacía nada. Solo ahí: "Ver PDF"
  lleva a `/dashboard/billing/[id]/pdf` (visor con "Volver" y "Compartir",
  el PDF traído una vez y mostrado desde memoria) y la descarga va por la
  hoja de compartir. Código en `components/billing/pdf/`.
- Verificado: tsc, ESLint, `pnpm harness`, `pnpm build`. Sin prueba en el
  iPhone: falta ver que el visor muestre todas las páginas y que
  "Compartir" abra la hoja al primer toque. Mergeada a `main` y pusheada.
- Ajuste (2026-12-07, tras la prueba en el iPhone): el visor se salía de la
  pantalla (iOS agranda el iframe al ancho del PDF): contenedor con scroll e
  iframe de 1px con `min-width: 100%`. Descargar seguía abriendo el PDF:
  la hoja de compartir fallaba y el respaldo bajaba el blob. En el iPhone ya
  no se baja el blob; sin hoja de compartir, lleva al visor. Sin prueba en
  el iPhone todavía.

## 2026-12-07 - Marcar como enviada sin destino

- En "Marcar como enviada" el correo o el teléfono es opcional: con solo el
  medio queda anotada, con `recipient` vacío (sin migración). La fila y el
  aviso dicen "WhatsApp" o "Correo" solos, el ícono de la lista aparece y su
  título no lista vacíos; uno sin destino por medio (`getDeliveryKey`).
  `normalizeManualRecipient` y `formatDelivery` en
  `lib/billing/invoice-delivery.ts`; `docs/billing.md` al día.
- Verificado: `check:billing` (asserts nuevos), tsc, ESLint, `pnpm build`,
  `pnpm harness`. Sin `smoke-billing-delivery` ni prueba en pantalla: el
  `.env` apunta a producción.

## 2026-12-11 - Costo real en el Generador (feature 81)

- Hora nominal, licencia (7 %) y gastos generales ($ 40/h) desde
  Configuración → Presupuestos; renglones nuevos en el Generador con "Sumar…"
  para los presupuestos de antes (null, precio sin cambios); piso de costo con
  aviso en Precio y el resumen; "Bajo costo" en los oficiales activos; el
  agente parte de la configuración. Migración aditiva
  `20261211120000_budget_real_cost` aplicada en producción (host verificado,
  538 opciones con la misma suma de precios).
- Review del merge `2fb1ba4`: tarjetas viejas del agente sin licencia ni
  gastos, el agente lee Configuración y puede cambiarlos, el piso de los
  oficiales suma los extras, Configuración rechaza campos vacíos,
  `BudgetDetails.tsx` partido. Merge `b87cbc7` pusheado a `origin/main`.
- Verificado: checks de presupuestos y del agente, tsc, ESLint, harness,
  `next build`. Sin smoke en navegador de la review.

## 2026-12-21 - Sonnet y Opus 5.6, selector solo con Claude

- `sonnet_high` y `opus_medium` pasan a `claude-sonnet-5-6` y
  `claude-opus-5-6` (mismo precio y esfuerzo que los 5.5). El selector ya no
  ofrece Luna ni Sol; una conversación guardada con uno de esos modos sigue
  con el modo por defecto. Los ids y el enum quedan por el historial, sin
  migración. Los títulos pasan de Luna 6 a Haiku 5.5
  (`medium`); OpenAI queda solo para el dictado.
- `@ai-sdk/anthropic` queda en 4.0.75: 4.0.127, la primera que conoce los 5.6,
  salió el mismo día.
- Verificado: checks del agente, `check:ai-gateway`, `check:billing`, tsc,
  ESLint, build y el pedido armado para los 5.6 con una respuesta simulada.
  Sin llamada real a la API ni prueba en pantalla. `check:agent-sheet` falla
  como antes (`create-budget/Header.tsx` borrado).

## 2026-12-23 - Presupuestos por líneas, catálogo de productos e inicio (83 a 88)

- Equipo, transporte y productos por líneas en un mismo presupuesto (columnas
  JSON en `BudgetOption`: `team`, `transport_items`, `product_items`; null es
  el monto suelto de antes y no cambia ningún precio guardado).
- `/dashboard/products`: 34 productos con precio de Prolimpio del 2026-12-23,
  sin IVA, editables, y paquetes con nombre que se suman a un presupuesto.
- Inicio con accesos directos. Panda ve y propone las líneas y busca en el
  catálogo (`searchProducts`).
- Seis implementers en paralelo, integrados en `feature/83-88-lineas`. La
  prueba en pantalla encontró y arregló tres detalles (commit `5be2d7e`).

## 2026-12-23 - Precio del boleto, conversor nominal y catálogo en Panda (89 y 90)

- "Calcular boletos" pide el precio del boleto. Al lado de cada hora nominal del
  Generador, un botón la calcula desde lo que se cobra en mano.
- Panda calcula boletos con un precio, convierte de en mano a nominal y propone
  crear o cambiar productos y paquetes, con confirmación en la tarjeta.
- `confirm-proposal.ts` quedó sin las escrituras de presupuestos: están en
  `lib/agent/budget-proposal-execute.ts`.

## 2026-12-23 - Salida a producción de 82 a 90

- Margen sobre precio y recargo sobre costo (82): los presupuestos nuevos se
  calculan con margen sobre el precio; los guardados siguen en recargo sobre
  costo. Los dos porcentajes y el aviso de margen bajo se ven en todas partes.
- Con autorización del usuario, en la rama `production` de Neon (host y
  `neon.branch_id` verificados): `20261211130000_budget_price_margin`,
  `20261223120000_budget_lines_products`, `20261223130000_default_products` y
  `20261223140000_agent_catalog_proposals`, en una transacción y registradas con
  la checksum CRLF; ensayada antes en un Postgres local. 34 productos cargados.
- `scripts/backfill-budget-margins.ts --apply`: 670 opciones completadas; la
  segunda pasada no encontró nada. Los 670 precios quedaron idénticos (misma
  huella antes y después). Una opción guardada con `visits` 0 (presupuesto
  `cmmme20qt0001l204i11yz3vz`) da un margen que no sirve; su precio está bien.
- Integrado con los dos commits de `origin/main` del 2026-12-21 (Sonnet y Opus
  5.6). Sobre el código combinado: tsc, ESLint, harness, `next build` y 44
  checks; `check:agent-sheet` y `check:budget-auth` fallan como antes.
- Sin probar: Panda con el modelo de verdad, y Excel e impresión en pantalla.
