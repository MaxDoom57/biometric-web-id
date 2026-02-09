/**
 * ULTRA-FAST Liveness Detection
 * Uses MediaPipe Face Mesh (lightweight, runs at 60 FPS)
 * No heavy neural networks - instant verification
 */

import { FaceMesh } from "@mediapipe/face_mesh";
import { Camera } from "@mediapipe/camera_utils";

let faceMesh = null;
let camera = null;

/**
 * Initialize MediaPipe Face Mesh (much faster than face-api.js)
 */
export async function initSimpleLiveness() {
    faceMesh = new FaceMesh({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
        }
    });

    faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    return faceMesh;
}

/**
 * Calculate Eye Aspect Ratio (EAR) from MediaPipe landmarks
 * MediaPipe provides 468 landmarks - we use specific eye points
 */
export function calculateEARFromMediaPipe(landmarks) {
    if (!landmarks || landmarks.length < 468) return 0;

    // Left eye landmarks (MediaPipe indices)
    const leftEye = {
        top: landmarks[159],
        bottom: landmarks[145],
        left: landmarks[33],
        right: landmarks[133]
    };

    // Right eye landmarks
    const rightEye = {
        top: landmarks[386],
        bottom: landmarks[374],
        left: landmarks[362],
        right: landmarks[263]
    };

    // Calculate vertical distances
    const leftVertical = Math.abs(leftEye.top.y - leftEye.bottom.y);
    const rightVertical = Math.abs(rightEye.top.y - rightEye.bottom.y);

    // Calculate horizontal distances
    const leftHorizontal = Math.abs(leftEye.left.x - leftEye.right.x);
    const rightHorizontal = Math.abs(rightEye.left.x - rightEye.right.x);

    // EAR formula
    const leftEAR = leftVertical / leftHorizontal;
    const rightEAR = rightVertical / rightHorizontal;

    return (leftEAR + rightEAR) / 2;
}

/**
 * Simple blink detector
 */
export function detectBlink(currentEAR, baseEAR) {
    if (!baseEAR || baseEAR === 0) return false;
    const drop = (baseEAR - currentEAR) / baseEAR;
    return drop > 0.25 || currentEAR < 0.15;
}

/**
 * Start camera with MediaPipe
 */
export function startMediaPipeCamera(videoElement, onResults) {
    if (!faceMesh) {
        throw new Error("Face Mesh not initialized. Call initSimpleLiveness() first.");
    }

    faceMesh.onResults(onResults);

    camera = new Camera(videoElement, {
        onFrame: async () => {
            await faceMesh.send({ image: videoElement });
        },
        width: 640,
        height: 480
    });

    camera.start();
    return camera;
}

/**
 * Stop camera
 */
export function stopMediaPipeCamera() {
    if (camera) {
        camera.stop();
        camera = null;
    }
}
