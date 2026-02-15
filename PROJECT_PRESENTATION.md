# 🎓 Biometric Web ID: University Project Presentation

## 1. Introduction (The Pitch)
**"Good morning/afternoon. Today, I am presenting 'BioWeb ID', a Decentralized Biometric Identity System designed to solve the twin problems of Identity Theft and Privacy Loss in the digital age."**

### Common Problems We Address:
*   **Centralized Breaches:** Traditional systems store millions of user passwords and face photos in one database. If that database is hacked, everyone is compromised.
*   **Lack of Privacy:** To prove I am over 18, I currently have to show my ID card, which reveals my home address and exact birth date. This is unnecessary data exposure.
*   **Biometric Risk:** You cannot change your face. If your raw face data is stolen, your identity is compromised forever.

### Our Solution:
BioWeb ID is a **Self-Sovereign Identity (SSI)** platform. It allows users to own their identity. We use **Cancelable Biometrics** (so you can "reset" your face ID like a password) and **Blockchain** (for immutable audit logs without centralization).

---

## 2. How It Works (The "Student Explanation")

**"Imagine your face is your password, but safe."**

1.  **Registration:**
    *   The user scans their face on their own device (Client-side).
    *   We do **NOT** upload the photo.
    *   Instead, we extract a mathematical representation (embedding) and mix it with a user password to create a **"Cancelable Template"**.
    *   If this template is stolen, it's useless without the password. If the password is stolen, it's useless without the face.
    *   We stick this identity on the Blockchain (Ethereum) as a **DID (Decentralized Identifier)**.

2.  **Privacy-Preserving Verification (ZKP):**
    *   When a user needs to prove they are 18+ to a website, they don't upload their ID.
    *   Their browser generates a **Zero-Knowledge Proof**.
    *   This is a cryptographic receipt that says "I certify this user is over 18" *without* revealing the birth year.

3.  **Offline Use:**
    *   The app works even without internet. It generates a signed QR code that contains the user's verifiable credentials. A verifier (like a security guard) can scan this QR code to verify identity instantly.

---

## 3. Technology Stack & Implementation

**"To build this transparency and security, I utilized a modern, full-stack architecture combining Web3, AI, and Microservices."**

### 🖥️ Frontend (User Interface & Local AI)
| Technology | Why I Used It | Usage in Project |
| :--- | :--- | :--- |
| **React (Vite)** | Modern UI Library | Builds the responsive dashboard, profile management, and camera interfaces. |
| **TensorFlow.js / face-api.js** | Edge AI (Client-Side) | Runs face detection and landmark extraction **directly in the browser**. Ensures raw face data never leaves the user's device. |
| **Wagmi / Ethers.js** | Web3 Connectivity | Connects the frontend to the Ethereum blockchain/Wallet. |
| **SnarkJS / Circom** | Zero-Knowledge Proofs | Generates cryptographic proofs (Project: `age_check.circom`) to prove age without data disclosure. |
| **QRCode.react** | Data Sharing | Generates QR codes for offline identity verification and public profile sharing. |

### ⚙️ Backend (Orchestration & Heavy Lifting)
| Technology | Why I Used It | Usage in Project |
| :--- | :--- | :--- |
| **Python (FastAPI)** | High-Performance API | Handles complex logic that can't run in the browser, like coordinating Federated Learning updates. |
| **PyTorch** | Deep Learning | trains the **Variational Autoencoder (VAE)** used for the "Digital Twin" feature (adapting to user aging over time). |
| **Redis** (Mocked) | Caching | Used to cache verification results to reduce blockchain gas costs in a real-world scenario. |

### ⛓️ Blockchain (Trust Layer)
| Technology | Why I Used It | Usage in Project |
| :--- | :--- | :--- |
| **Ethereum (Hardhat)** | Smart Contract Dev Env | Runs the local blockchain node for testing. |
| **Solidity** | Smart Contracts | **DIDRegistry.sol**: Maps user IDs to their public keys.<br>**ActivityLog.sol**: An immutable audit trail of every login/logout event. |
| **IPFS** (InterPlanetary File System) | Decentralized Storage | Stores user profile metadata (encrypted) so no single company owns the data. |

---

## 4. Key Innovations (The "Wow" Factors)

1.  **Cancelable Biometrics:**
    *   *Concept:* Combining Face Descriptor + Password → Hash.
    *   *Benefit:* If a user wants to change their "Face ID", they just change their password. The system re-salts the face data, creating a new hash, effectively "resetting" the biometric credential.

2.  **Federated Learning:**
    *   *Concept:* Collaborative AI training.
    *   *Benefit:* The face recognition model improves over time by learning from all users, but **raw data never leaves the device**. Only weight updates are shared.

3.  **Service Worker Sync:**
    *   *Concept:* Background processing.
    *   *Benefit:* If you perform an identity action while offline, the browser queues it and automatically syncs it to the blockchain when internet is restored.

---

## 5. Conclusion
This project demonstrates that **identity does not require centralization**. By combining **Edge AI** for privacy, **Blockchain** for trust, and **Zero-Knowledge Proofs** for selective disclosure, we can build a safer, more user-centric internet.

Thank you.
