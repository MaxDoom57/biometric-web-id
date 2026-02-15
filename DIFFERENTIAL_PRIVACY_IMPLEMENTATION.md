# Differential Privacy (DP) Integration

**Date:** February 14, 2026
**Feature:** Enhancing Federated Learning with Local Differential Privacy (LDP)

---

## 1. Overview

We have enhanced the Federated Learning pipeline by integrating **Differential Privacy (DP)** mechanism. This ensures that even if an attacker intercepts the model updates sent by a client, they cannot reconstruct the original biometric data. We achieve this by adding calibrated Gaussian noise and clipping the gradient norms before upload (Local DP).

## 2. Implementation Details

### 2.1 Server-Side (`backend/fl_server.py`)
*   **Privacy Accountant**: Implemented logic to track the privacy budget (epsilon, ε).
*   **Dependencies**: Added `opacus` (PyTorch Privacy) for rigorous accounting, with a robust fallback to basic composition.
*   **Configuration**: Defines `DP_CONFIG` (`clip_norm=1.0`, `noise_multiplier=1.1`) and distributes it to clients via `/fl/model`.
*   **Logging**: Tracks the cumulative privacy loss over training rounds.

### 2.2 Client-Side (`frontend/src/services/flService.js`)
*   **Mechanism**: Implemented `applyDP` function using `tf.clipByNorm` and `tf.randomNormal`.
*   **Workflow**:
    1.  Calculates weight update (`Delta = NewWeight - GlobalWeight`).
    2.  Clips the `Delta` to `clip_norm` (prevents outliers/exploding gradients).
    3.  Adds Gaussian noise scaled by `noise_multiplier`.
    4.  Reconstructs and uploads the noisy weights.

### 2.3 User Interface (`frontend/src/pages/Settings.jsx`)
*   **transparency**: Displays a "🛡️ Privacy Protected" badge with the current Epsilon value (e.g., ε=0.9).
*   **Status**: Users can verify that their contribution is protected before opting in.

## 3. Configuration Parameters

| Parameter | Value | Purpose |
| :--- | :--- | :--- |
| **Clip Norm** | `1.0` | Limits the maximum influence of any single user on the model. |
| **Noise Multiplier** | `1.1` | Adds ambiguity to the update to mask individual contribution. |
| **Delta** | `1e-5` | Probability of privacy guarantee failing (standard cryptographic standard). |

## 4. Security Guarantees

*   **Local DP**: Noise is added *on the device* before transmission. The server never sees the raw clean update.
*   **Budget Tracking**: The system stops or warns if epsilon exceeds a safe threshold (e.g., ε > 10).

---

## 5. How to Verify
1.  Navigate to **Settings**.
2.  Enable FL Contribution.
3.  Observe the green badge: `🛡️ Privacy Protected (ε=...)`.
4.  Trigger training and check browser console logs: `🔒 Applying Differential Privacy...`.
