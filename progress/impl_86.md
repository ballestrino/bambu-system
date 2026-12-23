# Implementación 86 - `budget_product_lines`

Rama `feature/86-productos-presupuesto`, 2026-12-23.

## Archivos

Todo bajo `components/budgets/create-budget/products/` salvo los dos últimos:

- `budget-products-field.tsx`: la tarjeta. Interruptor, "Lista de productos" / "Un monto" y ganancia sobre productos.
- `products-choice.ts` (puro) y `use-products-choice.ts`: qué forma está en uso, lo guardado de la otra y lo que se escribe en el formulario.
- `products-amount-field.tsx`: el monto suelto y "Estimar por horas".
- `products-list-field.tsx`, `product-line-row.tsx`: grupos por paquete, líneas, total del mes y aviso de precio.
- `products-add-bar.tsx`: "Agregar paquete", "Agregar producto" y "Escribir a mano".
- `catalog-picker.tsx`, `catalog-picker-state.tsx`: el selector (popover en escritorio, hoja en el celular) con carga, error y vacío.
- `product-number-input.tsx`: número con decimales que nunca deja `NaN`.
- `lib/products/budget-items.ts` y `scripts/check-budget-product-items.ts`.

No se tocó ningún archivo compartido.

## Decisiones

- **Lista vacía = `null` y $ 0** en el formulario, no `[]`. Así prender el interruptor sin elegir nada no cuenta como cambio y se guarda como servicio solo. La pantalla lo dice.
- Lo que no está en uso se guarda por formulario (`WeakMap` por `control`): en el celular la tarjeta se desmonta al cambiar de paso. Se pierde al cerrar el formulario.
- Si el formulario se deshace o se descarta desde afuera, mandan sus valores.
- Prender los productos por primera vez abre la lista. Un presupuesto nuevo sigue arrancando con el monto de siempre ($ 756), así que abre en "Un monto".
- Pasar de lista a monto por primera vez arranca con el total de la lista.
- Agregar algo repetido (mismo producto en el mismo grupo) suma la cantidad y conserva el precio de la línea.
- El nombre y la presentación se editan solo en las líneas a mano.
- El aviso de precio también aparece si el precio de la línea se cambió a propósito.
- Un campo numérico vacío vale 0 y muestra el 0 al salir.
- El enlace a Productos abre en otra pestaña para no perder el presupuesto sin guardar; "Volver a mirar" recarga el catálogo.

## Verificación

- `tsc --noEmit` y eslint de los archivos tocados: sin errores.
- `tsx scripts/check-budget-product-items.ts`: pasa.
- `check:budget-lines`, `check:budget-margin`, `check:budget-real-cost`, `check:agent-budget-editor`, `pnpm harness`: pasan.
- `check:agent-sheet` falla porque lee `components/budgets/create-budget/Header.tsx`, que no existe en el commit base. No es de esta feature.
- Prueba temporal, ya borrada: la tarjeta renderizada en el servidor apagada, con monto y con lista; y react-hook-form sin pantalla para validar por línea, guardar y deshacer.
- El editor del agente tiene su `QueryClientProvider` en `app/layout.tsx`.
- Sin probar en el navegador.

Falta sumar a `package.json`:
`"check:budget-product-items": "tsx scripts/check-budget-product-items.ts",`

## Riesgos

- Si con los productos prendidos y sin cargar nada se descartan los cambios, el interruptor queda prendido con la lista vacía. No afecta lo que se guarda.
- Un producto archivado deja de avisar cambios de precio, porque no viene en `products`.

## Para mirar en pantalla

- 1440 y 390 px, claro y oscuro: líneas del catálogo, a mano y dentro de paquetes; nombres largos.
- Selectores: foco en el buscador, flechas, Enter y Esc; en el celular, la hoja con el teclado abierto.
- Panel lateral del agente: desplazar la lista del selector con la rueda.
- En el celular, cambiar de paso y volver: la lista y el monto siguen.
- Decimales con coma y con punto en cantidad y precio.
- Editar un presupuesto guardado con monto: abre sin cambios; Deshacer en "Productos" y "Lista de productos".
- El enlace a `/dashboard/products` necesita la 85.
