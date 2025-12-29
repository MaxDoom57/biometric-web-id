import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";

import { protectDescriptor } from "../services/biometricProtection";
import { hashTemplate, deriveKeyPairFromHash } from "../services/crypto";
import { generateDIDFromHash } from "../services/did";
import { createWebAuthnCredential } from "../services/webauthn";
import { loginUser } from "../services/api";

function Login() {
    const videoRef = useRef(null);
    const [status, setStatus] = useState("");

    useEffect(() => {
        async function loadModels() {
            await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
            await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
            await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
        }

        async function startCamera() {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            videoRef.current.srcObject = stream;
        }

        loadModels();
        startCamera();
    }, []);

    async function login() {
        console.log("Starting login capture...");
        try {
            const video = videoRef.current;
            if (!video || video.paused || video.ended || !video.srcObject) {
                alert("Camera not active. Please allow permissions and wait for stream.");
                return;
            }

            // Reduced input size for robustness, matching Register.jsx
            const options = new faceapi.TinyFaceDetectorOptions({
                inputSize: 224,
                scoreThreshold: 0.5
            });

            const detection = await faceapi
                .detectSingleFace(video, options)
                .withFaceLandmarks()
                .withFaceDescriptor();

            if (!detection) {
                alert("No face detected. Ensure your face is clearly visible.");
                return;
            }

            console.log("Face detected. Processing...");

            let did = null;
            const storedDescriptorStr = localStorage.getItem("user_descriptor");
            const storedDid = localStorage.getItem("user_did");

            if (storedDescriptorStr && storedDid) {
                try {
                    const storedDescriptor = new Float32Array(JSON.parse(storedDescriptorStr));
                    const distance = faceapi.euclideanDistance(detection.descriptor, storedDescriptor);
                    console.log("Distance to stored face:", distance);

                    if (distance < 0.6) {
                        console.log("Biometric match with local storage! Using stored DID.");
                        did = storedDid;
                    }
                } catch (e) {
                    console.warn("Failed to check stored descriptor", e);
                }
            }

            if (!did) {
                const protectedTemplate = protectDescriptor(detection.descriptor);
                const biometricHash = await hashTemplate(protectedTemplate);

                console.log("Deriving key...");
                await deriveKeyPairFromHash(biometricHash);

                console.log("Verifying WebAuthn...");
                await createWebAuthnCredential();

                did = generateDIDFromHash(biometricHash);
                console.log("Derived DID for Login:", did);
            }

            const response = await loginUser(did);
            setStatus(response.message);

            console.log("Login response:", response);
        } catch (err) {
            console.error("Login Error:", err);
            setStatus("Error: " + err.message);
        }
    }

    async function mockLogin() {
        console.log("Starting MOCK login capture...");
        try {
            // Same fake descriptor as Register
            const fakeDescriptor = new Float32Array(128).fill(0.1);
            fakeDescriptor[0] = 0.5;

            // --- Logic from Login() copied here but using fakeDescriptor ---

            let did = null;
            const storedDescriptorStr = localStorage.getItem("user_descriptor");
            const storedDid = localStorage.getItem("user_did");

            if (storedDescriptorStr && storedDid) {
                try {
                    const storedDescriptor = new Float32Array(JSON.parse(storedDescriptorStr));
                    const distance = faceapi.euclideanDistance(fakeDescriptor, storedDescriptor);
                    console.log("Distance to stored face:", distance);

                    if (distance < 0.6) {
                        console.log("Biometric match with local storage! Using stored DID.");
                        did = storedDid;
                    }
                } catch (e) {
                    console.warn("Failed to check stored descriptor", e);
                }
            }

            if (!did) {
                const protectedTemplate = protectDescriptor(fakeDescriptor);
                const biometricHash = await hashTemplate(protectedTemplate);

                console.log("Deriving key...");
                await deriveKeyPairFromHash(biometricHash);

                console.log("Verifying WebAuthn...");
                await createWebAuthnCredential();

                did = generateDIDFromHash(biometricHash);
                console.log("Derived DID for Login:", did);
            }

            const response = await loginUser(did);
            setStatus(response.message);

            console.log("Login response:", response);
        } catch (err) {
            console.error("Login Error:", err);
            setStatus("Error: " + err.message);
        }
    }

    return (
        <div>
            <h2>Login Page</h2>

            <video ref={videoRef} autoPlay playsInline width="320" height="240" />

            <br /><br />

            <button onClick={login}>Login with Biometrics</button>
            <button onClick={mockLogin}>Debug: Mock Login</button>

            <p>{status}</p>
        </div>
    );
}

export default Login;
