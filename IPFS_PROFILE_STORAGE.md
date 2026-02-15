# IPFS Decentralized Profile Storage

**Date:** February 14, 2026
**Feature:** Censorship-Resistant, Encrypted User Data Storage

---

## 1. Overview
This feature moves user profile data from centralized servers to the **InterPlanetary File System (IPFS)**. It ensures data sovereignty, high availability via redundant pinning, and privacy through client-side encryption. An on-chain anchor in the **DID Registry** smart contract links the user's DID to their latest IPFS Content Identifier (CID).

## 2. Architecture

### 2.1 Storage Layer (`frontend/src/services/ipfsService.js`)
*   **Compression:** Data is compressed using `gzip` (via `pako`) to reduce gas costs and storage size (~60% reduction).
*   **Encryption:** Compressed data is encrypted client-side using **AES-256-GCM**.
    *   Key derivation: `PBKDF2` (100,000 iterations) from user password.
    *   Salt & IV: Randomly generated and prepended to the ciphertext.
*   **Redundancy:** Uploads to multiple providers:
    1.  **Pinata**: Primary pinning service (fast retrieval).
    2.  **Web3.Storage**: Backup pinning (Filecoin network).
    3.  **Public Gateways**: Fallback retrieval (Cloudflare, IPFS.io).

### 2.2 Blockchain Anchoring (`frontend/src/services/profileStorage.js`)
*   **Contract:** `DIDRegistry.sol`
*   **Function:** `updateProfileCID(did, primaryCID, backupCID, size)`
*   **State:** The contract stores the mapping `DID -> ProfileMetadata` (CIDs, version, timestamp). This provides an immutable history of profile updates.

### 2.3 User Interface (`frontend/src/components/IPFSProfileManagement.jsx`)
*   **Management:** Users can explicitly Save, Load, Backup, or Delete their profile.
*   **Connectivity:** Real-time status checks for IPFS gateways and pinning services.
*   **Version Control:** Displays current profile version and last updated timestamp from the blockchain.

## 3. Workflow

1.  **Save Profile**:
    *   User enters password.
    *   App gathers profile data (name, email, biometric hash).
    *   App compresses -> encrypts -> uploads to Pinata & Web3.Storage.
    *   App sends transaction to `DIDRegistry` to update the CID.
2.  **Load Profile**:
    *   App reads `primaryCID` from `DIDRegistry`.
    *   App fetches encrypted blob from IPFS (trying gateways in order).
    *   User enters password -> App decrypts -> decompresses -> displays data.
3.  **Backup**:
    *   User can trigger a re-upload to a secondary provider if the primary fails, updating the `backupCID` on-chain.

## 4. Security & Privacy
*   **No Plaintext on IPFS:** All data is encrypted before leaving the client.
*   **No Central Database:** The backend (FastAPI) is bypassed entirely for profile data storage.
*   **Owner Control:** Only the DID owner (private key holder) can update the profile CID on-chain.

## 5. How to Verify
1.  **Navigate**: Go to **Profile > IPFS Storage**.
2.  **Save**: Click "Save Profile", enter a password.
3.  **Confirm**: Wait for "Profile saved!" alert. Verifies upload and blockchain transaction.
4.  **Check Chain**: View the `DIDRegistry` contract events to see the new `ProfileUpdated` event with your CID.
5.  **Load**: Refresh page, click "Load Profile", enter password. The data should appear, proving successful decryption and retrieval.
