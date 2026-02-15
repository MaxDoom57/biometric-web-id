/**
 * Profile Storage Service
 * Integrates IPFS storage with blockchain anchoring
 */

import { uploadProfile, retrieveProfile, pinCID, unpinCID } from './ipfsService';
import { readContract, writeContract, waitForTransactionReceipt } from '@wagmi/core';
import { CONTRACTS } from '../config/wagmi';

// DIDRegistry ABI
const DID_REGISTRY_ABI = [
    {
        "inputs": [
            { "internalType": "string", "name": "did", "type": "string" }
        ],
        "name": "registerDID",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "string", "name": "did", "type": "string" },
            { "internalType": "string", "name": "primaryCID", "type": "string" },
            { "internalType": "string", "name": "backupCID", "type": "string" },
            { "internalType": "uint256", "name": "size", "type": "uint256" }
        ],
        "name": "updateProfileCID",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "string", "name": "did", "type": "string" }
        ],
        "name": "getProfileMetadata",
        "outputs": [
            { "internalType": "string", "name": "primaryCID", "type": "string" },
            { "internalType": "string", "name": "backupCID", "type": "string" },
            { "internalType": "uint256", "name": "size", "type": "uint256" },
            { "internalType": "uint256", "name": "timestamp", "type": "uint256" },
            { "internalType": "uint256", "name": "version", "type": "uint256" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "string", "name": "did", "type": "string" }
        ],
        "name": "deleteProfile",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "string", "name": "did", "type": "string" }
        ],
        "name": "isRegistered",
        "outputs": [
            { "internalType": "bool", "name": "", "type": "bool" }
        ],
        "stateMutability": "view",
        "type": "function"
    }
];

/**
 * Save profile to IPFS and anchor on blockchain
 */
export async function saveProfileToIPFS(config, did, profileData, password) {
    try {
        console.log('[PROFILE STORAGE] Saving profile to IPFS...');
        console.log('[PROFILE STORAGE] DID:', did);

        // Step 1: Upload to IPFS (compressed + encrypted + redundant)
        const uploadResult = await uploadProfile(profileData, password, {
            did,
            type: 'biometric-profile',
            version: '1.0'
        });

        console.log('[PROFILE STORAGE] Upload complete');
        console.log('[PROFILE STORAGE] Primary CID:', uploadResult.primaryCID);
        console.log('[PROFILE STORAGE] Backup CID:', uploadResult.backupCID);
        console.log('[PROFILE STORAGE] Size:', uploadResult.size, 'bytes');

        // Step 2: Update blockchain with CIDs
        console.log('[PROFILE STORAGE] Updating blockchain...');

        const hash = await writeContract(config, {
            address: CONTRACTS.DID_REGISTRY || '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
            abi: DID_REGISTRY_ABI,
            functionName: 'updateProfileCID',
            args: [
                did,
                uploadResult.primaryCID,
                uploadResult.backupCID || '',
                uploadResult.size
            ],
        });

        console.log('[PROFILE STORAGE] Transaction hash:', hash);

        // Wait for confirmation
        const receipt = await waitForTransactionReceipt(config, { hash });

        console.log('[PROFILE STORAGE] Blockchain updated successfully');
        console.log('[PROFILE STORAGE] Block number:', receipt.blockNumber);

        return {
            success: true,
            primaryCID: uploadResult.primaryCID,
            backupCID: uploadResult.backupCID,
            size: uploadResult.size,
            transactionHash: hash,
            blockNumber: receipt.blockNumber
        };

    } catch (error) {
        console.error('[PROFILE STORAGE] Save error:', error);
        throw error;
    }
}

/**
 * Load profile from IPFS using blockchain CID
 */
export async function loadProfileFromIPFS(config, did, password) {
    try {
        console.log('[PROFILE STORAGE] Loading profile from IPFS...');
        console.log('[PROFILE STORAGE] DID:', did);

        // Step 1: Get CIDs from blockchain
        console.log('[PROFILE STORAGE] Fetching CIDs from blockchain...');

        const metadata = await readContract(config, {
            address: CONTRACTS.DID_REGISTRY || '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
            abi: DID_REGISTRY_ABI,
            functionName: 'getProfileMetadata',
            args: [did],
        });

        const [primaryCID, backupCID, size, timestamp, version] = metadata;

        if (!primaryCID) {
            throw new Error('No profile found for this DID');
        }

        console.log('[PROFILE STORAGE] Primary CID:', primaryCID);
        console.log('[PROFILE STORAGE] Backup CID:', backupCID);
        console.log('[PROFILE STORAGE] Size:', Number(size), 'bytes');
        console.log('[PROFILE STORAGE] Version:', Number(version));
        console.log('[PROFILE STORAGE] Last updated:', new Date(Number(timestamp) * 1000).toLocaleString());

        // Step 2: Retrieve from IPFS (with fallback to backup)
        console.log('[PROFILE STORAGE] Downloading from IPFS...');

        const profileData = await retrieveProfile(primaryCID, password, backupCID);

        console.log('[PROFILE STORAGE] Profile loaded successfully');

        return {
            success: true,
            profileData,
            metadata: {
                primaryCID,
                backupCID,
                size: Number(size),
                timestamp: Number(timestamp),
                version: Number(version)
            }
        };

    } catch (error) {
        console.error('[PROFILE STORAGE] Load error:', error);
        throw error;
    }
}

/**
 * Delete profile from IPFS and blockchain
 */
export async function deleteProfileFromIPFS(config, did) {
    try {
        console.log('[PROFILE STORAGE] Deleting profile...');
        console.log('[PROFILE STORAGE] DID:', did);

        // Step 1: Get CIDs from blockchain
        const metadata = await readContract(config, {
            address: CONTRACTS.DID_REGISTRY || '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
            abi: DID_REGISTRY_ABI,
            functionName: 'getProfileMetadata',
            args: [did],
        });

        const [primaryCID, backupCID] = metadata;

        // Step 2: Unpin from IPFS services
        if (primaryCID) {
            await unpinCID(primaryCID);
        }
        if (backupCID) {
            await unpinCID(backupCID);
        }

        // Step 3: Delete from blockchain
        const hash = await writeContract(config, {
            address: CONTRACTS.DID_REGISTRY || '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
            abi: DID_REGISTRY_ABI,
            functionName: 'deleteProfile',
            args: [did],
        });

        await waitForTransactionReceipt(config, { hash });

        console.log('[PROFILE STORAGE] Profile deleted successfully');

        return {
            success: true,
            transactionHash: hash
        };

    } catch (error) {
        console.error('[PROFILE STORAGE] Delete error:', error);
        throw error;
    }
}

/**
 * Get profile metadata from blockchain
 */
export async function getProfileMetadata(config, did) {
    try {
        const metadata = await readContract(config, {
            address: CONTRACTS.DID_REGISTRY || '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
            abi: DID_REGISTRY_ABI,
            functionName: 'getProfileMetadata',
            args: [did],
        });

        const [primaryCID, backupCID, size, timestamp, version] = metadata;

        return {
            primaryCID,
            backupCID,
            size: Number(size),
            timestamp: Number(timestamp),
            version: Number(version),
            lastUpdated: new Date(Number(timestamp) * 1000)
        };

    } catch (error) {
        console.error('[PROFILE STORAGE] Metadata error:', error);
        return null;
    }
}

/**
 * Check if DID has a profile
 */
export async function hasProfile(config, did) {
    try {
        const metadata = await getProfileMetadata(config, did);
        return metadata && metadata.primaryCID !== '';
    } catch (error) {
        return false;
    }
}

/**
 * Backup profile to additional IPFS service
 */
export async function backupProfile(config, did, password) {
    try {
        console.log('[PROFILE STORAGE] Creating backup...');

        // Load current profile
        const { profileData, metadata } = await loadProfileFromIPFS(config, did, password);

        // Re-upload to ensure redundancy
        const uploadResult = await uploadProfile(profileData, password, {
            did,
            type: 'biometric-profile-backup',
            version: metadata.version.toString()
        });

        // Pin the new CIDs
        await pinCID(uploadResult.primaryCID);
        if (uploadResult.backupCID) {
            await pinCID(uploadResult.backupCID);
        }

        console.log('[PROFILE STORAGE] Backup created successfully');

        return {
            success: true,
            primaryCID: uploadResult.primaryCID,
            backupCID: uploadResult.backupCID
        };

    } catch (error) {
        console.error('[PROFILE STORAGE] Backup error:', error);
        throw error;
    }
}

export { DID_REGISTRY_ABI };
