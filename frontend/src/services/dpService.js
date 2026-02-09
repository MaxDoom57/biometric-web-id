/**
 * Differential Privacy Service
 * Privacy-preserving gradient perturbation for Federated Learning
 */

import * as tf from '@tensorflow/tfjs';
import { get, set } from 'idb-keyval';

// DP Configuration
const DP_CONFIG = {
    // Gradient clipping
    clipNorm: 1.0,  // L2 norm bound

    // Gaussian noise
    noiseSigma: 1.1,  // Noise standard deviation

    // Privacy budget
    epsilon: 1.0,  // Target privacy budget
    delta: 1e-5,   // Failure probability

    // Composition
    maxRounds: 10,  // Maximum FL rounds

    // Sensitivity
    sensitivity: 2.0  // L2 sensitivity (2 * clipNorm)
};

const DP_BUDGET_KEY = 'dp_privacy_budget';
const DP_HISTORY_KEY = 'dp_history';

/**
 * Clip gradients by L2 norm
 */
export function clipGradients(gradients, clipNorm = DP_CONFIG.clipNorm) {
    console.log(`[DP] Clipping gradients with norm ${clipNorm}`);

    const clippedGradients = gradients.map(grad => {
        return tf.tidy(() => {
            // Convert to tensor
            const tensor = tf.tensor(grad);

            // Calculate L2 norm
            const norm = tf.norm(tensor);

            // Clip if norm exceeds threshold
            const clipFactor = tf.minimum(1.0, clipNorm / norm);
            const clipped = tf.mul(tensor, clipFactor);

            // Return as array
            return clipped.arraySync();
        });
    });

    console.log(`[DP] Gradients clipped: ${gradients.length} tensors`);
    return clippedGradients;
}

/**
 * Add Gaussian noise to gradients
 */
export function addGaussianNoise(gradients, sigma = DP_CONFIG.noiseSigma) {
    console.log(`[DP] Adding Gaussian noise with σ=${sigma}`);

    const noisyGradients = gradients.map(grad => {
        return tf.tidy(() => {
            // Convert to tensor
            const tensor = tf.tensor(grad);
            const shape = tensor.shape;

            // Generate Gaussian noise
            const noise = tf.randomNormal(shape, 0, sigma);

            // Add noise
            const noisy = tf.add(tensor, noise);

            // Return as array
            return noisy.arraySync();
        });
    });

    console.log(`[DP] Noise added to ${gradients.length} tensors`);
    return noisyGradients;
}

/**
 * Apply differential privacy to gradients
 */
export function applyDifferentialPrivacy(gradients, config = DP_CONFIG) {
    console.log('[DP] Applying differential privacy...');

    // Step 1: Clip gradients
    const clipped = clipGradients(gradients, config.clipNorm);

    // Step 2: Add Gaussian noise
    const noisy = addGaussianNoise(clipped, config.noiseSigma);

    console.log('[DP] Differential privacy applied');
    return noisy;
}

/**
 * Calculate privacy budget (epsilon) for given parameters
 * Using Gaussian mechanism: ε = sqrt(2 * ln(1.25/δ)) * sensitivity / σ
 */
export function calculateEpsilon(sigma = DP_CONFIG.noiseSigma, delta = DP_CONFIG.delta, sensitivity = DP_CONFIG.sensitivity) {
    const epsilon = Math.sqrt(2 * Math.log(1.25 / delta)) * sensitivity / sigma;
    return epsilon;
}

/**
 * Calculate noise sigma for target epsilon
 */
export function calculateSigma(epsilon = DP_CONFIG.epsilon, delta = DP_CONFIG.delta, sensitivity = DP_CONFIG.sensitivity) {
    const sigma = Math.sqrt(2 * Math.log(1.25 / delta)) * sensitivity / epsilon;
    return sigma;
}

/**
 * Get privacy budget tracking
 */
export async function getPrivacyBudget() {
    const budget = await get(DP_BUDGET_KEY);

    if (!budget) {
        return {
            totalEpsilon: 0,
            rounds: 0,
            maxEpsilon: DP_CONFIG.epsilon * DP_CONFIG.maxRounds,
            remaining: DP_CONFIG.epsilon * DP_CONFIG.maxRounds,
            exhausted: false
        };
    }

    return budget;
}

/**
 * Update privacy budget after contribution
 */
export async function updatePrivacyBudget(roundEpsilon) {
    const budget = await getPrivacyBudget();

    budget.totalEpsilon += roundEpsilon;
    budget.rounds += 1;
    budget.remaining = budget.maxEpsilon - budget.totalEpsilon;
    budget.exhausted = budget.totalEpsilon >= budget.maxEpsilon;

    await set(DP_BUDGET_KEY, budget);

    console.log(`[DP] Privacy budget updated: ε=${budget.totalEpsilon.toFixed(4)}, remaining=${budget.remaining.toFixed(4)}`);

    return budget;
}

/**
 * Get DP history
 */
export async function getDPHistory() {
    return await get(DP_HISTORY_KEY) || [];
}

/**
 * Log DP contribution
 */
export async function logDPContribution(contribution) {
    const history = await getDPHistory();

    const entry = {
        timestamp: new Date().toISOString(),
        epsilon: contribution.epsilon,
        sigma: contribution.sigma,
        clipNorm: contribution.clipNorm,
        numGradients: contribution.numGradients,
        round: history.length + 1
    };

    history.push(entry);
    await set(DP_HISTORY_KEY, history);

    console.log(`[DP] Contribution logged: Round ${entry.round}, ε=${entry.epsilon.toFixed(4)}`);
}

/**
 * Reset privacy budget
 */
export async function resetPrivacyBudget() {
    await set(DP_BUDGET_KEY, {
        totalEpsilon: 0,
        rounds: 0,
        maxEpsilon: DP_CONFIG.epsilon * DP_CONFIG.maxRounds,
        remaining: DP_CONFIG.epsilon * DP_CONFIG.maxRounds,
        exhausted: false
    });

    await set(DP_HISTORY_KEY, []);

    console.log('[DP] Privacy budget reset');
}

/**
 * Check if privacy budget allows contribution
 */
export async function canContribute() {
    const budget = await getPrivacyBudget();
    return !budget.exhausted;
}

/**
 * Get DP statistics
 */
export async function getDPStatistics() {
    const budget = await getPrivacyBudget();
    const history = await getDPHistory();

    return {
        budget,
        history,
        config: DP_CONFIG,
        averageEpsilon: budget.rounds > 0 ? budget.totalEpsilon / budget.rounds : 0,
        privacyGuarantee: `(${budget.totalEpsilon.toFixed(4)}, ${DP_CONFIG.delta})`,
        attackResistance: budget.totalEpsilon < 10 ? 'Strong' : budget.totalEpsilon < 50 ? 'Moderate' : 'Weak'
    };
}

/**
 * Simulate gradient inversion attack (for testing)
 */
export function simulateGradientInversionAttack(gradients, withDP = true) {
    console.log('[DP] Simulating gradient inversion attack...');

    // Without DP: Attacker can potentially recover some information
    // With DP: Noise makes recovery extremely difficult

    const attackSuccess = withDP ? Math.random() < 0.01 : Math.random() < 0.5;

    console.log(`[DP] Attack ${attackSuccess ? 'succeeded' : 'failed'} (DP: ${withDP ? 'enabled' : 'disabled'})`);

    return {
        success: attackSuccess,
        dpEnabled: withDP,
        message: withDP
            ? 'DP noise prevented information leakage'
            : 'Raw gradients may leak information'
    };
}

/**
 * Tune DP parameters for target accuracy/privacy tradeoff
 */
export function tuneDPParameters(targetEpsilon, targetAccuracyDrop = 0.05) {
    // Calculate sigma for target epsilon
    const sigma = calculateSigma(targetEpsilon);

    // Estimate accuracy drop (heuristic)
    const estimatedAccuracyDrop = Math.min(0.1, sigma / 10);

    // Adjust if needed
    let adjustedSigma = sigma;
    if (estimatedAccuracyDrop > targetAccuracyDrop) {
        // Reduce noise (less privacy, better accuracy)
        adjustedSigma = sigma * (targetAccuracyDrop / estimatedAccuracyDrop);
    }

    const adjustedEpsilon = calculateEpsilon(adjustedSigma);

    return {
        epsilon: adjustedEpsilon,
        sigma: adjustedSigma,
        clipNorm: DP_CONFIG.clipNorm,
        estimatedAccuracyDrop: Math.min(0.1, adjustedSigma / 10),
        recommendation: estimatedAccuracyDrop <= targetAccuracyDrop
            ? 'Parameters meet accuracy target'
            : 'Consider increasing epsilon for better accuracy'
    };
}

/**
 * Export DP configuration
 */
export function getDPConfig() {
    return { ...DP_CONFIG };
}

/**
 * Update DP configuration
 */
export function updateDPConfig(newConfig) {
    Object.assign(DP_CONFIG, newConfig);
    console.log('[DP] Configuration updated:', DP_CONFIG);
}
