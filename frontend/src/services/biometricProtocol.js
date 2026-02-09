/**
 * Biometric Protocol - Device-Aware Optimization
 * Adaptive biometric processing based on device capabilities
 */

import * as ort from 'onnxruntime-web';
import { get, set } from 'idb-keyval';

// Cache keys
const EMBEDDING_CACHE_KEY = 'embedding_cache';
const DEVICE_PROFILE_KEY = 'device_profile';

// Performance thresholds
const LOW_END_THRESHOLD = 2;  // CPU cores
const SLOW_NETWORK_THRESHOLD = '3g';  // Connection type
const DRIFT_CACHE_THRESHOLD = 0.05;  // 5% drift

/**
 * Device capability detection
 */
export class DeviceCapabilities {
    constructor() {
        this.profile = null;
    }

    /**
     * Detect device capabilities
     */
    async detect() {
        const profile = {
            // CPU
            cpuCores: navigator.hardwareConcurrency || 1,
            isLowEnd: (navigator.hardwareConcurrency || 1) <= LOW_END_THRESHOLD,

            // Memory
            deviceMemory: navigator.deviceMemory || 2,  // GB
            isLowMemory: (navigator.deviceMemory || 2) <= 2,

            // Network
            connection: this.getConnectionInfo(),
            isSaveData: navigator.connection?.saveData || false,
            isSlowNetwork: this.isSlowConnection(),

            // Platform
            platform: navigator.platform,
            userAgent: navigator.userAgent,
            isMobile: this.isMobileDevice(),

            // Features
            hasWASM: await this.checkWASMSupport(),
            hasWebGL: this.checkWebGLSupport(),
            hasIndexedDB: this.checkIndexedDBSupport(),

            // Timestamp
            detectedAt: new Date().toISOString()
        };

        this.profile = profile;

        // Cache profile
        await set(DEVICE_PROFILE_KEY, profile);

        console.log('[DEVICE] Capabilities detected:', profile);
        return profile;
    }

    /**
     * Get connection information
     */
    getConnectionInfo() {
        if (!navigator.connection) {
            return { type: 'unknown', effectiveType: 'unknown' };
        }

        return {
            type: navigator.connection.type || 'unknown',
            effectiveType: navigator.connection.effectiveType || 'unknown',
            downlink: navigator.connection.downlink || 0,
            rtt: navigator.connection.rtt || 0,
            saveData: navigator.connection.saveData || false
        };
    }

    /**
     * Check if connection is slow
     */
    isSlowConnection() {
        if (!navigator.connection) return false;

        const effectiveType = navigator.connection.effectiveType;
        return effectiveType === 'slow-2g' || effectiveType === '2g' || effectiveType === '3g';
    }

    /**
     * Check if mobile device
     */
    isMobileDevice() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    /**
     * Check WASM support
     */
    async checkWASMSupport() {
        try {
            if (typeof WebAssembly === 'object' &&
                typeof WebAssembly.instantiate === 'function') {
                // Try to instantiate a simple WASM module
                const module = new WebAssembly.Module(
                    Uint8Array.of(0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00)
                );
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    }

    /**
     * Check WebGL support
     */
    checkWebGLSupport() {
        try {
            const canvas = document.createElement('canvas');
            return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
        } catch (e) {
            return false;
        }
    }

    /**
     * Check IndexedDB support
     */
    checkIndexedDBSupport() {
        return 'indexedDB' in window;
    }

    /**
     * Get cached profile
     */
    async getCachedProfile() {
        if (this.profile) return this.profile;

        const cached = await get(DEVICE_PROFILE_KEY);
        if (cached) {
            this.profile = cached;
            return cached;
        }

        return await this.detect();
    }

    /**
     * Should use optimization?
     */
    shouldOptimize() {
        if (!this.profile) return true;  // Default to optimized

        return this.profile.isLowEnd ||
            this.profile.isLowMemory ||
            this.profile.isSlowNetwork ||
            this.profile.isSaveData;
    }

    /**
     * Get recommended model
     */
    getRecommendedModel() {
        if (!this.profile) return 'mobile';  // Default to mobile

        if (this.shouldOptimize()) {
            return 'mobile';  // Use quantized model
        } else {
            return 'standard';  // Use full model
        }
    }
}

/**
 * Embedding cache manager
 */
export class EmbeddingCache {
    /**
     * Cache embedding if drift is low
     */
    static async cacheIfStable(username, embedding, drift) {
        if (drift < DRIFT_CACHE_THRESHOLD) {
            const cache = await this.getCache();

            cache[username] = {
                embedding,
                drift,
                cachedAt: new Date().toISOString()
            };

            await set(EMBEDDING_CACHE_KEY, cache);
            console.log(`[CACHE] Cached embedding for ${username} (drift: ${drift.toFixed(3)})`);
            return true;
        }

        console.log(`[CACHE] Drift too high to cache (${drift.toFixed(3)} > ${DRIFT_CACHE_THRESHOLD})`);
        return false;
    }

    /**
     * Get cached embedding
     */
    static async getCached(username) {
        const cache = await this.getCache();
        const cached = cache[username];

        if (cached) {
            // Check if cache is still valid (e.g., < 7 days old)
            const cacheAge = Date.now() - new Date(cached.cachedAt).getTime();
            const maxAge = 7 * 24 * 60 * 60 * 1000;  // 7 days

            if (cacheAge < maxAge) {
                console.log(`[CACHE] Using cached embedding for ${username}`);
                return cached.embedding;
            } else {
                console.log(`[CACHE] Cache expired for ${username}`);
                delete cache[username];
                await set(EMBEDDING_CACHE_KEY, cache);
            }
        }

        return null;
    }

    /**
     * Get cache
     */
    static async getCache() {
        return await get(EMBEDDING_CACHE_KEY) || {};
    }

    /**
     * Clear cache
     */
    static async clear() {
        await set(EMBEDDING_CACHE_KEY, {});
        console.log('[CACHE] Cleared embedding cache');
    }

    /**
     * Get cache statistics
     */
    static async getStats() {
        const cache = await this.getCache();
        const entries = Object.keys(cache);

        return {
            count: entries.length,
            users: entries,
            totalSize: JSON.stringify(cache).length
        };
    }
}

/**
 * Adaptive ONNX Runtime configuration
 */
export class AdaptiveONNXRuntime {
    constructor(deviceCapabilities) {
        this.device = deviceCapabilities;
        this.session = null;
    }

    /**
     * Create optimized session
     */
    async createSession(modelPath) {
        const profile = await this.device.getCachedProfile();

        // Configure execution providers based on device
        const executionProviders = this.getExecutionProviders(profile);

        // Configure session options
        const sessionOptions = {
            executionProviders,
            graphOptimizationLevel: profile.isLowEnd ? 'basic' : 'all',
            executionMode: 'sequential',  // Better for mobile
            enableCpuMemArena: !profile.isLowMemory,  // Disable on low memory
            enableMemPattern: !profile.isLowMemory
        };

        console.log('[ONNX] Creating session with options:', sessionOptions);

        try {
            this.session = await ort.InferenceSession.create(modelPath, sessionOptions);
            console.log('[ONNX] Session created successfully');
            return this.session;
        } catch (error) {
            console.error('[ONNX] Session creation failed:', error);
            throw error;
        }
    }

    /**
     * Get execution providers based on device
     */
    getExecutionProviders(profile) {
        const providers = [];

        // Prefer WASM for compatibility
        if (profile.hasWASM) {
            providers.push('wasm');
        }

        // WebGL for GPU acceleration (if available and not low-end)
        if (profile.hasWebGL && !profile.isLowEnd) {
            providers.push('webgl');
        }

        // CPU fallback
        providers.push('cpu');

        console.log('[ONNX] Execution providers:', providers);
        return providers;
    }

    /**
     * Run inference with optimization
     */
    async runInference(inputTensor) {
        if (!this.session) {
            throw new Error('Session not created');
        }

        const profile = await this.device.getCachedProfile();

        // On low-end devices, add small delay to prevent UI blocking
        if (profile.isLowEnd) {
            await new Promise(resolve => setTimeout(resolve, 10));
        }

        const feeds = { embedding: inputTensor };
        const results = await this.session.run(feeds);

        return results;
    }
}

/**
 * Biometric Protocol - Main API
 */
export class BiometricProtocol {
    constructor() {
        this.device = new DeviceCapabilities();
        this.runtime = null;
        this.initialized = false;
    }

    /**
     * Initialize protocol
     */
    async initialize() {
        if (this.initialized) return;

        console.log('[PROTOCOL] Initializing biometric protocol...');

        // Detect device capabilities
        await this.device.detect();

        // Create adaptive runtime
        this.runtime = new AdaptiveONNXRuntime(this.device);

        // Load appropriate model
        const modelType = this.device.getRecommendedModel();
        const modelPath = modelType === 'mobile'
            ? '/models/digital_twin_mobile.onnx'
            : '/models/digital_twin.onnx';

        console.log(`[PROTOCOL] Loading ${modelType} model: ${modelPath}`);

        try {
            await this.runtime.createSession(modelPath);
            this.initialized = true;
            console.log('[PROTOCOL] Initialization complete');
        } catch (error) {
            console.error('[PROTOCOL] Initialization failed:', error);
            // Try fallback to standard model
            if (modelType === 'mobile') {
                console.log('[PROTOCOL] Trying fallback to standard model...');
                await this.runtime.createSession('/models/digital_twin.onnx');
                this.initialized = true;
            } else {
                throw error;
            }
        }
    }

    /**
     * Process embedding with device-aware optimization
     */
    async processEmbedding(embedding, username = null) {
        if (!this.initialized) {
            await this.initialize();
        }

        const profile = await this.device.getCachedProfile();

        // Check cache first (on low-end devices or slow network)
        if (username && (profile.isLowEnd || profile.isSlowNetwork)) {
            const cached = await EmbeddingCache.getCached(username);
            if (cached) {
                console.log('[PROTOCOL] Using cached embedding (device optimization)');
                return cached;
            }
        }

        // Run inference
        const inputTensor = new ort.Tensor('float32', new Float32Array(embedding), [1, 128]);
        const results = await this.runtime.runInference(inputTensor);

        const synthetic = Array.from(results.synthetic.data);

        return synthetic;
    }

    /**
     * Get device profile
     */
    async getDeviceProfile() {
        return await this.device.getCachedProfile();
    }

    /**
     * Get optimization status
     */
    async getOptimizationStatus() {
        const profile = await this.device.getCachedProfile();
        const cacheStats = await EmbeddingCache.getStats();

        return {
            device: {
                cpuCores: profile.cpuCores,
                isLowEnd: profile.isLowEnd,
                isLowMemory: profile.isLowMemory,
                isMobile: profile.isMobile
            },
            network: {
                effectiveType: profile.connection.effectiveType,
                isSlowNetwork: profile.isSlowNetwork,
                isSaveData: profile.isSaveData
            },
            optimization: {
                shouldOptimize: this.device.shouldOptimize(),
                recommendedModel: this.device.getRecommendedModel(),
                cacheEnabled: profile.isLowEnd || profile.isSlowNetwork,
                cachedEmbeddings: cacheStats.count
            },
            features: {
                hasWASM: profile.hasWASM,
                hasWebGL: profile.hasWebGL,
                hasIndexedDB: profile.hasIndexedDB
            }
        };
    }
}

// Singleton instance
let protocolInstance = null;

/**
 * Get biometric protocol instance
 */
export function getBiometricProtocol() {
    if (!protocolInstance) {
        protocolInstance = new BiometricProtocol();
    }
    return protocolInstance;
}

/**
 * Initialize biometric protocol
 */
export async function initializeBiometricProtocol() {
    const protocol = getBiometricProtocol();
    await protocol.initialize();
    return protocol;
}
