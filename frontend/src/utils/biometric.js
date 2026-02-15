/**
 * Biometric Template Hashing Utility
 * Creates SHA-256 hash of biometric template for deduplication
 * Prevents same biometric from creating multiple accounts
 */

/**
 * Hash a biometric template using SHA-256
 * @param {Object|String} template - The biometric template (descriptor array or string)
 * @returns {Promise<string>} - Hex string of the hash
 */
export async function hashBiometricTemplate(template) {
    if (!template) {
        throw new Error('No biometric template provided');
    }

    // Convert template to string if it's an object/array
    let templateString;
    if (typeof template === 'string') {
        templateString = template;
    } else if (template instanceof Float32Array || template instanceof Array) {
        // Convert array to string representation
        templateString = Array.from(template).join(',');
    } else {
        templateString = JSON.stringify(template);
    }

    // Use Web Crypto API for secure hashing
    const encoder = new TextEncoder();
    const data = encoder.encode(templateString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);

    // Convert buffer to hex string
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    return hashHex;
}

/**
 * Verify if two biometric templates match by comparing their hashes
 * @param {Object|String} template1 - First template
 * @param {Object|String} template2 - Second template
 * @returns {Promise<boolean>} - True if templates match
 */
export async function verifyBiometricMatch(template1, template2) {
    const hash1 = await hashBiometricTemplate(template1);
    const hash2 = await hashBiometricTemplate(template2);
    return hash1 === hash2;
}
