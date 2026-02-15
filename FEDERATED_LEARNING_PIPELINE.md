# Federated Learning (FL) Pipeline Implementation

**Date:** February 14, 2026
**Feature:** Privacy-Preserving Collaborative AI Training

---

## 1. Overview

We have integrated a **Federated Learning (FL) Pipeline** that allows the system to improve its face recognition model (specifically the embedding refiner) using user data without that data ever leaving the user's device. This adheres to **SLUDI** principles of data sovereignty and privacy.

## 2. Architecture & Changes

The implementation bridges the **Frontend (React + TensorFlow.js)** and **Backend (FastAPI + TensorFlow)** via a RESTful aggregation protocol.

### 2.1 Backend Changes
*   **New File:** `backend/fl_server.py`
    *   **Purpose:** Acts as the FL Server / Aggregator.
    *   **Logic:** Implements a custom **FedAvg (Federated Averaging)** strategy. It waits for a minimum number of client updates (currently set to 3 for demo), averages their weights, and updates the global model.
    *   **Model:** Defines a Keras Autoencoder (Dense 128 -> 64 -> 128) matching the frontend structure.
*   **Modified:** `backend/main.py`
    *   **Integration:** Imports and mounts the `fl_server` router.
    *   **Robustness:** Uses `try-except` to gracefully handle missing TensorFlow dependencies on non-Linux environments.
*   **Modified:** `backend/requirements.txt`
    *   **Deps:** Added `flwr` (for future expansion) and `tensorflow-cpu` (for server-side model handling).

### 2.2 Frontend Changes
*   **New Service:** `frontend/src/services/flService.js`
    *   **Library:** Uses `@tensorflow/tfjs` to run ML in the browser.
    *   **Logic:** 
        1.  Downloads global model weights from `/fl/model`.
        2.  Basic training loop (`model.fit`) on local data (mocked for demo).
        3.  Uploads weight deltas (gradients) to `/fl/round`.
*   **New Page:** `frontend/src/pages/Settings.jsx`
    *   **UI:** Provides an "Opt-In" toggle and a "Run Training" button.
    *   **Feedback:** Displays real-time training logs (Epochs, Loss, Server Round).
*   **Modified:** `frontend/src/App.jsx`
    *   **Routing:** Added `/settings` route.
    *   **Navigation:** Added "AI Settings" link to the main NavBar.

---

## 3. Workflow: How it Works

### Step 1: Client Opt-In
User navigates to **AI Settings** and enables "Contribute to Federated Learning". This unlocks the training interface.

### Step 2: Trigger Training
When "Run Training Now" is clicked (or automatically on idle in future):
1.  **Check Phase**: Frontend queries `/fl/model` to get the current Round # and Global Weights.
2.  **Local Training**: 
    *   Browser loads local face embeddings from `IndexedDB` (mocked).
    *   `TensorFlow.js` trains the model for 3 epochs locally.
    *   **Privacy:** Raw embeddings remained in the browser.
3.  **Submission**: Client sends *only* the new model weights to `/fl/round`.

### Step 3: Server Aggregation
1.  **Buffering**: Backend receives the update and stores it in a memory buffer.
2.  **Threshold Check**: When `min_clients` (3) is reached:
    *   **Average**: Backend calculates the weighted average of all buffered weights.
    *   **Update**: The Global Model is updated with these new weights.
    *   **New Round**: Round counter increments (e.g., Round 1 -> Round 2).
3.  **Buffer Clear**: Ready for next round.

---

## 4. Integration with Current System

This feature runs alongside the existing Identity and Gov Validation services without interference.

*   **FastAPI**: The FL server runs as a customized `APIRouter` within the main application process, sharing the same port (8000) and ease of deployment.
*   **Authentication**: The `/settings` page uses the existing `useAuth` context to ensure only logged-in users can access privacy controls.
*   **Docker**: The `backend/Dockerfile` now includes TensorFlow dependencies, ensuring the FL server works out-of-the-box in the containerized environment.

## 5. Deployment Notes

*   **Performance**: The FL Server uses `tensorflow-cpu` to remain lightweight.
*   **Browser Compatibility**: `tfjs` utilizes WebGL acceleration on client devices, minimizing CPU impact.
