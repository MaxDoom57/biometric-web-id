// 1. Simple Linear Congruential Generator (Seeded Random)
function createSeededRandom(seedStr) {
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
        hash = ((hash << 5) - hash) + seedStr.charCodeAt(i);
        hash |= 0; // Convert to 32bit integer
    }
    let seed = Math.abs(hash);

    return function () {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    }
}

export function protectDescriptor(descriptor) {
    // Current legacy implementation (Quantization only)
    const protectedTemplate = [];
    for (let i = 0; i < descriptor.length; i++) {
        const value = descriptor[i] * 1000;
        protectedTemplate.push(Math.round(value));
    }
    return protectedTemplate;
}

/**
 * Generates a Cancelable Biometric Template (Bio-Permutation)
 * The output depends on BOTH the Face Descriptor AND the User Key (Password).
 * Change the Key -> Change the Template (Revocable).
 */
export function generateCancelableTemplate(descriptor, userKey) {
    if (!userKey) throw new Error("User Key required for cancelable template protection");

    // 1. Quantize first (Stability step) - mimic protectDescriptor
    const quantized = new Float32Array(descriptor.length);
    for (let i = 0; i < descriptor.length; i++) {
        quantized[i] = Math.round(descriptor[i] * 1000);
    }

    // 2. Create PRNG seeded with the user's key
    const random = createSeededRandom(userKey);

    // 3. Apply Fisher-Yates Shuffle using the seeded random
    // This scrambles the face features in a DETERMINISTIC way based on the password.
    for (let i = quantized.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [quantized[i], quantized[j]] = [quantized[j], quantized[i]];
    }

    // 4. Return as standard Array for consistent JSON serialization
    return Array.from(quantized);
}
