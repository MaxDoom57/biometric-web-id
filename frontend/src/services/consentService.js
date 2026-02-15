/**
 * Consent Service
 * Interact with ConsentRegistry smart contract
 */

import { readContract, writeContract, waitForTransactionReceipt } from '@wagmi/core';
import { CONTRACTS } from '../config/wagmi';

// ConsentRegistry ABI
const CONSENT_REGISTRY_ABI = [
    {
        "inputs": [
            { "internalType": "address", "name": "verifier", "type": "address" },
            { "internalType": "string[]", "name": "fields", "type": "string[]" },
            { "internalType": "uint256", "name": "expiresAt", "type": "uint256" },
            { "internalType": "string", "name": "purpose", "type": "string" }
        ],
        "name": "grantConsent",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address[]", "name": "verifiers", "type": "address[]" },
            { "internalType": "string[][]", "name": "fieldsArray", "type": "string[][]" },
            { "internalType": "uint256[]", "name": "expiresAtArray", "type": "uint256[]" },
            { "internalType": "string[]", "name": "purposes", "type": "string[]" }
        ],
        "name": "grantConsentBatch",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "verifier", "type": "address" }
        ],
        "name": "revokeConsent",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "verifier", "type": "address" },
            { "internalType": "string[]", "name": "newFields", "type": "string[]" }
        ],
        "name": "updateConsentFields",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "user", "type": "address" }
        ],
        "name": "getActiveConsents",
        "outputs": [
            { "internalType": "address[]", "name": "verifiers", "type": "address[]" },
            { "internalType": "string[][]", "name": "fieldsArray", "type": "string[][]" },
            { "internalType": "uint256[]", "name": "grantedAtArray", "type": "uint256[]" },
            { "internalType": "uint256[]", "name": "expiresAtArray", "type": "uint256[]" },
            { "internalType": "string[]", "name": "purposes", "type": "string[]" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "user", "type": "address" },
            { "internalType": "address", "name": "verifier", "type": "address" }
        ],
        "name": "getConsent",
        "outputs": [
            { "internalType": "string[]", "name": "fields", "type": "string[]" },
            { "internalType": "uint256", "name": "grantedAt", "type": "uint256" },
            { "internalType": "uint256", "name": "expiresAt", "type": "uint256" },
            { "internalType": "bool", "name": "isActive", "type": "bool" },
            { "internalType": "string", "name": "purpose", "type": "string" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "user", "type": "address" },
            { "internalType": "address", "name": "verifier", "type": "address" },
            { "internalType": "string", "name": "field", "type": "string" }
        ],
        "name": "hasFieldAccess",
        "outputs": [
            { "internalType": "bool", "name": "", "type": "bool" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "address", "name": "user", "type": "address" },
            { "indexed": true, "internalType": "address", "name": "verifier", "type": "address" },
            { "indexed": false, "internalType": "string[]", "name": "fields", "type": "string[]" },
            { "indexed": false, "internalType": "uint256", "name": "expiresAt", "type": "uint256" },
            { "indexed": false, "internalType": "string", "name": "purpose", "type": "string" }
        ],
        "name": "ConsentGranted",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "address", "name": "user", "type": "address" },
            { "indexed": true, "internalType": "address", "name": "verifier", "type": "address" }
        ],
        "name": "ConsentRevoked",
        "type": "event"
    }
];

/**
 * Grant consent to a verifier
 */
export async function grantConsent(config, verifier, fields, expiresAt, purpose) {
    try {
        console.log('[CONSENT] Granting consent:', { verifier, fields, expiresAt, purpose });

        const hash = await writeContract(config, {
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: 'grantConsent',
            args: [verifier, fields, expiresAt, purpose],
        });

        console.log('[CONSENT] Transaction hash:', hash);

        // Wait for confirmation
        const receipt = await waitForTransactionReceipt(config, { hash });

        console.log('[CONSENT] Consent granted successfully');
        return receipt;

    } catch (error) {
        console.error('[CONSENT] Error granting consent:', error);
        throw error;
    }
}

/**
 * Grant consent to multiple verifiers (batch)
 */
export async function grantConsentBatch(config, consents) {
    try {
        console.log('[CONSENT] Granting batch consents:', consents.length);

        const verifiers = consents.map(c => c.verifier);
        const fieldsArray = consents.map(c => c.fields);
        const expiresAtArray = consents.map(c => c.expiresAt);
        const purposes = consents.map(c => c.purpose);

        const hash = await writeContract(config, {
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: 'grantConsentBatch',
            args: [verifiers, fieldsArray, expiresAtArray, purposes],
        });

        console.log('[CONSENT] Batch transaction hash:', hash);

        // Wait for confirmation
        const receipt = await waitForTransactionReceipt(config, { hash });

        console.log('[CONSENT] Batch consents granted successfully');
        return receipt;

    } catch (error) {
        console.error('[CONSENT] Error granting batch consents:', error);
        throw error;
    }
}

/**
 * Revoke consent from a verifier
 */
export async function revokeConsent(config, verifier) {
    try {
        console.log('[CONSENT] Revoking consent:', verifier);

        const hash = await writeContract(config, {
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: 'revokeConsent',
            args: [verifier],
        });

        console.log('[CONSENT] Revoke transaction hash:', hash);

        // Wait for confirmation
        const receipt = await waitForTransactionReceipt(config, { hash });

        console.log('[CONSENT] Consent revoked successfully');
        return receipt;

    } catch (error) {
        console.error('[CONSENT] Error revoking consent:', error);
        throw error;
    }
}

/**
 * Update consent fields for a verifier
 */
export async function updateConsentFields(config, verifier, newFields) {
    try {
        console.log('[CONSENT] Updating consent fields:', { verifier, newFields });

        const hash = await writeContract(config, {
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: 'updateConsentFields',
            args: [verifier, newFields],
        });

        console.log('[CONSENT] Update transaction hash:', hash);

        // Wait for confirmation
        const receipt = await waitForTransactionReceipt(config, { hash });

        console.log('[CONSENT] Consent fields updated successfully');
        return receipt;

    } catch (error) {
        console.error('[CONSENT] Error updating consent fields:', error);
        throw error;
    }
}

/**
 * Get all active consents for a user
 */
export async function getActiveConsents(config, userAddress) {
    try {
        console.log('[CONSENT] Fetching active consents for:', userAddress);

        const result = await readContract(config, {
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: 'getActiveConsents',
            args: [userAddress],
        });

        const [verifiers, fieldsArray, grantedAtArray, expiresAtArray, purposes] = result;

        // Format consents
        const consents = verifiers.map((verifier, index) => ({
            verifier,
            fields: fieldsArray[index],
            grantedAt: Number(grantedAtArray[index]),
            expiresAt: Number(expiresAtArray[index]),
            purpose: purposes[index],
        }));

        console.log('[CONSENT] Active consents:', consents.length);
        return consents;

    } catch (error) {
        console.error('[CONSENT] Error fetching active consents:', error);
        return [];
    }
}

/**
 * Get consent details for a specific verifier
 */
export async function getConsent(config, userAddress, verifier) {
    try {
        console.log('[CONSENT] Fetching consent:', { userAddress, verifier });

        const result = await readContract(config, {
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: 'getConsent',
            args: [userAddress, verifier],
        });

        const [fields, grantedAt, expiresAt, isActive, purpose] = result;

        return {
            fields,
            grantedAt: Number(grantedAt),
            expiresAt: Number(expiresAt),
            isActive,
            purpose,
        };

    } catch (error) {
        console.error('[CONSENT] Error fetching consent:', error);
        return null;
    }
}

/**
 * Check if verifier has access to a specific field
 */
export async function hasFieldAccess(config, userAddress, verifier, field) {
    try {
        const hasAccess = await readContract(config, {
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: 'hasFieldAccess',
            args: [userAddress, verifier, field],
        });

        return hasAccess;

    } catch (error) {
        console.error('[CONSENT] Error checking field access:', error);
        return false;
    }
}

/**
 * Calculate gas cost for consent operations
 */
export async function estimateConsentGas(config, operation, ...args) {
    try {
        const gasEstimate = await config.estimateGas({
            address: CONTRACTS.CONSENT_REGISTRY,
            abi: CONSENT_REGISTRY_ABI,
            functionName: operation,
            args,
        });

        return gasEstimate;

    } catch (error) {
        console.error('[CONSENT] Error estimating gas:', error);
        return null;
    }
}

export { CONSENT_REGISTRY_ABI };
