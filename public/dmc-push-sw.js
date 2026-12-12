/* DMC Group admin web-push service worker. Keep this file at the domain root. */
self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = typeof payload.title === "string" && payload.title.trim()
    ? payload.title
    : "طلب جديد | DMC GROUP";
  const options = {
    body: typeof payload.body === "string" && payload.body.trim()
      ? payload.body
      : "وصل طلب جديد عبر الموقع. افتح لوحة الإدارة للاطلاع عليه.",
    icon: "/favicon-48.png",
    badge: "/favicon-48.png",
    dir: "rtl",
    lang: "ar",
    tag: typeof payload.tag === "string" ? payload.tag : "dmc-new-enquiry",
    renotify: true,
    data: { url: typeof payload.url === "string" ? payload.url : "/admin/enquiries" }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const requestedUrl = event.notification.data && event.notification.data.url;
  const targetUrl = new URL(
    typeof requestedUrl === "string" ? requestedUrl : "/admin/enquiries",
    self.location.origin
  );

  if (targetUrl.origin !== self.location.origin) return;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) {
        if ("navigate" in client && client.url !== targetUrl.href) await client.navigate(targetUrl.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(targetUrl.href);
  })());
});

self.addEventListener("pushsubscriptionchange", event => {
  // The admin can re-enable notifications from the dashboard if the browser
  // rotates an expired push subscription.
  event.waitUntil(self.registration.showNotification("DMC GROUP", {
    body: "يرجى إعادة تفعيل إشعارات الطلبات من لوحة الإدارة.",
    icon: "/favicon-48.png",
    badge: "/favicon-48.png",
    dir: "rtl",
    lang: "ar",
    tag: "dmc-push-subscription-refresh"
  }));
});
