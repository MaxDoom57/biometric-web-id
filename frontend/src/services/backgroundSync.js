/**
 * Background Sync Service
 * Handles synchronization of offline actions to blockchain
 */

import {
    getPendingItems,
    updateQueueItemStatus,
    removeFromQueue,
    updateSyncStatus,
    shouldRetry,
    calculateBackoffDelay
} from './syncQueue';

const BACKEND_URL = 'http://localhost:8000';
const BATCH_SIZE = 10; // Process 10 items at a time

/**
 * Sync pending proofs to blockchain
 */
export async function syncPendingProofs() {
    console.log('[BACKGROUND SYNC] Starting sync...');

    try {
        // Check if online
        if (!navigator.onLine) {
            console.log('[BACKGROUND SYNC] Offline, skipping sync');
            return { success: false, reason: 'offline' };
        }

        // Get pending items
        const pendingItems = await getPendingItems();

        if (pendingItems.length === 0) {
            console.log('[BACKGROUND SYNC] No pending items');
            return { success: true, synced: 0 };
        }

        console.log(`[BACKGROUND SYNC] Found ${pendingItems.length} pending items`);

        // Filter items that should be retried
        const itemsToSync = pendingItems.filter(item => shouldRetry(item));

        if (itemsToSync.length === 0) {
            console.log('[BACKGROUND SYNC] No items ready for retry');
            return { success: true, synced: 0 };
        }

        // Process in batches
        const batches = [];
        for (let i = 0; i < itemsToSync.length; i += BATCH_SIZE) {
            batches.push(itemsToSync.slice(i, i + BATCH_SIZE));
        }

        let totalSynced = 0;
        let totalFailed = 0;

        for (const batch of batches) {
            const results = await syncBatch(batch);
            totalSynced += results.synced;
            totalFailed += results.failed;
        }

        // Update sync status
        await updateSyncStatus({
            lastSync: new Date().toISOString(),
            lastSuccess: totalSynced > 0 ? new Date().toISOString() : null,
            isOnline: true
        });

        console.log(`[BACKGROUND SYNC] Complete: ${totalSynced} synced, ${totalFailed} failed`);

        return {
            success: true,
            synced: totalSynced,
            failed: totalFailed
        };

    } catch (error) {
        console.error('[BACKGROUND SYNC] Error:', error);

        await updateSyncStatus({
            lastSync: new Date().toISOString(),
            lastError: error.message,
            isOnline: navigator.onLine
        });

        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Sync a batch of items
 */
async function syncBatch(items) {
    let synced = 0;
    let failed = 0;

    for (const item of items) {
        try {
            // Mark as retrying
            await updateQueueItemStatus(item.uuid, 'retrying');

            // Call backend API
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
                const result = await response.json();

                // Mark as synced
                await updateQueueItemStatus(item.uuid, 'synced');

                // Remove from queue after successful sync
                setTimeout(() => removeFromQueue(item.uuid), 5000);

                synced++;
                console.log(`[BACKGROUND SYNC] Synced ${item.uuid}:`, result);
            } else {
                const error = await response.text();
                throw new Error(`HTTP ${response.status}: ${error}`);
            }

        } catch (error) {
            console.error(`[BACKGROUND SYNC] Failed to sync ${item.uuid}:`, error);

            // Check if max retries reached
            if (item.retries >= 5) {
                await updateQueueItemStatus(item.uuid, 'failed', error.message);
                failed++;
            } else {
                await updateQueueItemStatus(item.uuid, 'pending', error.message);

                // Schedule retry with exponential backoff
                const delay = calculateBackoffDelay(item.retries);
                console.log(`[BACKGROUND SYNC] Will retry ${item.uuid} in ${delay}ms`);
            }
        }
    }

    return { synced, failed };
}

/**
 * Force immediate sync
 */
export async function forceSyncNow() {
    console.log('[BACKGROUND SYNC] Force sync triggered');
    return await syncPendingProofs();
}

/**
 * Setup periodic sync (fallback for browsers without Background Sync API)
 */
export function setupPeriodicSync(intervalMs = 60000) {
    // Sync every minute when online
    setInterval(async () => {
        if (navigator.onLine) {
            await syncPendingProofs();
        }
    }, intervalMs);

    // Sync when coming back online
    window.addEventListener('online', async () => {
        console.log('[BACKGROUND SYNC] Network online, triggering sync');
        await updateSyncStatus({ isOnline: true });
        await syncPendingProofs();
    });

    // Update status when going offline
    window.addEventListener('offline', async () => {
        console.log('[BACKGROUND SYNC] Network offline');
        await updateSyncStatus({ isOnline: false });
    });

    console.log('[BACKGROUND SYNC] Periodic sync setup complete');
}

/**
 * Check sync health
 */
export async function checkSyncHealth() {
    const pendingItems = await getPendingItems();
    const oldItems = pendingItems.filter(item => {
        const age = Date.now() - new Date(item.timestamp).getTime();
        return age > 3600000; // Older than 1 hour
    });

    return {
        healthy: oldItems.length === 0,
        pendingCount: pendingItems.length,
        oldItemsCount: oldItems.length,
        isOnline: navigator.onLine
    };
}
