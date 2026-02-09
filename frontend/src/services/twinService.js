import { openDB } from 'idb';
import * as ort from 'onnxruntime-web';

const DB_NAME = 'BiometricWebID_Wallet';
const STORE_NAME = 'credentials';

// --- Twin Service: Handles Training & Inference ---

/**
 * Capture variations and train a remote Digital Twin (VAE)
 * Returns the trained ONNX model in base64.
 */
export async function trainDigitalTwin(embeddings) {
    // Send embeddings to backend for VAE training
    const res = await fetch("http://127.0.0.1:8000/train-twin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ embeddings })
    });

    if (!res.ok) throw new Error("Twin training failed");
    return await res.json(); // { model_data: "base64..." }
}

/**
 * Store the Digital Twin model securely
 * In prod: Encrypt 'modelData' with user password-derived key.
 */
export async function storeDigitalTwin(modelBase64) {
    const db = await openDB(DB_NAME, 1);
    // Decode base64 to ArrayBuffer for storage
    const binaryString = window.atob(modelBase64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    await db.put(STORE_NAME, bytes.buffer, 'digital_twin_model_onnx');
    return true;
}

/**
 * Check if a Digital Twin exists locally
 */
export async function hasDigitalTwin() {
    const db = await openDB(DB_NAME, 1);
    const model = await db.get(STORE_NAME, 'digital_twin_model_onnx');
    return !!model;
}

/**
 * Generate a Synthetic Biometric Embedding from the Twin
 * Applies Adaptation: Age Conditioning + Drift Correction
 */
export async function generateSyntheticEmbedding(seedEmbedding = null) {
    const db = await openDB(DB_NAME, 1);
    const modelBuffer = await db.get(STORE_NAME, 'digital_twin_model_onnx');
    const driftVector = (await db.get(STORE_NAME, 'twin_drift_vector')) || new Float32Array(128).fill(0);
    const enrollmentDate = (await db.get(STORE_NAME, 'enrollment_date')) || Date.now(); // Default to now if not set

    if (!modelBuffer) throw new Error("No Digital Twin model found.");

    // Calculate Age Factor (0.0 - 1.0)
    // Simulating 5 years max drift for this POC
    const msPerYear = 1000 * 60 * 60 * 24 * 365;
    const ageYears = (Date.now() - enrollmentDate) / msPerYear;
    const ageFactor = Math.min(ageYears / 5, 1.0); // 0 to 1 scaling


    // Prepare Input
    let inputData;
    if (seedEmbedding) {
        inputData = Float32Array.from(seedEmbedding);
    } else {
        // Fallback or Latent Seed
        inputData = new Float32Array(128).map(() => Math.random() * 0.1);
    }

    // --- ADAPTATION LOGIC 3.2 ---
    // 1. Apply learned Drift Correction (from Refine Twin)
    for (let i = 0; i < 128; i++) {
        inputData[i] += driftVector[i];
    }

    // 2. Apply Age Conditioning (Simulated Linear Shift)
    // In a real VAE, this would be a separate input node. 
    // Here we perturb the embedding slightly based on ageFactor to shift the distribution.
    // We assume older faces might drift in a specific direction (mock logic).
    const agingBias = 0.05 * ageFactor;
    for (let i = 0; i < 128; i += 2) { // Apply to even dimensions
        inputData[i] += agingBias;
    }
    // ----------------------------

    // ----------------------------

    // Cache Optimization: Use recent cache if available (skip daily inference)
    // In real app, check timestamps/params. For now, simple logic.
    const lastTwin = await db.get(STORE_NAME, 'cached_twin_embedding');
    if (lastTwin && Math.random() > 0.5) { // 50% chance to reuse cache for speed in this mock
        return lastTwin;
    }

    // Optimization: Use 'wasm' backend explicitly as it's consistent for small models
    const sessionOptions = { executionProviders: ['wasm'] };

    // Note: Creating session every time is slow. In prod, cache session in memory variables.
    const session = await ort.InferenceSession.create(modelBuffer, sessionOptions);

    const inputTensor = new ort.Tensor('float32', inputData, [1, 128]);
    const feeds = { input: inputTensor };
    const results = await session.run(feeds);

    const outputData = Array.from(results.reconstruction.data);

    // Cache result
    await db.put(STORE_NAME, outputData, 'cached_twin_embedding');

    return outputData;
}

/**
 * Adapt/Refine Twin (Incremental Learning Mock)
 * Updates the 'drift vector' based on a new successful high-confidence scan.
 * Effectively centers the twin on the user's *current* look.
 */
export async function adaptTwin(liveEmbedding) {
    // 1. Device Capability Check (Battery/Performance Optimization)
    // If low-end device logic (mocked via concurrency or user agent hint)
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) {
        console.warn("[TWIN] Low-power device detected. Skipping adaptation.");
        return false;
    }

    // 2. Similarity Check (Efficiency)
    // If the twin is already accurate, don't adapt (save compute)
    const currentTwinObs = await generateSyntheticEmbedding();
    const similarity = cosineSimilarity(liveEmbedding, currentTwinObs);

    if (similarity > 0.95) {
        console.log("[TWIN] High accuracy (sim: " + similarity.toFixed(3) + "). Skipping adaptation.");
        return false;
    }

    console.log(`[TWIN] Adapting model (sim: ${similarity.toFixed(3)})...`);

    // Calculate Drift: Live - Twin (Reconstructed)
    // We want to move Twin closer to Live.
    // Learning Rate: 0.1 (Slow, stable adaptation)
    const lr = 0.1;
    const db = await openDB(DB_NAME, 1);
    const oldDrift = (await db.get(STORE_NAME, 'twin_drift_vector')) || new Float32Array(128).fill(0);
    const newDrift = new Float32Array(128);

    for (let i = 0; i < 128; i++) {
        const diff = liveEmbedding[i] - currentTwinObs[i];
        // weighted update
        newDrift[i] = oldDrift[i] + (diff * lr);
    }

    await db.put(STORE_NAME, newDrift, 'twin_drift_vector');

    // Update last refined timestamp
    await db.put(STORE_NAME, Date.now(), 'last_twin_refinement');

    if (!await db.get(STORE_NAME, 'enrollment_date')) {
        await db.put(STORE_NAME, Date.now(), 'enrollment_date');
    }

    return true; // Success
}

function cosineSimilarity(a, b) {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        magA += a[i] * a[i];
        magB += b[i] * b[i];
    }
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
