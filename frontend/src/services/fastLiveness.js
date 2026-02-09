/**
 * INSTANT Motion-Based Liveness Detection
 * No heavy ML models - uses simple pixel difference detection
 * Verifies in under 2 seconds
 */

/**
 * Detect motion between two frames
 */
export function detectMotion(canvas, previousFrame) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (!previousFrame) {
        return { hasMotion: false, intensity: 0, currentFrame };
    }

    let diffPixels = 0;
    const threshold = 30; // Sensitivity
    const data1 = previousFrame.data;
    const data2 = currentFrame.data;

    // Sample every 4th pixel for speed
    for (let i = 0; i < data1.length; i += 16) {
        const diff = Math.abs(data1[i] - data2[i]) +
            Math.abs(data1[i + 1] - data2[i + 1]) +
            Math.abs(data1[i + 2] - data2[i + 2]);

        if (diff > threshold) {
            diffPixels++;
        }
    }

    const totalSampled = data1.length / 16;
    const motionIntensity = diffPixels / totalSampled;

    return {
        hasMotion: motionIntensity > 0.05, // 5% of pixels changed
        intensity: motionIntensity,
        currentFrame
    };
}

/**
 * Simple face detection using browser's native capabilities
 * Much faster than ML models
 */
export async function detectFaceNative(videoElement) {
    // Use FaceDetector API if available (Chrome/Edge)
    if ('FaceDetector' in window) {
        try {
            const faceDetector = new window.FaceDetector({
                maxDetectedFaces: 1,
                fastMode: true
            });

            const faces = await faceDetector.detect(videoElement);
            return faces.length > 0 ? faces[0] : null;
        } catch (e) {
            console.warn('FaceDetector failed, using fallback');
        }
    }

    // Fallback: Use canvas-based simple detection
    return detectFaceSimple(videoElement);
}

/**
 * Ultra-simple face detection fallback
 * Checks if there's a face-like region in the center
 */
function detectFaceSimple(videoElement) {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 120;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Simple skin tone detection in center region
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 40;

    let skinPixels = 0;
    let totalPixels = 0;

    for (let y = centerY - radius; y < centerY + radius; y++) {
        for (let x = centerX - radius; x < centerX + radius; x++) {
            const i = (y * canvas.width + x) * 4;
            const r = imageData.data[i];
            const g = imageData.data[i + 1];
            const b = imageData.data[i + 2];

            // Simple skin tone check
            if (r > 95 && g > 40 && b > 20 &&
                r > g && r > b &&
                Math.abs(r - g) > 15) {
                skinPixels++;
            }
            totalPixels++;
        }
    }

    const skinRatio = skinPixels / totalPixels;

    return skinRatio > 0.3 ? {
        boundingBox: {
            x: centerX - radius,
            y: centerY - radius,
            width: radius * 2,
            height: radius * 2
        }
    } : null;
}

/**
 * Instant liveness check using motion
 * User just needs to move their head slightly
 */
export class InstantLivenessDetector {
    constructor() {
        this.frames = [];
        this.maxFrames = 10;
        this.motionDetected = false;
    }

    addFrame(canvas) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);

        if (this.frames.length >= this.maxFrames) {
            this.frames.shift();
        }

        this.frames.push(frame);

        // Check motion between first and last frame
        if (this.frames.length >= 5) {
            const motion = detectMotion(canvas, this.frames[0]);
            if (motion.hasMotion && motion.intensity > 0.08) {
                this.motionDetected = true;
                return true;
            }
        }

        return false;
    }

    reset() {
        this.frames = [];
        this.motionDetected = false;
    }

    isLive() {
        return this.motionDetected;
    }
}

/**
 * Get face descriptor using canvas fingerprinting
 * Fast alternative to neural network descriptors
 */
export function getFastDescriptor(videoElement, faceBox) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // Extract face region
    if (faceBox) {
        ctx.drawImage(
            videoElement,
            faceBox.x, faceBox.y, faceBox.width, faceBox.height,
            0, 0, 128, 128
        );
    } else {
        ctx.drawImage(videoElement, 0, 0, 128, 128);
    }

    // Get image data
    const imageData = ctx.getImageData(0, 0, 128, 128);
    const data = imageData.data;

    // Create a simple descriptor (128 values)
    const descriptor = new Float32Array(128);
    const blockSize = 32; // 128x128 / 4x4 grid

    for (let i = 0; i < 16; i++) {
        const blockX = (i % 4) * blockSize;
        const blockY = Math.floor(i / 4) * blockSize;

        let rSum = 0, gSum = 0, bSum = 0;
        let rMin = 255, gMin = 255, bMin = 255;
        let rMax = 0, gMax = 0, bMax = 0;
        let count = 0;

        for (let y = blockY; y < blockY + blockSize; y++) {
            for (let x = blockX; x < blockX + blockSize; x++) {
                const idx = (y * 128 + x) * 4;
                const r = data[idx];
                const g = data[idx + 1];
                const b = data[idx + 2];

                rSum += r;
                gSum += g;
                bSum += b;

                rMin = Math.min(rMin, r);
                gMin = Math.min(gMin, g);
                bMin = Math.min(bMin, b);

                rMax = Math.max(rMax, r);
                gMax = Math.max(gMax, g);
                bMax = Math.max(bMax, b);

                count++;
            }
        }

        descriptor[i * 8] = rSum / count / 255;
        descriptor[i * 8 + 1] = gSum / count / 255;
        descriptor[i * 8 + 2] = bSum / count / 255;


        // Deterministic texture features
        descriptor[i * 8 + 3] = (rMax - rMin) / 255;
        descriptor[i * 8 + 4] = (gMax - gMin) / 255;
        descriptor[i * 8 + 5] = (bMax - bMin) / 255;
        descriptor[i * 8 + 6] = Math.abs(rSum / count - gSum / count) / 255;
        descriptor[i * 8 + 7] = Math.abs(rSum / count - bSum / count) / 255;
    }

    return descriptor;
}
