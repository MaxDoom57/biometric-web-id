/**
 * Offline Proof Service
 * Generates QR codes for offline identity verification
 */

import QRCode from 'qrcode';
import { createVerifiablePresentation, getCredentialSummary } from './credentials';
import { queueProofForSync } from './syncQueue';

/**
 * Generate offline proof with QR code
 */
export async function generateOfflineProof(password, options = {}) {
    try {
        const {
            challenge = null,
            purpose = 'authentication',
            includeTimestamp = true
        } = options;

        // Create Verifiable Presentation
        const vp = await createVerifiablePresentation(password, challenge);

        // Get credential summary
        const summary = await getCredentialSummary();

        // Create proof data
        const proofData = {
            type: 'VerifiablePresentation',
            version: '1.0',
            vp: vp.jwt,
            did: vp.did,
            uin: vp.uin,
            purpose,
            timestamp: includeTimestamp ? new Date().toISOString() : null,
            expiresAt: vp.expiresAt,
            // Metadata for quick verification
            metadata: {
                username: summary?.username,
                idType: summary?.idType,
                country: summary?.country
            }
        };

        // Convert to JSON string
        const proofJson = JSON.stringify(proofData);

        // Generate QR code
        const qrDataUrl = await QRCode.toDataURL(proofJson, {
            errorCorrectionLevel: 'H',
            type: 'image/png',
            width: 400,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });

        console.log('[OFFLINE PROOF] Generated proof QR code');

        // Queue for blockchain sync
        try {
            await queueProofForSync({
                vp,
                did: vp.did,
                uin: vp.uin,
                proofData,
                summary
            });
            console.log('[OFFLINE PROOF] Queued for blockchain sync');
        } catch (syncError) {
            console.warn('[OFFLINE PROOF] Failed to queue for sync:', syncError);
            // Don't fail proof generation if queueing fails
        }

        return {
            qrCode: qrDataUrl,
            proofData,
            vp,
            summary
        };
    } catch (error) {
        console.error('[OFFLINE PROOF] Error generating proof:', error);
        throw error;
    }
}

/**
 * Generate compact proof (smaller QR code)
 */
export async function generateCompactProof(password) {
    try {
        const vp = await createVerifiablePresentation(password);

        // Compact format - just the essentials
        const compactData = {
            v: '1.0', // version
            t: 'vp', // type
            j: vp.jwt, // JWT
            u: vp.uin, // UIN
            e: Math.floor(new Date(vp.expiresAt).getTime() / 1000) // expiry timestamp
        };

        const compactJson = JSON.stringify(compactData);

        const qrDataUrl = await QRCode.toDataURL(compactJson, {
            errorCorrectionLevel: 'M',
            type: 'image/png',
            width: 300,
            margin: 1
        });

        console.log('[OFFLINE PROOF] Generated compact proof');

        return {
            qrCode: qrDataUrl,
            proofData: compactData,
            size: compactJson.length
        };
    } catch (error) {
        console.error('[OFFLINE PROOF] Error generating compact proof:', error);
        throw error;
    }
}

/**
 * Verify offline proof (for verifier app)
 */
export function verifyOfflineProof(proofJson) {
    try {
        const proofData = typeof proofJson === 'string' ? JSON.parse(proofJson) : proofJson;

        // Check expiry
        if (proofData.expiresAt) {
            const expiryTime = new Date(proofData.expiresAt).getTime();
            const now = Date.now();

            if (now > expiryTime) {
                return {
                    valid: false,
                    error: 'Proof has expired',
                    expiresAt: proofData.expiresAt
                };
            }
        }

        // Basic validation
        if (!proofData.vp || !proofData.did || !proofData.uin) {
            return {
                valid: false,
                error: 'Invalid proof format'
            };
        }

        // In a real verifier, you would:
        // 1. Verify the JWT signature
        // 2. Check the DID document
        // 3. Validate the credential chain
        // 4. Check revocation status

        return {
            valid: true,
            did: proofData.did,
            uin: proofData.uin,
            metadata: proofData.metadata,
            timestamp: proofData.timestamp,
            expiresAt: proofData.expiresAt
        };
    } catch (error) {
        return {
            valid: false,
            error: error.message
        };
    }
}

/**
 * Generate proof for specific use case
 */
export async function generateProofForUseCase(password, useCase) {
    const useCaseConfigs = {
        'age_verification': {
            purpose: 'age_verification',
            challenge: 'age_check_' + Date.now()
        },
        'identity_verification': {
            purpose: 'identity_verification',
            challenge: 'id_check_' + Date.now()
        },
        'access_control': {
            purpose: 'access_control',
            challenge: 'access_' + Date.now()
        },
        'university_enrollment': {
            purpose: 'university_enrollment',
            challenge: 'uni_enroll_' + Date.now()
        },
        'government_service': {
            purpose: 'government_service',
            challenge: 'gov_service_' + Date.now()
        }
    };

    const config = useCaseConfigs[useCase] || {
        purpose: useCase,
        challenge: useCase + '_' + Date.now()
    };

    return await generateOfflineProof(password, config);
}

/**
 * Export proof data for sharing
 */
export function exportProofData(proofData) {
    const exportData = {
        ...proofData,
        exportedAt: new Date().toISOString(),
        format: 'W3C-VC-VP-1.0'
    };

    return {
        json: JSON.stringify(exportData, null, 2),
        blob: new Blob([JSON.stringify(exportData)], { type: 'application/json' }),
        filename: `proof_${proofData.uin}_${Date.now()}.json`
    };
}

/**
 * Check if user is offline
 */
export function isOffline() {
    return !navigator.onLine;
}

/**
 * Get offline status message
 */
export function getOfflineStatus() {
    return {
        offline: isOffline(),
        message: isOffline()
            ? 'You are offline. Offline proofs will still work!'
            : 'You are online.',
        canGenerateProof: true // Always true - works offline!
    };
}
