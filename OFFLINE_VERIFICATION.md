# Offline & Low-Connectivity Identity Verification

**Date:** February 14, 2026
**Feature:** Self-Sovereign Identity (SSI) for Rural/Offline Environments

---

## 1. Overview

This feature enables users to prove their identity without internet connectivity, critical for rural areas in Sri Lanka. It leverages **Verifiable Credentials (VCs)** and **Decentralized Identifiers (DIDs)** stored locally on the user's device.

## 2. Architecture

### 2.1 Identity Wallet (`frontend/src/services/wallet.js`)
*   **Creation:** Upon registration, a new Ethereum wallet is generated locally using `ethers.Wallet.createRandom()`.
*   **Security:** The private key is encrypted with the user's password using `PBKDF2` + `AES-GCM` (Web Crypto API) and stored in `IndexedDB`.
*   **Control:** The user has full custody; the server never sees the private key.

### 2.2 Verifiable Credentials (`frontend/src/services/credentials.js`)
*   **Issuance:** After biometric verification, a self-signed VC is created containing the user's DID and biometric hash.
*   **Format:** W3C-compliant JWT Verifiable Credential (`did-jwt-vc`).
*   **Storage:** Stored locally in `IndexedDB` for offline access.

### 2.3 Offline Proof Generation (`frontend/src/components/OfflineProofModal.jsx`)
*   **Process:**
    1.  User opens "Offline Proof" from Profile.
    2.  Selects a purpose (e.g., "Age Verification", "University Enrollment").
    3.  Enter password to decrypt the wallet.
    4.  System generates a **Verifiable Presentation (VP)** signed with the user's private key.
    5.  A QR code containing the VP is displayed.
*   **Connectivity:** Works 100% offline. The app detects network status and switches to "Offline Mode".

## 3. User Experience

1.  **Online Setup**: User registers once (requires internet for initial enrollment).
2.  **Offline Usage**:
    *   User goes to **Profile > Identity Wallet**.
    *   Clicks **Generate Offline Proof**.
    *   App shows "🔌 Offline Mode Active".
    *   User enters password.
    *   QR Code appears.
3.  **Verification**:
    *   Verifier scans QR code with a compatible verifier app.
    *   Signature is checked against the DID on the blockchain (or cached DID doc).
    *   Identity is confirmed without contacting a central server.

## 4. Key Technologies
*   `ethers.js`: Wallet management.
*   `did-jwt-vc`: Standardized credential creation/signing.
*   `idb-keyval`: Secure local storage.
*   `qrcode.react`: Offline QR generation.

## 5. Security Measures
*   **Encryption**: Private keys are never stored in plaintext.
*   **Expiry**: Offline proofs expire in **1 hour** to prevent replay attacks.
*   **Scope**: Proofs are purpose-bound (e.g., "Age Verification" reveals only necessary claims).

---

## 6. How to Verify
1.  **Go Offline**: Turn off Wi-Fi/Data on your device.
2.  **Open App**: Navigate to Profile.
3.  **Generate Proof**: Click "Generate Offline Proof".
4.  **Check Status**: Verify the modal says "🔌 Offline Mode".
5.  **Scan QR**: Use another device to scan the QR. It should contain a valid JWT Verifiable Presentation.
