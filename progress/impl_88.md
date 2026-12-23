# Feature 88: agent_budget_lines

Rama `feature/88-panda`. Sin tocar archivos compartidos fuera de los propios.

## Qué cambia

- `changes` acepta `team`, `transport_items` y `product_items`
  (`schemas/agent-budget-lines.ts`).
- `lib/agent/budget-line-changes.ts`: null contra lista, campos cambiados y la
  pareja `visits`/`visit_type`. `describeBudgetInputs` pasó a
  `lib/agent/budget-inputs.ts`.
- `lib/agent/budget-line-texts.ts`, `budget-line-diff.ts` y
  `budget-context-lines.ts`: las frases, el antes y después, y el contexto.
- `searchProducts` (`lib/agent/tools/products.ts`, `lib/agent/product-search.ts`).
- Tarjetas: `agent-budget-lines.tsx`, `agent-diff-rows.tsx`; `list-kinds.ts`
  salió de `agent-list-card.tsx`, que llegaba al límite de líneas.
- Contrato en `docs/agent.md`, "Líneas de un presupuesto".

## Decisiones

- Pedir un monto suelto saca la lista aunque sea igual a su suma. Si el modelo
  repite el monto sin que se lo pidan, `changedFields` lo muestra.
- Una lista pedida junto con un estimado gana sobre el estimado.
- Las frases del agente llevan importes exactos. Las de
  `budget-lines-text.ts` redondean a pesos y el modelo devuelve la lista con lo
  que leyó.
- `solveForTargetPrice` devuelve en `changedFields` todo lo que cambió; antes
  decía solo el recargo.
- `isSameBudgetDraft` comparaba los extras como "[object Object]": editar solo
  un extra no quedaba como borrador. Ahora compara el contenido.
- El formulario sin guardar que viaja como contexto descarta la línea a medio
  escribir, no la lista entera.
- Presupuestos iguales: uno con otras líneas de equipo va después, trae `team`,
  no da precio a los pedidos por correo y no cuenta como duplicado.

## Verificación

- `pnpm exec tsc --noEmit` y eslint en los archivos tocados: sin errores.
- En verde: check:agent-tools, agent-proposals, agent-pricing,
  agent-budget-editor, agent-page, agent-cost-estimate, agent-instructions,
  agent-memory, agent-attachments, agent-hours, budget-lines, budget-bse,
  budget-irae, budget-margin, budget-real-cost.
- Aserciones nuevas en `scripts/agent-budget-lines-checks.ts` (corre con
  check:agent-pricing).
- check:agent-sheet falla igual que en la base (falta
  `create-budget/Header.tsx`). `agent-compact-cards-checks.ts`, que corre
  dentro de él, falla con los mismos números en la base.
- Tarjetas de propuesta y de productos renderizadas a HTML con y sin líneas.

## Costo de las definiciones

Medido en caracteres del JSON que se manda (no hay tokenizer instalado):
General 60.973 → 70.858, Presupuestos 35.789 → 45.674, Emails 22.954 → 26.820.
Son cerca de 3.000 tokens más en las dos primeras, estimados a 3,3 caracteres
por token.

## Sin probar y riesgos

- Sin navegador, sin modelo y sin base: falta ver las tarjetas a 1440 y 390 px,
  `searchProducts` con el catálogo cargado y una propuesta con líneas
  confirmada de punta a punta.
- `searchOfficialBudgets` compara solo el equipo principal: un oficial con
  vidriero puede dar `exact` para un servicio sin él. Está en
  `lib/official-budgets/`, fuera de esta feature.
- Si el campo de transporte (84) convierte el monto suelto en una línea al
  abrirse, el editor del chat lo va a marcar como cambio sin guardar.
