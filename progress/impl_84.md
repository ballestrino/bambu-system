# impl 84: budget_transport_lines

Rama `feature/84-transporte`. Sin cambios de base de datos.

## Transporte en el creador y el editor

- `components/budgets/create-budget/budget-transport-field.tsx` y
  `create-budget/transport/` (`transport-lines.ts`, `budget-transport-row.tsx`):
  lista con nombre y monto, agregar, quitar, total del mes y "Calcular boletos".
- La lista se escribe entera con `setValue`. `useFieldArray` convierte `null` en
  `[]` al montarse: abrir un presupuesto con un monto suelto lo dejaba en $ 0.
- Monto suelto (`null`): se ve como una línea "Transporte" y pasa a lista con el
  primer cambio real.
- "Calcular boletos" sobre un monto suelto lo reemplaza por "Boletos", como hacía
  el botón de antes (sumarlos los contaría dos veces). El texto de abajo lo
  avisa. Sobre una lista, solo suma o actualiza "Boletos".
- Presupuestos nuevos: arrancan con la línea "Boletos" calculada.

## Oficiales

- `lib/official-budgets/lines.ts` (nuevo): guardar y leer las líneas en
  `calculationMetadata`. Horas del mes, precio hora, transporte y productos de la
  versión salen de todo el equipo y de las líneas.
- Piso de costo con las líneas de equipo de la versión.
- Detalle: datos, filas de transporte y personas. Lista: personas de todo el equipo.
- Búsqueda del agente: un oficial con líneas de equipo sumadas ya no da "exacto"
  (habilitaba a citar un precio con vidriero para "1 persona"); da "parcial" y
  devuelve los roles en `conditions.addedTeam`.
- Una versión publicada antes se lee igual y ningún precio guardado se toca.

## Trabajos

- `components/ops/jobs/job-budget-lines.ts` (nuevo): valores de la foto (con
  equipo, transporte, productos y extras), "Horas y equipo" y las líneas en
  "Ver detalle".
- Faltaban los extras en el detalle de un trabajo: su total estaba mal también en
  fotos ya guardadas. Ahora se suman.
- Excel: "Horas totales" y "Personas" cuentan todo el equipo.

## Archivos compartidos tocados

- `edit-budget/hooks/use-budget-editor.ts`: deshacer las líneas deshace también el
  monto, y al revés (transporte y productos). Sin esto, deshacer las líneas de un
  presupuesto suelto dejaba el monto nuevo.
- `budget-details/budget-detail-service.tsx`: la `key` incluye el índice; "También
  en el equipo" se repite con dos líneas.
- `scripts/check-budget-lines.ts`: un import de `budget-transport-checks.ts`.
- `docs/budget-lines.md`: sección "Oficiales y trabajos".

## Verificación

- `tsc --noEmit` y eslint sobre los archivos tocados: sin errores.
- En verde: budget-lines, official-budgets, official-budget-workspace,
  job-export, profitability, budget-real-cost, budget-irae, budget-margin,
  budget-bse, budget-cache, finance, agent-tools, agent-pricing, agent-proposals,
  agent-budget-editor, agent-page.
- `check:budget-auth` y `check:agent-sheet` fallan igual en la base (8e16c10):
  leen archivos que ya no existen (`useEditBudgetForm.tsx`, `Header.tsx`).
- Pruebas nuevas: `scripts/budget-transport-checks.ts`,
  `scripts/official-budget-lines-checks.ts` y casos en `check-job-excel-export.ts`.
- No se probó en el navegador ni publicando contra la base.

## Pendiente o dudas

- Rentabilidad: las visitas planificadas son las del servicio. Si el vidriero va
  en una visita aparte, esa visita suma al avance del mes. Se dejó como está:
  la app no sabe a qué línea corresponde una visita.
- `getOfficialBudget` (agente, 88) todavía informa `employees` del equipo
  principal; el DTO ya trae `team`, `transportItems` y `productItems`.

## Para mirar en pantalla

- Paso Costos a 1440 y 390 px, claro y oscuro: agregar (foco en el nombre),
  vaciar un monto, quitar todas, Calcular boletos.
- Editar uno viejo: abrir sin cambios marcados, cambiar el monto y deshacer.
- Oficial y trabajo ("Ver detalle") con vidriero y dos transportes.
