/**
 * Service Worker for Background Sync
 * Handles offline caching and background blockchain synchronization
 */

const CACHE_NAME = 'biometric-web-id-v1';
const BACKEND_URL = 'http://localhost:8000';

// Files to cache for offline use
const STATIC_CACHE = [
    '/',
    '/index.html',
    '/manifest.json'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installing...');

    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('[Service Worker] Caching static assets');
            return cache.addAll(STATIC_CACHE);
        })
    );

    // Activate immediately
    self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activating...');

    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );

    // Take control immediately
    return self.clients.claim();
});

// Fetch event - network first, fallback to cache
self.addEventListener('fetch', (event) => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // Clone the response
                const responseToCache = response.clone();

                // Cache successful responses
                if (response.status === 200) {
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseToCache);
                    });
                }

                return response;
            })
            .catch(() => {
                // Network failed, try cache
                return caches.match(event.request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }

                    // Return offline page for navigation requests
                    if (event.request.mode === 'navigate') {
                        return caches.match('/index.html');
                    }
                });
            })
    );
});

// Background Sync event - sync offline actions to blockchain
self.addEventListener('sync', (event) => {
    console.log('[Service Worker] Background sync event:', event.tag);

    if (event.tag === 'blockchain-sync') {
        event.waitUntil(syncToBlockchain());
    }
});

/**
 * Sync pending proofs to blockchain
 */
async function syncToBlockchain() {
    try {
        console.log('[Service Worker] Starting blockchain sync...');

        // Open IndexedDB to get pending items
        const db = await openIndexedDB();
        const queue = await getFromDB(db, 'blockchain_sync_queue');

        if (!queue || queue.length === 0) {
            console.log('[Service Worker] No pending items to sync');
            return;
        }

        console.log(`[Service Worker] Found ${queue.length} items to sync`);

        // Filter pending items
        const pendingItems = queue.filter(
            item => item.status === 'pending' || item.status === 'retrying'
        );

        // Sync each item
        for (const item of pendingItems) {
            try {
                const response = await fetch(`${BACKEND_URL}/sync-proofs`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        uuid: item.uuid,
                        vp_hash: item.vp_hash,
                        proof_type: item.proof_type,
                        did: item.did,
                        uin: item.uin,
                        timestamp: item.timestamp,
                        metadata: item.metadata
                    })
                });

                if (response.ok) {
                    console.log(`[Service Worker] Synced ${item.uuid}`);

                    // Update item status in IndexedDB
                    item.status = 'synced';
                    item.syncedAt = new Date().toISOString();
                    await updateInDB(db, 'blockchain_sync_queue', queue);
                } else {
                    console.error(`[Service Worker] Failed to sync ${item.uuid}:`, response.status);
                    item.retries = (item.retries || 0) + 1;
                    item.status = item.retries >= 5 ? 'failed' : 'pending';
                    await updateInDB(db, 'blockchain_sync_queue', queue);
                }
            } catch (error) {
                console.error(`[Service Worker] Error syncing ${item.uuid}:`, error);
                item.retries = (item.retries || 0) + 1;
                item.status = item.retries >= 5 ? 'failed' : 'pending';
                await updateInDB(db, 'blockchain_sync_queue', queue);
            }
        }

        console.log('[Service Worker] Blockchain sync complete');

    } catch (error) {
        console.error('[Service Worker] Blockchain sync error:', error);
        throw error;
    }
}

/**
 * Open IndexedDB
 */
function openIndexedDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('keyval-store', 1);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('keyval')) {
                db.createObjectStore('keyval');
            }
        };
    });
}

/**
 * Get data from IndexedDB
 */
function getFromDB(db, key) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['keyval'], 'readonly');
        const store = transaction.objectStore('keyval');
        const request = store.get(key);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
    });
}

/**
 * Update data in IndexedDB
 */
function updateInDB(db, key, value) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['keyval'], 'readwrite');
        const store = transaction.objectStore('keyval');
        const request = store.put(value, key);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
    });
}

// Message event - handle messages from clients
self.addEventListener('message', (event) => {
    console.log('[Service Worker] Message received:', event.data);

    if (event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }

    if (event.data.type === 'FORCE_SYNC') {
        syncToBlockchain().then(() => {
            event.ports[0].postMessage({ success: true });
        }).catch((error) => {
            event.ports[0].postMessage({ success: false, error: error.message });
        });
    }
});

console.log('[Service Worker] Loaded');
