/**
 * Digital Twin Service
 * Adaptive biometric matching with aging resistance using ONNX Runtime
 */

import * as ort from 'onnxruntime-web';
import { get, set } from 'idb-keyval';

const DIGITAL_TWIN_MODEL_KEY = 'digital_twin_model';
const DRIFT_VECTOR_KEY = 'drift_vector';
const TWIN_METADATA_KEY = 'twin_metadata';

// Drift threshold for triggering twin-based matching
const DRIFT_THRESHOLD = 0.15;  // 15% drift from original

// Model configuration
const MODEL_PATH = '/models/digital_twin.onnx';
const EMBEDDING_DIM = 128;
const LATENT_DIM = 64;

/**
 * Initialize Digital Twin model
 */
export async function initializeDigitalTwin() {
    try {
        console.log('[DIGITAL TWIN] Initializing...');

        // Check if model is already cached
        const cachedModel = await get(DIGITAL_TWIN_MODEL_KEY);

        if (cachedModel) {
            console.log('[DIGITAL TWIN] Using cached model');
            return true;
        }

        // Load ONNX model
        console.log('[DIGITAL TWIN] Loading ONNX model...');
        const session = await ort.InferenceSession.create(MODEL_PATH, {
            executionProviders: ['wasm'],
            graphOptimizationLevel: 'all'
        });

        // Cache model metadata
        await set(DIGITAL_TWIN_MODEL_KEY, {
            loaded: true,
            loadedAt: new Date().toISOString()
        });

        console.log('[DIGITAL TWIN] Model loaded successfully');
        return true;

    } catch (error) {
        console.error('[DIGITAL TWIN] Initialization failed:', error);
        return false;
    }
}

/**
 * Generate synthetic embedding using Digital Twin
 */
export async function generateSyntheticEmbedding(originalEmbedding, yearsElapsed = 0) {
    try {
        // Load ONNX session
        const session = await ort.InferenceSession.create(MODEL_PATH, {
            executionProviders: ['wasm']
        });

        // Prepare input tensor
        const inputTensor = new ort.Tensor(
            'float32',
            new Float32Array(originalEmbedding),
            [1, EMBEDDING_DIM]
        );

        // Run inference
        const feeds = { embedding: inputTensor };
        const results = await session.run(feeds);

        // Extract synthetic embedding
        let synthetic = Array.from(results.synthetic.data);

        // Apply aging adaptation if needed
        if (yearsElapsed > 0) {
            synthetic = applyAgingAdaptation(synthetic, yearsElapsed);
        }

        // Apply drift vector if exists
        const driftVector = await getDriftVector();
        if (driftVector) {
            synthetic = applyDriftVector(synthetic, driftVector);
        }

        // Normalize
        synthetic = normalizeEmbedding(synthetic);

        console.log(`[DIGITAL TWIN] Generated synthetic embedding (${yearsElapsed} years elapsed)`);

        return synthetic;

    } catch (error) {
        console.error('[DIGITAL TWIN] Synthetic generation failed:', error);
        return null;
    }
}

/**
 * Apply aging adaptation to embedding
 */
function applyAgingAdaptation(embedding, yearsElapsed) {
    // Simple linear aging model
    // In production, this would use the aging network from the model
    const agingFactor = yearsElapsed * 0.01;  // 1% change per year

    const adapted = embedding.map((value, idx) => {
        // Apply small drift based on aging
        const drift = (Math.random() - 0.5) * agingFactor;
        return value + drift;
    });

    return normalizeEmbedding(adapted);
}

/**
 * Apply drift vector to embedding
 */
function applyDriftVector(embedding, driftVector) {
    if (!driftVector || driftVector.length !== embedding.length) {
        return embedding;
    }

    // Apply drift with small weight (max 10% adaptation)
    const adaptationWeight = 0.1;

    const adapted = embedding.map((value, idx) => {
        return value + adaptationWeight * driftVector[idx];
    });

    return normalizeEmbedding(adapted);
}

/**
 * Normalize embedding to unit length
 */
function normalizeEmbedding(embedding) {
    const magnitude = Math.sqrt(
        embedding.reduce((sum, val) => sum + val * val, 0)
    );

    return embedding.map(val => val / magnitude);
}

/**
 * Calculate cosine similarity between two embeddings
 */
export function cosineSimilarity(embedding1, embedding2) {
    if (embedding1.length !== embedding2.length) {
        throw new Error('Embeddings must have same dimension');
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
        dotProduct += embedding1[i] * embedding2[i];
        norm1 += embedding1[i] * embedding1[i];
        norm2 += embedding2[i] * embedding2[i];
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

/**
 * Calculate drift between original and current embedding
 */
export function calculateDrift(originalEmbedding, currentEmbedding) {
    const similarity = cosineSimilarity(originalEmbedding, currentEmbedding);
    const drift = 1 - similarity;  // 0 = no drift, 1 = complete drift

    return drift;
}

/**
 * Check if drift exceeds threshold
 */
export function shouldUseTwin(originalEmbedding, currentEmbedding) {
    const drift = calculateDrift(originalEmbedding, currentEmbedding);
    return drift > DRIFT_THRESHOLD;
}

/**
 * Update drift vector based on high-confidence match
 */
export async function updateDriftVector(originalEmbedding, currentEmbedding, confidence) {
    try {
        // Only update on high-confidence matches (>0.8)
        if (confidence < 0.8) {
            console.log('[DIGITAL TWIN] Confidence too low for drift update');
            return;
        }

        // Calculate drift vector
        const driftVector = currentEmbedding.map((val, idx) =>
            val - originalEmbedding[idx]
        );

        // Get existing drift vector
        const existingDrift = await getDriftVector();

        // Exponential moving average (EMA) for smooth adaptation
        const alpha = 0.1;  // Learning rate

        const updatedDrift = existingDrift
            ? driftVector.map((val, idx) =>
                alpha * val + (1 - alpha) * existingDrift[idx]
            )
            : driftVector;

        // Save updated drift vector
        await set(DRIFT_VECTOR_KEY, updatedDrift);

        // Update metadata
        const metadata = await getTwinMetadata();
        await set(TWIN_METADATA_KEY, {
            ...metadata,
            lastUpdate: new Date().toISOString(),
            updateCount: (metadata?.updateCount || 0) + 1,
            lastConfidence: confidence
        });

        console.log('[DIGITAL TWIN] Drift vector updated');

    } catch (error) {
        console.error('[DIGITAL TWIN] Drift update failed:', error);
    }
}

/**
 * Get stored drift vector
 */
export async function getDriftVector() {
    return await get(DRIFT_VECTOR_KEY);
}

/**
 * Get twin metadata
 */
export async function getTwinMetadata() {
    return await get(TWIN_METADATA_KEY) || {
        createdAt: new Date().toISOString(),
        updateCount: 0,
        lastUpdate: null,
        lastConfidence: null
    };
}

/**
 * Adaptive matching with Digital Twin
 */
export async function adaptiveMatch(originalEmbedding, currentEmbedding, enrolledDate) {
    try {
        // Calculate years elapsed since enrollment
        const yearsElapsed = calculateYearsElapsed(enrolledDate);

        // Calculate direct similarity
        const directSimilarity = cosineSimilarity(originalEmbedding, currentEmbedding);

        // Calculate drift
        const drift = calculateDrift(originalEmbedding, currentEmbedding);

        console.log(`[DIGITAL TWIN] Direct similarity: ${directSimilarity.toFixed(3)}, Drift: ${drift.toFixed(3)}`);

        // If drift is low, use direct matching
        if (drift < DRIFT_THRESHOLD) {
            console.log('[DIGITAL TWIN] Low drift, using direct matching');
            return {
                method: 'direct',
                similarity: directSimilarity,
                drift,
                yearsElapsed,
                matched: directSimilarity > 0.6  // Standard threshold
            };
        }

        // High drift - use Digital Twin
        console.log('[DIGITAL TWIN] High drift, using twin-based matching');

        // Generate synthetic embedding
        const syntheticEmbedding = await generateSyntheticEmbedding(
            originalEmbedding,
            yearsElapsed
        );

        if (!syntheticEmbedding) {
            // Fallback to direct matching
            return {
                method: 'direct_fallback',
                similarity: directSimilarity,
                drift,
                yearsElapsed,
                matched: directSimilarity > 0.6
            };
        }

        // Calculate similarity with synthetic embedding
        const twinSimilarity = cosineSimilarity(syntheticEmbedding, currentEmbedding);

        console.log(`[DIGITAL TWIN] Twin similarity: ${twinSimilarity.toFixed(3)}`);

        // Use the better of the two similarities
        const bestSimilarity = Math.max(directSimilarity, twinSimilarity);
        const usedMethod = twinSimilarity > directSimilarity ? 'twin' : 'direct';

        // Update drift vector on high-confidence twin match
        if (usedMethod === 'twin' && twinSimilarity > 0.8) {
            await updateDriftVector(originalEmbedding, currentEmbedding, twinSimilarity);
        }

        return {
            method: usedMethod,
            similarity: bestSimilarity,
            directSimilarity,
            twinSimilarity,
            drift,
            yearsElapsed,
            matched: bestSimilarity > 0.6  // Standard threshold
        };

    } catch (error) {
        console.error('[DIGITAL TWIN] Adaptive match failed:', error);

        // Fallback to direct matching
        const directSimilarity = cosineSimilarity(originalEmbedding, currentEmbedding);
        return {
            method: 'direct_error',
            similarity: directSimilarity,
            error: error.message,
            matched: directSimilarity > 0.6
        };
    }
}

/**
 * Calculate years elapsed since enrollment
 */
function calculateYearsElapsed(enrolledDate) {
    if (!enrolledDate) return 0;

    const enrolled = new Date(enrolledDate);
    const now = new Date();
    const msPerYear = 365.25 * 24 * 60 * 60 * 1000;

    return (now - enrolled) / msPerYear;
}

/**
 * Reset drift vector (for re-enrollment)
 */
export async function resetDriftVector() {
    await set(DRIFT_VECTOR_KEY, null);
    await set(TWIN_METADATA_KEY, {
        createdAt: new Date().toISOString(),
        updateCount: 0,
        lastUpdate: null,
        lastConfidence: null
    });

    console.log('[DIGITAL TWIN] Drift vector reset');
}

/**
 * Get Digital Twin statistics
 */
export async function getTwinStatistics() {
    const metadata = await getTwinMetadata();
    const driftVector = await getDriftVector();

    return {
        initialized: !!metadata,
        hasDrift: !!driftVector,
        updateCount: metadata?.updateCount || 0,
        lastUpdate: metadata?.lastUpdate,
        lastConfidence: metadata?.lastConfidence,
        createdAt: metadata?.createdAt
    };
}
