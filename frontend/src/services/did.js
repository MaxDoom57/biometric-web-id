export function generateDIDFromHash(hashHex) {
    return `did:webbio:${hashHex.slice(0, 32)}`;
}
