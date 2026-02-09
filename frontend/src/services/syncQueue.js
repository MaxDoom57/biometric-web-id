/**
 * Sync Queue Service
 * Manages offline action queue for background blockchain synchronization
 */

import { get, set } from 'idb-keyval';
import { v4 as uuidv4 } from 'uuid';

const SYNC_QUEUE_KEY = 'blockchain_sync_queue';
const SYNC_STATUS_KEY = 'sync_status';

/**
 * Hash data using SHA-256
 */
async function hashData(data) {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(JSON.stringify(data));
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Add proof to sync queue
 */
export async function queueProofForSync(proofData) {
    try {
        const queue = await get(SYNC_QUEUE_KEY) || [];

        // Create queue item
        const queueItem = {
            uuid: uuidv4(),
            vp_hash: await hashData(proofData.vp),
            proof_type: proofData.proofData?.purpose || 'general',
            did: proofData.did || proofData.proofData?.did,
            uin: proofData.uin || proofData.proofData?.uin,
            timestamp: new Date().toISOString(),
            retries: 0,
            status: 'pending',
            metadata: {
                username: proofData.summary?.username || proofData.proofData?.metadata?.username,
                expiresAt: proofData.vp?.expiresAt || proofData.proofData?.expiresAt
            }
        };

        queue.push(queueItem);
        await set(SYNC_QUEUE_KEY, queue);

        console.log('[SYNC QUEUE] Added to queue:', queueItem.uuid);

        // Trigger background sync if available
        if ('serviceWorker' in navigator && 'sync' in registration) {
            const registration = await navigator.serviceWorker.ready;
            await registration.sync.register('blockchain-sync');
            console.log('[SYNC QUEUE] Background sync registered');
        }

        return queueItem;
    } catch (error) {
        console.error('[SYNC QUEUE] Error adding to queue:', error);
        throw error;
    }
}

/**
 * Get sync queue
 */
export async function getSyncQueue() {
    return await get(SYNC_QUEUE_KEY) || [];
}

/**
 * Get pending items from queue
 */
export async function getPendingItems() {
    const queue = await getSyncQueue();
    return queue.filter(item => item.status === 'pending' || item.status === 'retrying');
}

/**
 * Update queue item status
 */
export async function updateQueueItemStatus(uuid, status, error = null) {
    const queue = await getSyncQueue();
    const itemIndex = queue.findIndex(item => item.uuid === uuid);

    if (itemIndex !== -1) {
        queue[itemIndex].status = status;
        queue[itemIndex].lastAttempt = new Date().toISOString();

        if (error) {
            queue[itemIndex].error = error;
        }

        if (status === 'retrying') {
            queue[itemIndex].retries += 1;
        }

        await set(SYNC_QUEUE_KEY, queue);
        console.log(`[SYNC QUEUE] Updated ${uuid} to ${status}`);
    }
}

/**
 * Remove item from queue
 */
export async function removeFromQueue(uuid) {
    const queue = await getSyncQueue();
    const filteredQueue = queue.filter(item => item.uuid !== uuid);
    await set(SYNC_QUEUE_KEY, filteredQueue);
    console.log('[SYNC QUEUE] Removed from queue:', uuid);
}

/**
 * Clear completed items from queue
 */
export async function clearCompletedItems() {
    const queue = await getSyncQueue();
    const activeQueue = queue.filter(item =>
        item.status !== 'synced' && item.status !== 'failed'
    );
    await set(SYNC_QUEUE_KEY, activeQueue);
    console.log('[SYNC QUEUE] Cleared completed items');
}

/**
 * Get sync statistics
 */
export async function getSyncStats() {
    const queue = await getSyncQueue();

    return {
        total: queue.length,
        pending: queue.filter(i => i.status === 'pending').length,
        synced: queue.filter(i => i.status === 'synced').length,
        failed: queue.filter(i => i.status === 'failed').length,
        retrying: queue.filter(i => i.status === 'retrying').length,
        oldestPending: queue
            .filter(i => i.status === 'pending')
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))[0]
    };
}

/**
 * Get sync status
 */
export async function getSyncStatus() {
    return await get(SYNC_STATUS_KEY) || {
        lastSync: null,
        lastSuccess: null,
        lastError: null,
        isOnline: navigator.onLine
    };
}

/**
 * Update sync status
 */
export async function updateSyncStatus(updates) {
    const currentStatus = await getSyncStatus();
    const newStatus = {
        ...currentStatus,
        ...updates,
        updatedAt: new Date().toISOString()
    };
    await set(SYNC_STATUS_KEY, newStatus);
}

/**
 * Calculate exponential backoff delay
 */
export function calculateBackoffDelay(retries) {
    // Exponential backoff: 2^retries * 1000ms, max 5 minutes
    const delay = Math.min(Math.pow(2, retries) * 1000, 300000);
    return delay;
}

/**
 * Check if item should be retried
 */
export function shouldRetry(item, maxRetries = 5) {
    if (item.status === 'synced') return false;
    if (item.retries >= maxRetries) return false;

    // Check if enough time has passed since last attempt
    if (item.lastAttempt) {
        const backoffDelay = calculateBackoffDelay(item.retries);
        const timeSinceLastAttempt = Date.now() - new Date(item.lastAttempt).getTime();
        return timeSinceLastAttempt >= backoffDelay;
    }

    return true;
}
