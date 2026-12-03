/* App del panel de Tiendo: permite instalar el panel en el teléfono o la computadora y muestra los
   avisos de citas nuevas aunque el panel esté cerrado. No guarda páginas ni datos. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => { /* sin caché */ });

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { /* aviso sin datos: se muestra el texto general */ }
  e.waitUntil(self.registration.showNotification(d.titulo || "Tienes una cita nueva", {
    body: d.texto || "Abre tu panel para verla.",
    icon: "/img/icono-192.png",
    badge: "/img/insignia.png",
    tag: d.tag || "eu-cita",
    renotify: true,
    data: { url: d.url || "/panel/#agenda" },
  }));
});

// Al tocar el aviso: si el panel ya está abierto se le pasa el foco; si no, se abre en la Agenda.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/panel/#agenda";
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const abierta = ventanas.find((c) => new URL(c.url).pathname.startsWith("/panel"));
    if (abierta) {
      abierta.postMessage({ eu: "aviso", url });
      return abierta.focus();
    }
    return self.clients.openWindow(url);
  })());
});
