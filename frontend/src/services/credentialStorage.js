/**
 * Credential Storage Service
 * Manages local storage of credentials and wallet data
 */

import { get, set, del, keys } from 'idb-keyval';

// Storage keys
export const STORAGE_KEYS = {
    WALLET: 'biometric_wallet',
    ENCRYPTED_KEY: 'encrypted_private_key',
    VC: 'verifiable_credentials',
    USER_PROFILE: 'user_profile',
    PROOFS_HISTORY: 'proofs_history'
};

/**
 * Save user profile
 */
export async function saveUserProfile(profile) {
    await set(STORAGE_KEYS.USER_PROFILE, {
        ...profile,
        updatedAt: new Date().toISOString()
    });
}

/**
 * Get user profile
 */
export async function getUserProfile() {
    return await get(STORAGE_KEYS.USER_PROFILE);
}

/**
 * Save proof to history
 */
export async function saveProofToHistory(proof) {
    const history = await get(STORAGE_KEYS.PROOFS_HISTORY) || [];

    const proofRecord = {
        id: Date.now().toString(),
        uin: proof.uin || proof.proofData?.uin,
        purpose: proof.proofData?.purpose || 'general',
        timestamp: new Date().toISOString(),
        expiresAt: proof.vp?.expiresAt || proof.proofData?.expiresAt,
        metadata: proof.summary || proof.proofData?.metadata
    };

    history.unshift(proofRecord);

    // Keep only last 50 proofs
    if (history.length > 50) {
        history.splice(50);
    }

    await set(STORAGE_KEYS.PROOFS_HISTORY, history);

    return proofRecord;
}

/**
 * Get proofs history
 */
export async function getProofsHistory() {
    return await get(STORAGE_KEYS.PROOFS_HISTORY) || [];
}

/**
 * Clear proofs history
 */
export async function clearProofsHistory() {
    await set(STORAGE_KEYS.PROOFS_HISTORY, []);
}

/**
 * Get all storage keys
 */
export async function getAllStorageKeys() {
    return await keys();
}

/**
 * Clear all credential data (use with caution!)
 */
export async function clearAllCredentialData() {
    await del(STORAGE_KEYS.WALLET);
    await del(STORAGE_KEYS.ENCRYPTED_KEY);
    await del(STORAGE_KEYS.VC);
    await del(STORAGE_KEYS.USER_PROFILE);
    await del(STORAGE_KEYS.PROOFS_HISTORY);

    console.log('[STORAGE] All credential data cleared');
}

/**
 * Export all data (for backup)
 */
export async function exportAllData(password) {
    const data = {
        wallet: await get(STORAGE_KEYS.WALLET),
        vc: await get(STORAGE_KEYS.VC),
        profile: await get(STORAGE_KEYS.USER_PROFILE),
        history: await get(STORAGE_KEYS.PROOFS_HISTORY),
        exportedAt: new Date().toISOString(),
        version: '1.0'
    };

    // Note: Encrypted private key is NOT exported for security

    return data;
}

/**
 * Get storage statistics
 */
export async function getStorageStats() {
    const wallet = await get(STORAGE_KEYS.WALLET);
    const vc = await get(STORAGE_KEYS.VC);
    const profile = await get(STORAGE_KEYS.USER_PROFILE);
    const history = await get(STORAGE_KEYS.PROOFS_HISTORY) || [];

    return {
        hasWallet: !!wallet,
        hasVC: !!vc,
        hasProfile: !!profile,
        proofsCount: history.length,
        walletAddress: wallet?.address,
        uin: vc?.uin,
        lastProof: history[0]?.timestamp
    };
}
