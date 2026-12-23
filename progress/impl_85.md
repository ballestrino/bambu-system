# 85 product_catalog: productos y paquetes

## Qué cambió

- Migración `prisma/migrations/20261223130000_default_products`: 34 productos de
  Prolimpio, solo INSERT con `ON CONFLICT ("defaultKey") DO NOTHING`.
- Página `/dashboard/products` (`components/products/`): Productos (búsqueda,
  categoría, los dos precios, proveedor con link, fecha del precio; agregar,
  editar, archivar y restaurar) y Paquetes (`?view=packages`: crear, editar,
  borrar con confirmación, totales sin y con IVA).
- `actions/products/products.ts` y `packages.ts`, `schemas/products.ts`,
  `lib/products/product-price.ts`, `scripts/check-products.ts`.
- `components/dashboard/dashboard-nav.ts`: "Productos" en Precios (y en Más).
- `docs/budget-lines.md`, sección Catálogo.

## Decisiones

- El sin IVA tiene dos decimales y al volver a sumar el IVA podía faltar un
  centavo ($ 229 daba $ 228,99): `grossFromNet` devuelve el entero cuando ese
  entero da el mismo sin IVA.
- La fecha del precio cambia solo si cambia el precio. También la tienen los
  cargados a mano.
- Se agregó restaurar: sin eso archivar era borrar, y la migración no vuelve a
  cargar los de Prolimpio.
- Nombre + presentación no se repite entre los productos sin archivar.
- Un paquete conserva un producto que se archivó después; no se puede sumar uno
  archivado.
- Contrato de `useProductCatalog`: solo se agregaron campos opcionales,
  `ProductDto.archived` y `ProductCatalog.archivedProducts`. `products` sigue
  trayendo solo los que se pueden usar.

## Productos que quedaron afuera

- Hipoclorito de sodio para piscinas, 5 L ($ 266): se superpone con el agua
  lavandina y la tienda lo vende para piscinas.
- La bolsa de 100 x 120 cm quedó, aunque estaba sin stock al leer el precio.

## Verificación

- `prisma migrate deploy` en db85: aplicada.
- `tsc --noEmit`, eslint de lo tocado, `tsx scripts/check-products.ts`,
  `check:budget-lines` y `check:agent-page`: en verde.
- Smoke contra db85 con las acciones reales y la sesión simulada (borrado
  después): sin sesión y con rol USER se rechaza; los 34 precios vuelven al de la
  tienda; repetir la migración inserta 0; crear, editar, archivar y restaurar un
  producto; crear, editar y borrar un paquete; nombres repetidos, producto
  inexistente y archivado rechazados. db85 quedó con los 34 productos.
- Render a HTML de las vistas y los campos, sin errores. No se abrió en el
  navegador.

## Para integrar

- `package.json`: `"check:products": "tsx scripts/check-products.ts",`

## Revisar en el navegador

- 1440 y 390 px, claro y oscuro, las dos vistas. Tabla o tarjetas según el ancho
  del panel (corte en 896 px).
- Diálogo de paquete en el celular: el buscador de productos abre una hoja
  encima del diálogo; probar el scroll y volver.
- En escritorio, scroll con la rueda en la lista del buscador dentro del diálogo.
- Diálogo de producto: escribir con IVA y sin IVA, cambiar el IVA.

## Riesgos

- Los precios son una foto del 2026-12-23: no se actualizan solos.
