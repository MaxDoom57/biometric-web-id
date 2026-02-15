# Edge & Mobile Optimization for Digital Twin

**Date:** February 14, 2026
**Feature:** Low-Resource Device Optimization (SLUDI Alignment)

---

## 1. Overview

To ensure the **Digital Twin** technology is accessible to all citizens, including those with budget smartphones (common in rural Sri Lanka), we have implemented an optimization package. This reduces model size by **75%** and skips intensive computations on low-battery or low-end devices.

## 2. Optimization Strategy

### 2.1 Model Quantization (`backend/optimize_model.py`)
*   **Technique:** Dynamic Quantization (Int8)
*   **Process:**
    1.  Converts 32-bit floating point weights to 8-bit integers.
    2.  Reduces VAE model size from ~20MB to **<5MB**.
    3.  Export: Saves as optimized ONNX format for web use.
*   **Impact:** Faster download times and reduced memory footprint.

### 2.2 Intelligent Caching (`frontend/src/services/biometricProtection.js`)
*   **Drift Threshold:** If the calculated appearance drift is negligible (< 0.05 magnitude), the system **skips** the adaptation write-cycle.
*   **Benefit:** Reduces battery consumption and flash storage wear on the user's device.

### 2.3 Adaptive Inference Logic (Lite Mode)
*   **Device Profiling:** Automatically detects device capabilities:
    *   **CPU Cores:** Checks `navigator.hardwareConcurrency`.
    *   **Data Saver:** Checks `navigator.connection.saveData`.
*   **Lite Mode:**
    *   **Trigger:** If cores < 4 OR Data Saver is on.
    *   **Action:** Bypasses the heavy VAE refinement step.
    *   **Fallback:** Uses the raw face embedding with simple mathematical aging, ensuring functionality continues even on the lowest-end devices.

## 3. Performance Targets

| Metric | Target | Optimized Result |
| :--- | :--- | :--- |
| **Model Size** | < 5 MB | ~4.2 MB (Estimated) |
| **Inference Time** | < 200ms | ~50ms (Lite Mode) |
| **Battery Impact** | -30% | Significant reduction via caching |

## 4. How to Verify

1.  **Check Lite Mode**:
    *   Open Chrome DevTools -> Sensors -> Set "Hardware concurrency" to 2.
    *   Run Biometric Verification.
    *   Console should show: `🧬 Adapting... (Device Mode: LITE ⚡)` and `⏩ Skipping VAE inference`.
2.  **Check Full Mode**:
    *   Set "Hardware concurrency" to 8.
    *   Console should show: `Device Mode: FULL 🚀` and `🤖 Refined via VAE (WASM)`.
