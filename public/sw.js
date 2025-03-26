self.addEventListener("push", function (event) {
  const data = event.data?.json() || {};
  const title = data.title || "New Notification";
  const options = {
    body: data.body || "You have a new message.",
    icon: "/icons/icon-192x192.png", // optional, update this path if needed
    badge: "/icons/badge.png", // optional, update this path if needed
    data: data.url || "/", // optional: URL to open when notification is clicked
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data || "/"));
});
