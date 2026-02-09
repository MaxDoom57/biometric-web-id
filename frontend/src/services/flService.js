/**
 * Federated Learning Service
 * Client-side collaborative training using TensorFlow.js
 */

import * as tf from '@tensorflow/tfjs';
import { get, set } from 'idb-keyval';

const FL_OPT_IN_KEY = 'fl_opt_in';
const FL_STATS_KEY = 'fl_stats';
const FL_SERVER_URL = 'http://localhost:8000';

// FL Configuration
const LOCAL_EPOCHS = 3;
const BATCH_SIZE = 16;
const LEARNING_RATE = 0.001;

/**
 * Check if device is suitable for FL
 */
export async function checkFLEligibility() {
    // Check hardware
    const cpuCores = navigator.hardwareConcurrency || 1;
    const memory = navigator.deviceMemory || 2;

    // Minimum requirements
    const meetsRequirements = cpuCores >= 2 && memory >= 2;

    // Check battery (if available)
    let batteryOk = true;
    if ('getBattery' in navigator) {
        try {
            const battery = await navigator.getBattery();
            batteryOk = battery.charging || battery.level > 0.5;
        } catch (e) {
            // Battery API not available
        }
    }

    return {
        eligible: meetsRequirements && batteryOk,
        cpuCores,
        memory,
        batteryOk,
        reason: !meetsRequirements
            ? 'Device does not meet minimum requirements (2+ CPU cores, 2+ GB RAM)'
            : !batteryOk
                ? 'Battery level too low or not charging'
                : 'Eligible'
    };
}

/**
 * Get FL opt-in status
 */
export async function getFLOptIn() {
    return await get(FL_OPT_IN_KEY) || false;
}

/**
 * Set FL opt-in status
 */
export async function setFLOptIn(optIn, username) {
    await set(FL_OPT_IN_KEY, optIn);

    // Notify backend
    try {
        const response = await fetch(`${FL_SERVER_URL}/fl-opt-in`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, opt_in: optIn })
        });

        if (!response.ok) {
            console.warn('[FL] Failed to update opt-in status on server');
        }
    } catch (error) {
        console.error('[FL] Error updating opt-in status:', error);
    }

    console.log(`[FL] Opt-in ${optIn ? 'enabled' : 'disabled'}`);
}

/**
 * Get FL statistics
 */
export async function getFLStats() {
    return await get(FL_STATS_KEY) || {
        totalContributions: 0,
        totalExamples: 0,
        lastContribution: null,
        averageLoss: 0,
        averageAccuracy: 0
    };
}

/**
 * Update FL statistics
 */
async function updateFLStats(contribution) {
    const stats = await getFLStats();

    stats.totalContributions += 1;
    stats.totalExamples += contribution.numExamples;
    stats.lastContribution = new Date().toISOString();

    // Running average
    const n = stats.totalContributions;
    stats.averageLoss = ((stats.averageLoss * (n - 1)) + contribution.loss) / n;
    stats.averageAccuracy = ((stats.averageAccuracy * (n - 1)) + contribution.accuracy) / n;

    await set(FL_STATS_KEY, stats);
}

/**
 * Create simple TensorFlow.js model for embeddings
 */
function createEmbeddingModel() {
    const model = tf.sequential({
        layers: [
            tf.layers.dense({ inputShape: [128], units: 96, activation: 'relu' }),
            tf.layers.batchNormalization(),
            tf.layers.dropout({ rate: 0.2 }),
            tf.layers.dense({ units: 64, activation: 'relu' }),
            tf.layers.batchNormalization(),
            tf.layers.dense({ units: 128, activation: 'tanh' })
        ]
    });

    model.compile({
        optimizer: tf.train.adam(LEARNING_RATE),
        loss: 'meanSquaredError',
        metrics: ['accuracy']
    });

    return model;
}

/**
 * Train model locally on user embeddings with Differential Privacy
 */
export async function trainLocalModel(embeddings, labels = null, enableDP = true) {
    console.log('[FL] Starting local training...');

    // Check eligibility
    const eligibility = await checkFLEligibility();
    if (!eligibility.eligible) {
        console.warn('[FL] Device not eligible:', eligibility.reason);
        return null;
    }

    // Check opt-in
    const optIn = await getFLOptIn();
    if (!optIn) {
        console.log('[FL] User has not opted in');
        return null;
    }

    // Check privacy budget if DP enabled
    if (enableDP) {
        const { canContribute: canContributeDP } = await import('./dpService.js');
        const allowed = await canContributeDP();
        if (!allowed) {
            console.warn('[FL] Privacy budget exhausted');
            return null;
        }
    }

    try {
        // Create model
        const model = createEmbeddingModel();

        // Prepare data
        const xs = tf.tensor2d(embeddings);
        const ys = labels ? tf.tensor2d(labels) : xs;  // Autoencoder if no labels

        console.log(`[FL] Training on ${embeddings.length} examples for ${LOCAL_EPOCHS} epochs`);

        // Train
        const history = await model.fit(xs, ys, {
            epochs: LOCAL_EPOCHS,
            batchSize: BATCH_SIZE,
            shuffle: true,
            verbose: 0,
            callbacks: {
                onEpochEnd: (epoch, logs) => {
                    console.log(`[FL] Epoch ${epoch + 1}/${LOCAL_EPOCHS}: loss=${logs.loss.toFixed(4)}`);
                }
            }
        });

        // Get final metrics
        const finalLoss = history.history.loss[history.history.loss.length - 1];
        const finalAccuracy = history.history.acc?.[history.history.acc.length - 1] || 0;

        // Extract gradients (model weights)
        const weights = model.getWeights();
        let gradients = weights.map(w => w.arraySync());

        // Apply Differential Privacy
        let dpMetrics = null;
        if (enableDP) {
            const {
                applyDifferentialPrivacy,
                calculateEpsilon,
                updatePrivacyBudget,
                logDPContribution,
                getDPConfig
            } = await import('./dpService.js');

            console.log('[FL] Applying Differential Privacy...');

            // Apply DP (clipping + noise)
            gradients = applyDifferentialPrivacy(gradients);

            // Calculate epsilon for this round
            const config = getDPConfig();
            const roundEpsilon = calculateEpsilon(config.noiseSigma, config.delta, config.sensitivity);

            // Update privacy budget
            const budget = await updatePrivacyBudget(roundEpsilon);

            // Log contribution
            await logDPContribution({
                epsilon: roundEpsilon,
                sigma: config.noiseSigma,
                clipNorm: config.clipNorm,
                numGradients: gradients.length
            });

            dpMetrics = {
                epsilon: roundEpsilon,
                totalEpsilon: budget.totalEpsilon,
                remaining: budget.remaining,
                sigma: config.noiseSigma,
                clipNorm: config.clipNorm
            };

            console.log(`[FL] DP applied: ε=${roundEpsilon.toFixed(4)}, total ε=${budget.totalEpsilon.toFixed(4)}`);
        }

        // Clean up tensors
        xs.dispose();
        ys.dispose();
        weights.forEach(w => w.dispose());
        model.dispose();

        console.log(`[FL] Local training complete: loss=${finalLoss.toFixed(4)}, accuracy=${finalAccuracy.toFixed(4)}`);

        return {
            gradients,
            numExamples: embeddings.length,
            loss: finalLoss,
            accuracy: finalAccuracy,
            dpEnabled: enableDP,
            dpMetrics
        };

    } catch (error) {
        console.error('[FL] Local training failed:', error);
        return null;
    }
}

/**
 * Contribute to federated learning
 */
export async function contributeToFL(username, embeddings) {
    console.log('[FL] Preparing contribution...');

    // Check opt-in
    const optIn = await getFLOptIn();
    if (!optIn) {
        console.log('[FL] User has not opted in to FL');
        return { success: false, reason: 'not_opted_in' };
    }

    // Check eligibility
    const eligibility = await checkFLEligibility();
    if (!eligibility.eligible) {
        console.warn('[FL] Device not eligible:', eligibility.reason);
        return { success: false, reason: 'not_eligible', details: eligibility };
    }

    // Train locally
    const result = await trainLocalModel(embeddings);

    if (!result) {
        return { success: false, reason: 'training_failed' };
    }

    // Send gradients to server (in production, this would go to FL server)
    // For now, we just log the contribution
    try {
        const response = await fetch(`${FL_SERVER_URL}/fl-contribute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username,
                num_examples: result.numExamples,
                loss: result.loss,
                accuracy: result.accuracy
                // Note: gradients not sent in this demo (would be too large for HTTP)
                // In production, use gRPC or Flower client
            })
        });

        if (!response.ok) {
            console.warn('[FL] Failed to log contribution on server');
        }

        // Update local stats
        await updateFLStats(result);

        console.log('[FL] Contribution successful');

        return {
            success: true,
            numExamples: result.numExamples,
            loss: result.loss,
            accuracy: result.accuracy
        };

    } catch (error) {
        console.error('[FL] Error contributing to FL:', error);
        return { success: false, reason: 'network_error', error: error.message };
    }
}

/**
 * Get FL server status
 */
export async function getFLServerStatus() {
    try {
        const response = await fetch(`${FL_SERVER_URL}/fl-status`);
        if (!response.ok) {
            throw new Error('Failed to fetch FL status');
        }
        return await response.json();
    } catch (error) {
        console.error('[FL] Error fetching server status:', error);
        return {
            active: false,
            rounds_completed: 0,
            total_rounds: 10,
            history: [],
            error: error.message
        };
    }
}

/**
 * Simulate FL contribution with mock data
 */
export async function simulateFLContribution(username) {
    console.log('[FL] Simulating FL contribution with mock data...');

    // Generate mock embeddings
    const numSamples = 10;
    const mockEmbeddings = Array.from({ length: numSamples }, () =>
        Array.from({ length: 128 }, () => Math.random() * 2 - 1)
    );

    return await contributeToFL(username, mockEmbeddings);
}
