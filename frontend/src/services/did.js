export function generateDIDFromHash(hashHex) {
    // Ensure consistent prefix
    return `did:webbio:${hashHex.slice(0, 32)}`;
}
