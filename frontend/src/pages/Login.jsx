import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as faceapi from "face-api.js";

import { protectDescriptor } from "../services/biometricProtection";
import { hashTemplate, deriveKeyPairFromHash } from "../services/crypto";
import { generateDIDFromHash } from "../services/did";
import { createWebAuthnCredential } from "../services/webauthn";
import { loginUser } from "../services/api";

function Login() {
    const videoRef = useRef(null);
    const navigate = useNavigate();

    const [form, setForm] = useState({
        username: "",
        password: ""
    });

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        faceapi.nets.tinyFaceDetector.loadFromUri("/models");
        faceapi.nets.faceLandmark68Net.loadFromUri("/models");
        faceapi.nets.faceRecognitionNet.loadFromUri("/models");

        navigator.mediaDevices.getUserMedia({ video: true }).then(stream => {
            videoRef.current.srcObject = stream;
        });
    }, []);

    function handleChange(e) {
        setForm({ ...form, [e.target.name]: e.target.value });
    }

    async function handleLogin() {
        setLoading(true);

        try {
            const detection = await faceapi
                .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
                .withFaceLandmarks()
                .withFaceDescriptor();

            if (!detection) throw new Error("Face not detected");

            const protectedTemplate = protectDescriptor(detection.descriptor);
            const biometricHash = await hashTemplate(protectedTemplate);

            await deriveKeyPairFromHash(biometricHash);
            await createWebAuthnCredential();

            const did = generateDIDFromHash(biometricHash);

            const response = await loginUser({
                username: form.username,
                password: form.password,
                did
            });

            alert("Login successful");
            navigate("/profile", { state: response.profile });
        } catch (err) {
            alert(err.message || "Login failed");
        }

        setLoading(false);
    }

    return (
        <div className="max-w-xl mx-auto p-6 bg-white shadow rounded">
            <h2 className="text-2xl font-semibold mb-4">Login</h2>

            <input
                className="input"
                name="username"
                placeholder="Username"
                onChange={handleChange}
            />

            <input
                className="input"
                type="password"
                name="password"
                placeholder="Password"
                onChange={handleChange}
            />

            <video ref={videoRef} autoPlay playsInline className="w-full mt-4 rounded" />

            <button
                onClick={handleLogin}
                disabled={loading}
                className="w-full bg-green-600 text-white py-2 mt-4 rounded hover:bg-green-700"
            >
                {loading ? "Logging in..." : "Login"}
            </button>
        </div>
    );
}

export default Login;
