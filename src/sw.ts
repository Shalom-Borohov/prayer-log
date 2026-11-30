import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { todayNotification } from './sw/notification'
import { openToday } from './sw/openToday'

declare let self: ServiceWorkerGlobalScope

const SKIP_WAITING = 'SKIP_WAITING'

const REMINDER_TAG = 'reminder'

const APP_SHELL = 'index.html'

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL(APP_SHELL)))

self.addEventListener('message', (event) => {
  if (event.data?.type === SKIP_WAITING) {
    void self.skipWaiting()
  }
})

async function showReminder() {
  const { title, body } = await todayNotification()

  await self.registration.showNotification(title, { body, tag: REMINDER_TAG })
}

self.addEventListener('push', (event) => {
  event.waitUntil(showReminder())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openToday(self.clients, self.registration.scope))
})
