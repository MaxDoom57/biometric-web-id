/**
 * Calculate Eye Aspect Ratio (EAR)
 */
export function calculateEAR(landmarks) {
    const getEyeEAR = (eyePoints) => {
        const p1 = eyePoints[0];
        const p2 = eyePoints[1];
        const p3 = eyePoints[2];
        const p4 = eyePoints[3];
        const p5 = eyePoints[4];
        const p6 = eyePoints[5];

        const dist = (p1, p2) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

        const A = dist(p2, p6);
        const B = dist(p3, p5);
        const C = dist(p1, p4);

        return (A + B) / (2.0 * C);
    };

    return (getEyeEAR(landmarks.getLeftEye()) + getEyeEAR(landmarks.getRightEye())) / 2.0;
}

/**
 * Modern Relative Blink Detector
 * @param {number} currentEar - Current frame EAR
 * @param {number} baseEar - Calibrated "eyes open" EAR
 * @returns {boolean}
 */
export function isBlinkingRelative(currentEar, baseEar) {
    if (!baseEar) return false;
    // A blink is typically a 20-30% drop from the baseline
    // 0.22 is more lenient for faster/partial blinks
    const drop = (baseEar - currentEar) / baseEar;
    return drop > 0.22 || currentEar < 0.18;
}

/**
 * Analyze Texture/Quality (Simple Laplacian-like variance check on brightness)
 * @param {HTMLCanvasElement} canvas - Canvas containing the face image
 * @param {Object} box - Bounding box {x, y, width, height}
 * @returns {number} Score (0-1) where higher is more texture/sharpness.
 */
export function analyzeTexture(canvas, box) {
    try {
        const ctx = canvas.getContext("2d");
        // Get face image data
        const imageData = ctx.getImageData(box.x, box.y, box.width, box.height);
        const data = imageData.data;

        // Convert to grayscale and calculate variance
        let sum = 0;
        let sumSq = 0;
        let pixelCount = 0;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;

            sum += gray;
            sumSq += gray * gray;
            pixelCount++;
        }

        const mean = sum / pixelCount;
        const variance = (sumSq / pixelCount) - (mean * mean);

        // Normalize variance (heuristic): Real faces usually have variance > 500-1000 depending on light
        // Screens/Deepfakes can be smoother or have specific noise patterns.
        // This is a very basic "blur" check. Real faces > 400ish variance.
        // We return a normalized score 0-1.
        return Math.min(Math.max(variance / 2000, 0), 1);
    } catch (e) {
        return 0;
    }
}

/**
 * Fast Image Quality Check
 * Checks brightness and face size before running heavy liveness logic.
 * @param {HTMLVideoElement} video - Video element source
 * @param {Object} faceBox - Detection box {width, height}
 * @returns {Object} { ok: boolean, message: string, brightness: number }
 */
export function checkImageQuality(video, faceBox) {
    if (!video || !faceBox) return { ok: false, message: "No input" };

    // 1. Face Size Check (Resolution)
    // Face should be reasonable size relative to video
    // e.g., > 15% of min dimension
    const minDim = Math.min(video.videoWidth, video.videoHeight);
    const minFaceSize = minDim * 0.15;

    if (faceBox.width < minFaceSize || faceBox.height < minFaceSize) {
        return { ok: false, message: "Move closer", brightness: 0 };
    }

    // 2. Sample Brightness (Center of video)
    // Use a small canvas to sample brightness efficiently
    const sampleSize = 64;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d');

    // Draw the whole video frame scaled down
    ctx.drawImage(video, 0, 0, sampleSize, sampleSize);

    const imageData = ctx.getImageData(0, 0, sampleSize, sampleSize);
    const data = imageData.data;

    let totalBrightness = 0;
    // Sample every 4th pixel for speed
    let samples = 0;
    for (let i = 0; i < data.length; i += 16) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Perceived brightness
        const bY = 0.299 * r + 0.587 * g + 0.114 * b;
        totalBrightness += bY;
        samples++;
    }

    const avgBrightness = samples > 0 ? totalBrightness / samples : 0;

    if (avgBrightness < 40) {
        return { ok: false, message: "Too dark", brightness: avgBrightness };
    }

    // Optional: Check if too bright (washout)
    if (avgBrightness > 240) {
        return { ok: true, warning: "Very bright", brightness: avgBrightness };
    }

    return { ok: true, message: null, brightness: avgBrightness };
}
