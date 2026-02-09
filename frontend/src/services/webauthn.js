// Utility to encode/decode buffers
const bufferToString = (buffer) => {
    return btoa(String.fromCharCode(...new Uint8Array(buffer)));
};

const stringToBuffer = (str) => {
    return Uint8Array.from(atob(str), c => c.charCodeAt(0));
};

export async function createWebAuthnCredential(username) {
    if (!window.PublicKeyCredential) {
        console.warn("WebAuthn not supported");
        return null;
    }

    // Generate random challenge
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const publicKey = {
        challenge: challenge,
        rp: {
            name: "WebBIO ID",
            id: window.location.hostname // "localhost"
        },
        user: {
            id: Uint8Array.from(username || "user", c => c.charCodeAt(0)),
            name: username || "user",
            displayName: username || "User"
        },
        pubKeyCredParams: [{ alg: -7, type: "public-key" }],
        authenticatorSelection: {
            authenticatorAttachment: "platform", // FaceID, TouchID, Windows Hello
            userVerification: "required"
        },
        timeout: 60000
    };

    try {
        const credential = await navigator.credentials.create({ publicKey });
        console.log("WebAuthn Registration Success:", credential);
        return credential;
    } catch (e) {
        console.error("WebAuthn Registration Failed:", e);
        throw e;
    }
}

export async function authenticateWebAuthn() {
    if (!window.PublicKeyCredential) return null;

    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const publicKey = {
        challenge: challenge,
        timeout: 60000,
        userVerification: "required"
    };

    try {
        const assertion = await navigator.credentials.get({ publicKey });
        console.log("WebAuthn Login Success:", assertion);
        return assertion;
    } catch (e) {
        console.error("WebAuthn Login Failed:", e);
        throw e;
    }
}
