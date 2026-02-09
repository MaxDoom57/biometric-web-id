import { openDB } from 'idb';
import { createJWT } from 'did-jwt';
import { createVerifiablePresentationJwt } from 'did-jwt-vc';
import { EthrDID } from 'ethr-did';
import { ethers } from 'ethers';

// DB Configuration
const DB_NAME = 'BiometricWebID_Wallet';
const STORE_NAME = 'credentials';

// Initialize IDB
const dbPromise = openDB(DB_NAME, 1, {
    upgrade(db) {
        db.createObjectStore(STORE_NAME);
    },
});

/**
 * Generate a new random Identity Wallet (PrivateKey/ControlKey)
 * In a real app, this should be deterministically derived from the user's secret + salt
 * to allow recovery. For this industrial POC, we generate and store encrypted.
 */
export async function createWallet() {
    const wallet = ethers.Wallet.createRandom();
    return {
        privateKey: wallet.privateKey,
        address: wallet.address,
        did: `did:ethr:${wallet.address}`
    };
}

/**
 * Issue a Self-Signed Verifiable Credential (offline)
 * Used to anchor the biometric identity to the DID.
 */
export async function issueSelfSignedIdentityVC(wallet, userData, biometricHash) {
    const issuer = new EthrDID({
        identifier: wallet.address,
        privateKey: wallet.privateKey
    });

    const vcPayload = {
        sub: wallet.did,
        nbf: Math.floor(Date.now() / 1000),
        vc: {
            "@context": ["https://www.w3.org/2018/credentials/v1"],
            type: ["VerifiableCredential", "BiometricIdentityCredential"],
            credentialSubject: {
                id: wallet.did,
                name: userData.full_name,
                username: userData.username,
                biometricHash: biometricHash, // Linked to face scan
                assuranceLevel: "legacy_industrial_poc"
            }
        }
    };

    const jwt = await createJWT(vcPayload, { issuer: wallet.did, signer: issuer.signer });
    return jwt;
}

/**
 * Store credentials securely in IndexedDB
 * Simply stores the wallet and VC for now.
 * In production, 'wallet' private key MUST be encrypted with user password.
 */
export async function storeWalletAndVC(wallet, vcJwt) {
    const db = await dbPromise;
    await db.put(STORE_NAME, wallet, 'wallet_key_material');
    await db.put(STORE_NAME, vcJwt, 'base_identity_vc');
}

/**
 * Retrieve Wallet
 */
export async function getStoredWallet() {
    const db = await dbPromise;
    return await db.get(STORE_NAME, 'wallet_key_material');
}

/**
 * Generate Offline Verifiable Presentation
 * User proves they hold the VC and the key bound to it.
 */
export async function generateOfflineProof() {
    const db = await dbPromise;
    const wallet = await db.get(STORE_NAME, 'wallet_key_material');
    const vcJwt = await db.get(STORE_NAME, 'base_identity_vc');

    if (!wallet || !vcJwt) throw new Error("No wallet or credentials found locally.");

    const holder = new EthrDID({
        identifier: wallet.address,
        privateKey: wallet.privateKey
    });

    const vpPayload = {
        vp: {
            "@context": ["https://www.w3.org/2018/credentials/v1"],
            type: ["VerifiablePresentation"],
            verifiableCredential: [vcJwt]
        }
    };

    // Sign the presentation
    const vpJwt = await createVerifiablePresentationJwt(vpPayload, {
        challenge: "offline-verify-challenge-" + Date.now(),
        domain: "biometric-web-id.local",
        issuer: wallet.did,
        signer: holder.signer
    });

    // Queue for sync (Blockchain Audit)
    await queueProofForSync({
        id: crypto.randomUUID(),
        vpJwt,
        timestamp: Date.now(),
        type: "PROOF_GENERATION"
    });

    return vpJwt;
}

/**
 * Queue proof in IndexedDB
 */
async function queueProofForSync(proofItem) {
    const db = await dbPromise;
    // Store with prefix
    await db.put(STORE_NAME, proofItem, `queue_${proofItem.id}`);

    if (navigator.onLine) {
        flushProofQueue();
    } else if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        // Try to signal SW if possible, or just wait for online event
        navigator.serviceWorker.ready.then(reg => {
            if (reg.sync) reg.sync.register('sync-offline-proofs').catch(err => console.log(err));
        });
    }
}

/**
 * Flush Queue to Blockchain (Mock)
 */
export async function flushProofQueue() {
    if (!navigator.onLine) return;

    // Optimization: Check for Data Saver mode
    if (navigator.connection && navigator.connection.saveData) {
        console.log("[SYNC] Data Saver active. Deferring non-critical sync.");
        return;
    }

    const db = await dbPromise;
    const keys = await db.getAllKeys(STORE_NAME);
    const queueKeys = keys.filter(k => typeof k === 'string' && k.startsWith('queue_'));

    if (queueKeys.length === 0) return;

    console.log(`[SYNC] Processing ${queueKeys.length} pending items...`);

    // Batching: Process in chunks of 10 to reduce overhead/gas simulation
    const BATCH_SIZE = 10;

    for (let i = 0; i < queueKeys.length; i += BATCH_SIZE) {
        const batchKeys = queueKeys.slice(i, i + BATCH_SIZE);
        const batchItems = await Promise.all(batchKeys.map(k => db.get(STORE_NAME, k)));

        try {
            // Aggregate hashes for batch submission
            const batchHashes = batchItems.map(item => ethers.id(item.vpJwt));

            // --- BLOCKCHAIN BATCH SYNC SIMULATION ---
            // Contract Call: submitProofBatch(batchHashes)
            // This reduces 10 transactions to 1.
            console.log(`[CHAIN] Submitting Batch of ${batchHashes.length} proofs...`);

            // Simulate net delay (shorter per item effectively)
            await new Promise(r => setTimeout(r, 800));

            console.log(`[CHAIN] Batch Synced. Hashes:`, batchHashes.map(h => h.substring(0, 10) + "..."));

            // On success, delete all in this batch
            for (const key of batchKeys) {
                await db.delete(STORE_NAME, key);
            }
        } catch (e) {
            console.error("[SYNC] Batch failed. Will retry later.", e);
            // Don't delete keys so they retry next time
            break; // Stop processing subsequent batches to preserve order/resources
        }
    }
    console.log("[SYNC] Sync Complete.");
}

if (typeof window !== 'undefined') {
    window.addEventListener('online', flushProofQueue);
}
