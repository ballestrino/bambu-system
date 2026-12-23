# Presupuestos por líneas y catálogo de productos

Features 83 a 88 (pedido del usuario, 2026-12-23). Un presupuesto puede tener
varias líneas de equipo, de transporte y de productos.

## Datos

En `BudgetOption`, como JSON (formas en `schemas/budget-lines.ts`):

| Columna | Qué guarda | Sin líneas |
| --- | --- | --- |
| `team` | Las líneas sumadas al equipo principal: rol, personas, horas por visita, hora nominal y, si van distinto que el servicio, su frecuencia | `[]` |
| `transport_items` | Nombre y monto del mes | `NULL`: vale `transportation_cost` |
| `product_items` | Producto, presentación, cantidad, precio sin IVA y paquete | `NULL`: vale `products_price` |

- El equipo principal son los campos de siempre (`employees`,
  `hours_per_visit`, `nominal_hour`, `visits`).
- `null` y `[]` no son lo mismo: `null` es el número suelto y `[]` es $ 0. Quien
  escriba el número suelto tiene que dejar la lista en `null`.
- Con lista, al guardar el número suelto queda igual a la suma.
- Un producto se copia al presupuesto con su nombre y su precio: cambiar el
  catálogo no mueve presupuestos guardados.
- Los precios de productos van sin IVA (Bambú descuenta el de sus compras).

## Cálculo

- `lib/budget-team.ts`: horas del mes, personas y viajes. Nadie calcula
  `visitas × horas × empleados` a mano: deja afuera a las líneas sumadas.
- `lib/budget-lines.ts`: `transportCostOf`, `productsCostOf` y las lecturas del
  JSON.
- `calculateBudgetTotals` ya usa las dos. Aportes, licencia y BSE valen para
  todas las líneas; el piso de costo usa la hora más alta entre la de la línea y
  la de Configuración.
- `components/budgets/common/budget-lines-text.ts`: las líneas en una frase.

- `lib/budget-tickets.ts`: los boletos son una línea más, "Boletos": viajes
  del mes de todo el equipo × el precio de un boleto. "Calcular boletos" pide
  ese precio; un presupuesto nuevo arranca con $ 52.
- `lib/nominal-rate.ts`: de en mano a nominal, `en mano ÷ (1 − aportes
  personales)`. Al lado de cada hora nominal del Generador hay un botón que lo
  calcula y lo carga; Herramientas y Panda usan la misma cuenta. Los aportes
  arrancan en 18,1 % y se pueden cambiar (los recibos de noviembre de 2026 dan
  21,1 %, con el adicional de FONASA).
- El precio del boleto y el % de aportes quedan guardados en el navegador
  (`components/budgets/common/number-preference.ts`), no en la base.

`check:budget-lines` cubre el cálculo y guardar y volver a abrir.

## Oficiales y trabajos

- Una versión oficial guarda sus líneas en `calculationMetadata` (`team`,
  `transportItems`, `productItems`), sin columna propia. Se leen con
  `lib/official-budgets/lines.ts`; una versión de antes no las trae.
- La foto de un trabajo usa los mismos nombres:
  `components/ops/jobs/job-budget-lines.ts`.
- Un oficial con líneas de equipo sumadas nunca es una coincidencia exacta en
  `searchOfficialBudgets`: su precio es de otro equipo que el pedido.

## Catálogo

`Product`, `ProductPackage` y `ProductPackageItem`. Página en
`/dashboard/products` (`?view=packages` abre los paquetes); lectura en
`data/products.ts` y `useProductCatalog`; acciones en `actions/products/`.

- Los productos por defecto entran por la migración
  `20261223130000_default_products`, con los precios de la tienda pública de
  Prolimpio (<https://www.prolimpio.com.uy>) leídos el 2026-12-23. No se
  actualizan solos: se editan a mano.
- La tienda publica con IVA. Se guarda `round(precio / 1.22, 2)` y
  `lib/products/product-price.ts` convierte en los dos sentidos: un precio
  entero con IVA vuelve igual ($ 229 → $ 187,70 → $ 229).
- Los bidones de 5 L incluyen $ 40 (con IVA) del envase retornable.
- `priceCheckedAt` es la fecha del precio: cambia al cargar el producto o al
  cambiarle el precio, no al corregir otro dato.
- Un producto se archiva, no se borra. `products` trae los que se pueden usar;
  los archivados van en `archivedProducts` y siguen en los paquetes que los
  tenían (`archived: true`), pero no se pueden sumar a otro.
- Un paquete se borra: los presupuestos guardan copia de sus productos.

`check:products` cubre la conversión, los schemas y los productos por defecto.
