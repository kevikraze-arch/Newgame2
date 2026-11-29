/* Astra Sling Mobile Re-Engagement & Push Service Worker */
const CACHE_VERSION = 'astra-sling-sw-v8';
let reminderTimeout = null;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

async function displayGameNotification(payload = {}) {
  const title = payload.title || '🎯 Astra Sling — Bonus Ready!';
  const options = {
    body: payload.body || 'Your Daily Treasure Chest (+75 🪙) & Free Boosters are waiting!',
    icon: './icon.jpg',
    badge: './icon.jpg',
    tag: payload.tag || 'astra-sling-retention',
    renotify: true,
    vibrate: [110, 50, 140],
    data: {
      url: './?claim=75',
      rewardCoins: payload.rewardCoins || 75
    },
    actions: [
      { action: 'play', title: '🎯 Play & Claim 🪙' }
    ]
  };

  if (payload.timestamp && 'showTrigger' in Notification.prototype && typeof TimestampTrigger !== 'undefined') {
    options.showTrigger = new TimestampTrigger(payload.timestamp);
  }

  return self.registration.showNotification(title, options);
}

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || !msg.type) return;

  if (msg.type === 'SHOW_NOW') {
    event.waitUntil(displayGameNotification(msg.payload));
  } else if (msg.type === 'SCHEDULE_REMINDER') {
    if (reminderTimeout) clearTimeout(reminderTimeout);
    const delayMs = Math.max(5000, msg.delayMs || 45000);

    // Use OS-level TimestampTrigger when available on Android Chrome, otherwise SW timer
    if ('showTrigger' in Notification.prototype && typeof TimestampTrigger !== 'undefined') {
      event.waitUntil(
        displayGameNotification({
          ...msg.payload,
          timestamp: Date.now() + delayMs
        })
      );
    } else {
      reminderTimeout = setTimeout(() => {
        displayGameNotification(msg.payload);
      }, delayMs);
    }
  } else if (msg.type === 'CANCEL_REMINDERS') {
    if (reminderTimeout) {
      clearTimeout(reminderTimeout);
      reminderTimeout = null;
    }
  }
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(displayGameNotification(payload));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rewardCoins = (event.notification.data && event.notification.data.rewardCoins) || 75;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'CLAIM_NOTIFICATION_REWARD', coins: rewardCoins });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(`./?claim=${rewardCoins}`);
      }
      return null;
    })
  );
});
