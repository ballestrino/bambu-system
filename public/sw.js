// Service worker de Bambú: solo muestra los avisos (Web Push) y abre lo que
// corresponde al tocarlos. No intercepta pedidos ni guarda nada en caché.

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const readPayload = (event) => {
  try {
    return event.data ? event.data.json() : {};
  } catch {
    return { body: event.data ? event.data.text() : "" };
  }
};

// iOS pide mostrar un aviso por cada push: uno sin aviso puede costar la
// suscripción. El servidor solo manda cuando el navegador no estaba mirando.
self.addEventListener("push", (event) => {
  const payload = readPayload(event);
  event.waitUntil(
    self.registration.showNotification(payload.title || "Bambú", {
      body: payload.body || "",
      tag: payload.tag,
      data: { url: payload.url || "/dashboard/agent" },
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
    })
  );
});

// Tocar el aviso: si la app ya está abierta, la trae y la lleva a la
// conversación; si no, la abre ahí.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/dashboard/agent", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (!client.url.startsWith(self.location.origin)) continue;
        try {
          const focused = await client.focus();
          await (focused || client).navigate(url);
          return;
        } catch {
          // Una ventana que el service worker no controla no se puede mover.
        }
      }
      await self.clients.openWindow(url);
    })()
  );
});
