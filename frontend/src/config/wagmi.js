/**
 * Wagmi Configuration
 * RainbowKit + Wagmi setup for wallet connection
 */

import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { hardhat, localhost } from 'wagmi/chains';

// Custom localhost chain configuration
const localhostChain = {
    ...localhost,
    id: 31337,
    name: 'Localhost',
    nativeCurrency: {
        decimals: 18,
        name: 'Ether',
        symbol: 'ETH',
    },
    rpcUrls: {
        default: { http: ['http://127.0.0.1:8545'] },
        public: { http: ['http://127.0.0.1:8545'] },
    },
};

export const config = getDefaultConfig({
    appName: 'Biometric Web ID',
    projectId: 'YOUR_PROJECT_ID', // Get from WalletConnect Cloud
    chains: [localhostChain, hardhat],
    ssr: false,
});

// Contract addresses (update after deployment)
export const CONTRACTS = {
    IDENTITY: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
    DID_REGISTRY: '0x5FbDB2315678afecb367f032d93F642f64180aa3', // Same as IDENTITY (DIDRegistry.sol)
    CONSENT_REGISTRY: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
    ACTIVITY_LOG: '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0', // Updated from backend/main.py
};

// Available data fields for consent
export const DATA_FIELDS = [
    { id: 'name', label: 'Full Name', description: 'Your legal name' },
    { id: 'dob', label: 'Date of Birth', description: 'Your birth date' },
    { id: 'email', label: 'Email Address', description: 'Your email' },
    { id: 'phone', label: 'Phone Number', description: 'Your phone number' },
    { id: 'address', label: 'Physical Address', description: 'Your residential address' },
    { id: 'biometric', label: 'Biometric Data', description: 'Face template (encrypted)' },
    { id: 'did', label: 'Decentralized ID', description: 'Your DID identifier' },
    { id: 'credentials', label: 'Verifiable Credentials', description: 'All issued credentials' },
    { id: 'age_proof_zk', label: 'Age Proof (ZK)', description: 'Prove age >= 18 without revealing DOB' },
];

// Common verifier entities
export const COMMON_VERIFIERS = [
    {
        name: 'Government Agency',
        address: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
        description: 'National identity verification',
        icon: '🏛️',
    },
    {
        name: 'Healthcare Provider',
        address: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
        description: 'Medical records access',
        icon: '🏥',
    },
    {
        name: 'Financial Institution',
        address: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        description: 'KYC verification',
        icon: '🏦',
    },
    {
        name: 'Educational Institution',
        address: '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65',
        description: 'Academic credentials',
        icon: '🎓',
    },
    {
        name: 'Employer',
        address: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
        description: 'Employment verification',
        icon: '💼',
    },
];

// EIP-712 domain for gasless signatures
export const EIP712_DOMAIN = {
    name: 'Biometric Web ID Consent',
    version: '1',
    chainId: 31337,
    verifyingContract: CONTRACTS.CONSENT_REGISTRY,
};

// EIP-712 types for consent
export const EIP712_TYPES = {
    Consent: [
        { name: 'verifier', type: 'address' },
        { name: 'fields', type: 'string[]' },
        { name: 'expiresAt', type: 'uint256' },
        { name: 'purpose', type: 'string' },
        { name: 'nonce', type: 'uint256' },
    ],
};
