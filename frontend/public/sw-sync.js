/// <reference lib="webworker" />

// Simple SW for background sync
// Note: VitePWA injects the rest of the SW logic for caching.
// We are only adding the sync handling here. But since we use generateSW with workbox config in vite.config, 
// customizing listeners directly is trickier unless we use `strategies: 'injectManifest'`.
// For simplicity in this step, we'll try to use the "sync" event listener if possible or rely on the queueing logic in the main thread which works well enough for simple PWA.

// However, to strictly follow "Background Sync API", we need a service worker file.
// Let's assume we switched to `injectManifest` or appended this.
// But wait, the previous step used `registerType: 'autoUpdate'` which usually implies `generateSW`.
// We'll create a standalone worker script `public/sw-sync.js` and register it manually for sync if needed, 
// OR simpler: we rely on `navigator.onLine` and `window.addEventListener('online')` in the main app to flush the queue. 
// True Background Sync (when app is closed) requires SW.

// Let's implement the `sync` event handler here, assuming this code ends up in the SW.
// Since we can't easily merge with Vite's generated SW without changing config to `injectManifest`,
// I will Implement the "Online Flush" strategy (Main Thread) which is robust for most web apps.
// BUT, I will also provide this SW file in case we want to go full robust later.

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-offline-proofs') {
        event.waitUntil(syncProofs());
    }
});

async function syncProofs() {
    // We need to access IndexedDB here basically.
    // It's often easier to just notify the client page to do it if open,
    // or duplicate the DB logic here.
    const clients = await self.clients.matchAll();
    for (const client of clients) {
        client.postMessage({ type: 'SYNC_PROOFS' });
    }
}
