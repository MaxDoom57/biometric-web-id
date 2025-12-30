import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";

import { protectDescriptor } from "../services/biometricProtection";
import { hashTemplate, deriveKeyPairFromHash } from "../services/crypto";
import { generateDIDFromHash } from "../services/did";
import { createWebAuthnCredential } from "../services/webauthn";
import { registerUser } from "../services/api";

function Register() {
  const videoRef = useRef(null);

  const [form, setForm] = useState({
    full_name: "",
    birthday: "",
    gender: "",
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

  async function handleRegister() {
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

      await registerUser({
        ...form,
        did
      });

      alert("Registration successful");
    } catch (err) {
      alert(err.message || "Registration failed");
    }

    setLoading(false);
  }

  return (
    <div className="max-w-xl mx-auto p-6 bg-white shadow rounded">
      <h2 className="text-2xl font-semibold mb-4">Register</h2>

      <input className="input" name="full_name" placeholder="Full Name" onChange={handleChange} />
      <input className="input" type="date" name="birthday" onChange={handleChange} />
      <select className="input" name="gender" onChange={handleChange}>
        <option value="">Select Gender</option>
        <option>Male</option>
        <option>Female</option>
        <option>Other</option>
      </select>
      <input className="input" name="username" placeholder="Username" onChange={handleChange} />
      <input className="input" type="password" name="password" placeholder="Password" onChange={handleChange} />

      <video ref={videoRef} autoPlay playsInline className="w-full mt-4 rounded" />

      <button
        onClick={handleRegister}
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 mt-4 rounded hover:bg-blue-700"
      >
        {loading ? "Registering..." : "Register"}
      </button>
    </div>
  );
}

export default Register;
