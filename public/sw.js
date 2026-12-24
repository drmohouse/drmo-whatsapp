// Shows an alert for a new message, even when the site is closed.
self.addEventListener("push", (event) => {
  const { title, body, chatId } = event.data.json();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Stay quiet only when the inbox itself is in front of the user.
      if (windows.some((w) => w.focused && new URL(w.url).pathname === "/")) return;
      await self.registration.showNotification(title, {
        body,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: chatId,
        renotify: true,
        data: { chatId },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { chatId } = event.notification.data;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).pathname === "/"); // the inbox, not a login or file tab
      if (!open) return self.clients.openWindow(`/?chat=${encodeURIComponent(chatId)}`);
      open.postMessage({ chatId });
      return open.focus();
    })(),
  );
});
