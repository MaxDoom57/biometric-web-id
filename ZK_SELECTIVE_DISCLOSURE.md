# Zero-Knowledge Selective Disclosure (Age Proof)

**Date:** February 14, 2026
**Feature:** Privacy-Preserving Age Verification

---

## 1. Overview
This feature allows users to prove they are over 18 years old without revealing their Date of Birth (DOB). It uses **Zero-Knowledge Proofs (ZKPs)** (zk-SNARKs via Groth16) to generate a cryptographic proof on the client side, which is then shared with verifiers.

## 2. Architecture

### 2.1 Circuit (`zk/circuits/age_check.circom`)
*   **Path:** `zk/circuits/age_check.circom`
*   **Logic:**
    *   **Private Input:** `birthYear` (User's secret)
    *   **Public Inputs:** `currentYear`, `minAge`
    *   **Constraint:** `currentYear - birthYear >= minAge`
*   **Output:** `isValid = 1`

### 2.2 Proof Service (`frontend/src/services/zkProofService.js`)
*   **Library:** `snarkjs` (browser-compatible)
*   **Functionality:**
    1.  Loads compiled circuit (`.wasm`) and proving key (`.zkey`).
    2.  Computes witness (valid execution of circuit).
    3.  Generates Groth16 proof.
*   **Mock Mode:** If compiled artifacts are missing (e.g., in dev without `circom` setup), it falls back to a mock proof to allow UI testing.

### 2.3 User Interface
*   **Component:** `ZKProofModal.jsx`
*   **Integration:** Added to `ConsentManagement.jsx` under "Privacy Tools".
*   **Flow:**
    1.  User clicks "Prove Age >= 18".
    2.  Enters birth year (never leaves device).
    3.  App generates proof.
    4.  Proof is displayed/returned for use in consent grants.

## 3. Setup Instructions (for Real Proofs)

To enable real cryptographic proofs, you must compile the circuit:

1.  **Install Circom:**
    Follow instructions at [docs.circom.io](https://docs.circom.io).

2.  **Compile Circuit:**
    ```bash
    cd zk
    circom circuits/age_check.circom --r1cs --wasm --sym
    ```

3.  **Perform Trusted Setup (Powers of Tau):**
    ```bash
    snarkjs powersoftau new bn128 12 pot12_0000.ptau -v
    snarkjs powersoftau contribute pot12_0000.ptau pot12_0001.ptau --name="First contribution" -v
    snarkjs powersoftau prepare phase2 pot12_0001.ptau pot12_final.ptau -v
    snarkjs groth16 setup circuits/age_check.r1cs pot12_final.ptau age_check_0000.zkey
    snarkjs zkey contribute age_check_0000.zkey age_check_final.zkey --name="Second contribution" -v
    snarkjs zkey export verificationkey age_check_final.zkey verification_key.json
    ```

4.  **Deploy Artifacts:**
    Copy generated files to frontend public directory:
    *   `zk/age_check_js/age_check.wasm` -> `frontend/public/circuits/age_check.wasm`
    *   `zk/age_check_final.zkey` -> `frontend/public/circuits/age_check_final.zkey`
    *   `zk/verification_key.json` -> `frontend/public/circuits/verification_key.json`

## 4. How to Verify (Mock Mode)

1.  **Navigate**: Go to **Consents**.
2.  **Locate**: Find "Privacy Tools" section.
3.  **Click**: "Generate Proof".
4.  **Input**: Enter a year (e.g., 2000).
5.  **Result**: Observe the "Proof Generated!" success message and the proof hash.
