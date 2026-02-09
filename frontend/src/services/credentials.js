/**
 * Verifiable Credentials Service
 * Implements W3C VC/VP standards for self-sovereign identity
 */

import { createVerifiableCredentialJwt, createVerifiablePresentationJwt } from 'did-jwt-vc';
import { ES256KSigner } from 'did-jwt';
import { get, set } from 'idb-keyval';
import { loadWallet } from './wallet';

const VC_STORAGE_KEY = 'verifiable_credentials';
const UIN_PREFIX = 'SLUDI'; // Sri Lanka Unified Digital Identity

/**
 * Generate UIN (Unique Identification Number) similar to SLUDI
 */
function generateUIN(did) {
    // Extract hash from DID
    const hash = did.split(':').pop();
    // Create SLUDI-like format: SLUDI-XXXX-XXXX-XXXX
    const uin = `${UIN_PREFIX}-${hash.substring(0, 4)}-${hash.substring(4, 8)}-${hash.substring(8, 12)}`.toUpperCase();
    return uin;
}

/**
 * Create Verifiable Credential for biometric identity
 */
export async function createBiometricVC(password, userData) {
    try {
        const { wallet } = await loadWallet(password);

        // Create DID from wallet address
        const did = `did:ethr:${wallet.address}`;
        const uin = generateUIN(did);

        // Create signer
        const signer = ES256KSigner(wallet.privateKey.slice(2)); // Remove '0x' prefix

        // Credential subject
        const credentialSubject = {
            id: did,
            uin: uin,
            username: userData.username,
            biometricHash: userData.biometricHash,
            did: userData.did,
            registeredAt: userData.registeredAt || new Date().toISOString(),
            // Additional SLUDI-like fields
            idType: 'BiometricDigitalIdentity',
            country: 'LK', // Sri Lanka
            verified: true
        };

        // VC payload
        const vcPayload = {
            sub: did,
            nbf: Math.floor(Date.now() / 1000), // Not before (now)
            vc: {
                '@context': [
                    'https://www.w3.org/2018/credentials/v1',
                    'https://www.w3.org/2018/credentials/examples/v1'
                ],
                type: ['VerifiableCredential', 'BiometricIdentityCredential'],
                credentialSubject
            }
        };

        // Create JWT
        const vcJwt = await createVerifiableCredentialJwt(vcPayload, {
            did,
            signer
        });

        // Store VC
        const storedVC = {
            jwt: vcJwt,
            payload: vcPayload,
            did,
            uin,
            createdAt: new Date().toISOString()
        };

        await set(VC_STORAGE_KEY, storedVC);

        console.log('[VC] Created Verifiable Credential:', uin);

        return storedVC;
    } catch (error) {
        console.error('[VC] Error creating VC:', error);
        throw error;
    }
}

/**
 * Get stored Verifiable Credential
 */
export async function getStoredVC() {
    return await get(VC_STORAGE_KEY);
}

/**
 * Check if VC exists
 */
export async function hasVC() {
    const vc = await get(VC_STORAGE_KEY);
    return !!vc;
}

/**
 * Create Verifiable Presentation (for offline proof)
 */
export async function createVerifiablePresentation(password, challenge = null) {
    try {
        const { wallet } = await loadWallet(password);
        const storedVC = await getStoredVC();

        if (!storedVC) {
            throw new Error('No Verifiable Credential found');
        }

        const did = `did:ethr:${wallet.address}`;
        const signer = ES256KSigner(wallet.privateKey.slice(2));

        // VP payload
        const vpPayload = {
            vp: {
                '@context': ['https://www.w3.org/2018/credentials/v1'],
                type: ['VerifiablePresentation'],
                verifiableCredential: [storedVC.jwt]
            }
        };

        // Add challenge if provided (for anti-replay)
        if (challenge) {
            vpPayload.nonce = challenge;
        }

        // Add timestamp
        vpPayload.nbf = Math.floor(Date.now() / 1000);
        vpPayload.exp = Math.floor(Date.now() / 1000) + 3600; // Valid for 1 hour

        // Create VP JWT
        const vpJwt = await createVerifiablePresentationJwt(vpPayload, {
            did,
            signer,
            challenge
        });

        console.log('[VP] Created Verifiable Presentation');

        return {
            jwt: vpJwt,
            payload: vpPayload,
            did,
            uin: storedVC.uin,
            createdAt: new Date().toISOString(),
            expiresAt: new Date((vpPayload.exp) * 1000).toISOString()
        };
    } catch (error) {
        console.error('[VP] Error creating VP:', error);
        throw error;
    }
}

/**
 * Decode JWT (without verification)
 */
export function decodeJWT(jwt) {
    try {
        const parts = jwt.split('.');
        if (parts.length !== 3) {
            throw new Error('Invalid JWT format');
        }

        const payload = JSON.parse(atob(parts[1]));
        return payload;
    } catch (error) {
        console.error('[JWT] Error decoding JWT:', error);
        throw error;
    }
}

/**
 * Get credential summary for display
 */
export async function getCredentialSummary() {
    const vc = await getStoredVC();

    if (!vc) {
        return null;
    }

    const decoded = decodeJWT(vc.jwt);

    return {
        uin: vc.uin,
        did: vc.did,
        username: decoded.vc.credentialSubject.username,
        idType: decoded.vc.credentialSubject.idType,
        country: decoded.vc.credentialSubject.country,
        issuedAt: new Date(decoded.nbf * 1000).toISOString(),
        verified: decoded.vc.credentialSubject.verified
    };
}
