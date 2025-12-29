export async function createWebAuthnCredential() {
    // MOCKING WebAuthn for automated testing purposes
    // Real implementation would use navigator.credentials.create({...})
    console.log("MOCKING WebAuthn for automatic testing...");
    return {
        id: "mock-credential-id",
        type: "public-key",
        response: { clientDataJSON: null, attestationObject: null }
    };
}
