import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import { protectDescriptor } from "../services/biometricProtection";
import { hashTemplate, deriveKeyPairFromHash } from "../services/crypto";
import { createWebAuthnCredential } from "../services/webauthn";
import { generateDIDFromHash } from "../services/did";
import { registerUser, grantConsent } from "../services/api";

function Register() {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [descriptor, setDescriptor] = useState(null);

    useEffect(() => {
        async function loadModels() {
            await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
            await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
            await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
            setModelsLoaded(true);
        }

        async function startCamera() {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            videoRef.current.srcObject = stream;
        }

        loadModels();
        startCamera();
    }, []);

    async function captureAndExtract() {
        console.log("Starting capture process...");
        try {
            const video = videoRef.current;
            if (!video || video.paused || video.ended || !video.srcObject) {
                alert("Camera not active. Please allow permissions and wait for stream.");
                return;
            }

            console.log("Calling faceapi.detectSingleFace...");
            // Use FaceAPI options to improve detection
            const options = new faceapi.TinyFaceDetectorOptions({
                inputSize: 224,
                scoreThreshold: 0.5
            });

            const detection = await faceapi
                .detectSingleFace(video, options)
                .withFaceLandmarks()
                .withFaceDescriptor();

            if (!detection) {
                console.warn("FaceAPI returned undefined/null detection");
                alert("No face detected. Ensure your face is clearly visible.");
                return;
            }

            console.log("Raw descriptor found. Protecting...");
            const protectedTemplate = protectDescriptor(detection.descriptor);

            console.log("Protected template created. Hashing...");
            const biometricHash = await hashTemplate(protectedTemplate);

            console.log("Deriving identity key from hash...");
            const identityKey = await deriveKeyPairFromHash(biometricHash);

            console.log("Requesting WebAuthn credential...");
            const webAuthnCredential = await createWebAuthnCredential();

            console.log("Generating DID...");
            const did = generateDIDFromHash(biometricHash);

            setDescriptor(did);

            // Hack for prototype stability: match against stored descriptor
            localStorage.setItem("user_did", did);
            // Convert Float32Array to normal array for JSON storage
            localStorage.setItem("user_descriptor", JSON.stringify(Array.from(detection.descriptor)));

            console.log("Biometric hash:", biometricHash);
            console.log("Derived identity key:", identityKey);
            console.log("WebAuthn credential:", webAuthnCredential);
            console.log("Generated DID:", did);

            const response = await registerUser(did);
            console.log("Backend response:", response);

            const consentResponse = await grantConsent(did);
            console.log("Consent response:", consentResponse);
        } catch (err) {
            console.error("CRITICAL ERROR:", err);
            alert("Error: " + err.message);
        }
    }

    async function mockCapture() {
        console.log("Starting MOCK capture process...");
        try {
            // Create a fake descriptor (128 floats)
            const fakeDescriptor = new Float32Array(128).fill(0.1);
            // vary slightly to look real-ish if needed, but constant is fine for hash
            fakeDescriptor[0] = 0.5;

            console.log("Mock descriptor created. Protecting...");
            const protectedTemplate = protectDescriptor(fakeDescriptor);

            console.log("Protected template created. Hashing...");
            const biometricHash = await hashTemplate(protectedTemplate);

            console.log("Deriving identity key from hash...");
            const identityKey = await deriveKeyPairFromHash(biometricHash);

            console.log("Requesting WebAuthn credential...");
            const webAuthnCredential = await createWebAuthnCredential();

            console.log("Generating DID...");
            const did = generateDIDFromHash(biometricHash);

            setDescriptor(did);

            localStorage.setItem("user_did", did);
            localStorage.setItem("user_descriptor", JSON.stringify(Array.from(fakeDescriptor)));

            const response = await registerUser(did);
            console.log("Backend response:", response);

            const consentResponse = await grantConsent(did);
            console.log("Consent response:", consentResponse);
        } catch (err) {
            console.error("MOCK ERROR:", err);
            alert("Error: " + err.message);
        }
    }

    return (
        <div>
            <h2>Register Page</h2>

            <p>Models: {modelsLoaded ? "Loaded" : "Loading..."}</p>

            <video ref={videoRef} autoPlay playsInline width="320" height="240" />

            <br /><br />

            <button onClick={captureAndExtract} disabled={!modelsLoaded}>
                Capture & Extract Face
            </button>
            <button onClick={mockCapture}>Debug: Mock Capture</button>

            <br /><br />

            {descriptor && <p>Face descriptor extracted successfully</p>}
        </div>
    );
}

export default Register;
