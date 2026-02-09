/**
 * Wallet Service - Client-side key generation and management
 * Implements self-sovereign identity with encrypted storage
 */

import { ethers } from 'ethers';
import { get, set, del } from 'idb-keyval';

const WALLET_KEY = 'biometric_wallet';
const ENCRYPTED_KEY = 'encrypted_private_key';

/**
 * Encrypt data using password-based encryption
 */
async function encryptData(data, password) {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);

    // Derive key from password
    const passwordBuffer = encoder.encode(password);
    const passwordKey = await crypto.subtle.importKey(
        'raw',
        passwordBuffer,
        { name: 'PBKDF2' },
        false,
        ['deriveBits', 'deriveKey']
    );

    // Generate salt
    const salt = crypto.getRandomValues(new Uint8Array(16));

    // Derive encryption key
    const key = await crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: 100000,
            hash: 'SHA-256'
        },
        passwordKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt']
    );

    // Generate IV
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // Encrypt
    const encryptedBuffer = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        dataBuffer
    );

    // Combine salt + iv + encrypted data
    const result = new Uint8Array(salt.length + iv.length + encryptedBuffer.byteLength);
    result.set(salt, 0);
    result.set(iv, salt.length);
    result.set(new Uint8Array(encryptedBuffer), salt.length + iv.length);

    // Convert to base64
    return btoa(String.fromCharCode(...result));
}

/**
 * Decrypt data using password
 */
async function decryptData(encryptedBase64, password) {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    // Decode base64
    const encryptedData = Uint8Array.from(atob(encryptedBase64), c => c.charCodeAt(0));

    // Extract salt, iv, and encrypted data
    const salt = encryptedData.slice(0, 16);
    const iv = encryptedData.slice(16, 28);
    const encrypted = encryptedData.slice(28);

    // Derive key from password
    const passwordBuffer = encoder.encode(password);
    const passwordKey = await crypto.subtle.importKey(
        'raw',
        passwordBuffer,
        { name: 'PBKDF2' },
        false,
        ['deriveBits', 'deriveKey']
    );

    const key = await crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: 100000,
            hash: 'SHA-256'
        },
        passwordKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['decrypt']
    );

    // Decrypt
    const decryptedBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        encrypted
    );

    return decoder.decode(decryptedBuffer);
}

/**
 * Create a new wallet and store it encrypted
 */
export async function createWallet(password) {
    try {
        // Generate random wallet
        const wallet = ethers.Wallet.createRandom();

        // Encrypt private key
        const encryptedKey = await encryptData(wallet.privateKey, password);

        // Store encrypted key in IndexedDB
        await set(ENCRYPTED_KEY, encryptedKey);

        // Store wallet info (public data)
        const walletInfo = {
            address: wallet.address,
            publicKey: wallet.publicKey,
            mnemonic: wallet.mnemonic?.phrase || null,
            createdAt: new Date().toISOString()
        };

        await set(WALLET_KEY, walletInfo);

        console.log('[WALLET] Created new wallet:', wallet.address);

        return {
            wallet,
            walletInfo
        };
    } catch (error) {
        console.error('[WALLET] Error creating wallet:', error);
        throw error;
    }
}

/**
 * Load wallet from storage
 */
export async function loadWallet(password) {
    try {
        const encryptedKey = await get(ENCRYPTED_KEY);
        const walletInfo = await get(WALLET_KEY);

        if (!encryptedKey || !walletInfo) {
            throw new Error('No wallet found');
        }

        // Decrypt private key
        const privateKey = await decryptData(encryptedKey, password);

        // Recreate wallet
        const wallet = new ethers.Wallet(privateKey);

        console.log('[WALLET] Loaded wallet:', wallet.address);

        return {
            wallet,
            walletInfo
        };
    } catch (error) {
        console.error('[WALLET] Error loading wallet:', error);
        throw error;
    }
}

/**
 * Check if wallet exists
 */
export async function hasWallet() {
    const walletInfo = await get(WALLET_KEY);
    return !!walletInfo;
}

/**
 * Get wallet info (public data only)
 */
export async function getWalletInfo() {
    return await get(WALLET_KEY);
}

/**
 * Delete wallet (use with caution!)
 */
export async function deleteWallet() {
    await del(ENCRYPTED_KEY);
    await del(WALLET_KEY);
    console.log('[WALLET] Wallet deleted');
}

/**
 * Sign message with wallet
 */
export async function signMessage(password, message) {
    try {
        const { wallet } = await loadWallet(password);
        const signature = await wallet.signMessage(message);
        return signature;
    } catch (error) {
        console.error('[WALLET] Error signing message:', error);
        throw error;
    }
}

/**
 * Verify signature
 */
export function verifySignature(message, signature, address) {
    try {
        const recoveredAddress = ethers.verifyMessage(message, signature);
        return recoveredAddress.toLowerCase() === address.toLowerCase();
    } catch (error) {
        console.error('[WALLET] Error verifying signature:', error);
        return false;
    }
}
