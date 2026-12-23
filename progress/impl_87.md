# Feature 87: inicio con accesos directos

## Archivos

- `app/page.tsx`: el admin ve `AdminHome`. USER y visitantes, sin cambios.
- `components/home/home-shortcuts.ts`: acciones diarias y resto de las secciones.
- `components/home/admin-home.tsx`: la pantalla (Server Component).

## Decisiones

- Visitas, Trabajos, Panda y Formularios salen de `dashboard-nav.ts` (título,
  icono y badge). "Nuevo presupuesto" y "Nueva factura" no están en la barra
  lateral, así que van escritos acá.
- El resto es `dashboardNavGroups` menos lo diario. "Productos" (85) aparece
  solo cuando se agregue a esa lista. El grupo Web queda vacío y no se muestra.
- Generador y Facturación siguen abajo: son los listados, no el alta.
- "Inicio" (`/dashboard`) se muestra como "Hoy en Bambú", el título de esa
  página, porque la pantalla nueva también es un inicio.
- El número de Formularios es `WebFormsNavBadge`, el único componente cliente.
  Como en la barra lateral, también dispara la lectura de respuestas del buzón
  (cada 3 minutos como mucho), que antes no corría en "/".

## Verificación

- `pnpm exec tsc --noEmit`: sin errores.
- `pnpm exec eslint app/page.tsx components/home`: sin errores.
- Script temporal con tsx (borrado): los 13 accesos tienen su `page.tsx`, no hay
  repetidos con lo diario, y 2026-12-24T02:00Z se muestra "Miércoles 23 de diciembre".
- No se corrió build ni navegador (lo hace el integrador).

## Para mirar en pantalla

- 1440 px (seis tarjetas diarias en una fila) y 390 px (dos columnas), claro y oscuro.
- "Presupuestos oficiales" a 390 px: puede ocupar dos líneas.
- Número de Formularios en la esquina de su tarjeta.
- App instalada: que los tabs no tapen la última fila y que no sobre scroll (el
  alto mínimo descuenta los 5rem de la barra de arriba y `--bottom-tabs-space`).
- Foco con teclado, y las vistas de USER y sin sesión.

## Riesgos y pendientes

- En la app instalada, "/" no coincide con ningún tab y queda marcado "Más"; ya
  pasaba antes. Se arregla en `components/nav/bottom-tabs.tsx`, fuera de esta feature.
- Si cambia la URL de Visitas, Trabajos o Formularios en la barra lateral, hay
  que cambiarla también en `home-shortcuts.ts`; si no, bajan al resto de secciones.
