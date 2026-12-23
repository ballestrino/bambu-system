# Feature 83 · budget_team_lines

## Archivos

- Nuevos en `components/budgets/create-budget/team/`: `team-line-model.ts`
  (línea nueva, frecuencia propia, mensajes de error), `team-lines-field.tsx`
  (lista y botón), `team-line-card.tsx`, `team-line-frequency.tsx`,
  `people-stepper.tsx`.
- `budget-team-fields.tsx`: usa lo anterior; el pie suma todas las líneas.
- `NominalHourSelector.tsx`: campo y botón de 44 px, `aria-label`.
- `list/budget-list-model.ts`, `list/budgets-table.tsx`,
  `interfaces/generator-budget.ts`: precio hora y personas con todo el equipo.
- `budget-details/budget-detail-stats.tsx`: avisa cuándo hay líneas sumadas.
- `scripts/check-budget-cache.ts`: precio hora de la lista con líneas y
  guardado que conserva el equipo de la fila.
- Compartido: `budget-details/budget-detail-facts.ts`. `statsFromValues`
  devuelve `addedLines`, y cada línea lleva su etiqueta ("Equipo, línea 2"):
  con dos líneas se repetía la `key` de React.

## Decisiones

- Una línea nueva copia horas y hora nominal del servicio, 1 persona, misma
  frecuencia. "Otra" arranca en 1 vez al mes; `visits` y `visit_type` se
  escriben juntos.
- Un número borrado queda `NaN`: suma 0 en pantalla y no deja guardar
  ("Completá este número"). Visitas y horas del equipo principal ahora también
  muestran su error.
- La fila de la lista dice "3 personas · con Vidriero y 1 más".
- Los filtros de horas, visitas y hora nominal siguen mirando el equipo
  principal, que es lo que muestra la columna Servicio.

## Verificación

- `tsc --noEmit`: sin errores. eslint en lo tocado: sin avisos.
- Pasan: `check:budget-lines`, `budget-cache`, `budget-margin`,
  `budget-real-cost`, `budget-bse`, `budget-irae`, `agent-budget-editor`,
  `official-budget-workspace`.
- Script descartable sobre react-hook-form sin DOM: cambiar de frecuencia ida y
  vuelta, campos vacíos, negativos y rol vacío.
- Sin probar en navegador.

## Pendiente fuera de mis archivos

- `create-budget/budget-summary-panel.tsx`: el resumen dice "N personas" con
  `values.employees`; tiene que usar `teamPeople(values)`.
- `officialStats` (`official-budget-model.ts`) puede pasar `addedLines` para
  que el oficial muestre el mismo aviso.
- Borrar la hora nominal del equipo principal la deja en 0 sin error, como antes.

## Revisión visual

- Paso Equipo y horas a 1440 y 390 px, claro y oscuro: agregar (foco en Rol),
  elegir un rol sugerido, "Otra" frecuencia, quitar una línea del medio.
- Guardar sin rol: error junto al campo y, en el celular, vuelta al paso.
- Guardar, reabrir, y ver detalle y lista con dos líneas.
