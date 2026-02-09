/**
 * Mobile Benchmark Component
 * Performance testing and optimization validation
 */

import { useState } from 'react';
import { getBiometricProtocol, EmbeddingCache } from '../services/biometricProtocol';
import * as ort from 'onnxruntime-web';

function MobileBenchmark() {
    const [benchmarking, setBenchmarking] = useState(false);
    const [results, setResults] = useState(null);
    const [deviceProfile, setDeviceProfile] = useState(null);

    async function runBenchmark() {
        setBenchmarking(true);
        setResults(null);

        try {
            console.log('[BENCHMARK] Starting mobile benchmark...');

            const protocol = getBiometricProtocol();
            await protocol.initialize();

            // Get device profile
            const profile = await protocol.getDeviceProfile();
            setDeviceProfile(profile);

            // Test 1: Model Load Time
            const loadStart = performance.now();
            const modelPath = profile.isLowEnd
                ? '/models/digital_twin_mobile.onnx'
                : '/models/digital_twin.onnx';

            let session;
            try {
                session = await ort.InferenceSession.create(modelPath, {
                    executionProviders: ['wasm']
                });
            } catch (error) {
                console.warn('[BENCHMARK] Mobile model not found, using standard');
                session = await ort.InferenceSession.create('/models/digital_twin.onnx', {
                    executionProviders: ['wasm']
                });
            }
            const loadTime = performance.now() - loadStart;

            // Test 2: Inference Time (100 iterations)
            const inferenceTimes = [];
            const testEmbedding = new Float32Array(128).map(() => Math.random());

            // Warm up
            for (let i = 0; i < 10; i++) {
                const tensor = new ort.Tensor('float32', testEmbedding, [1, 128]);
                await session.run({ embedding: tensor });
            }

            // Benchmark
            for (let i = 0; i < 100; i++) {
                const start = performance.now();
                const tensor = new ort.Tensor('float32', testEmbedding, [1, 128]);
                await session.run({ embedding: tensor });
                const end = performance.now();
                inferenceTimes.push(end - start);
            }

            const avgInference = inferenceTimes.reduce((a, b) => a + b, 0) / inferenceTimes.length;
            const minInference = Math.min(...inferenceTimes);
            const maxInference = Math.max(...inferenceTimes);

            // Test 3: Model Size
            const modelResponse = await fetch(modelPath);
            const modelBlob = await modelResponse.blob();
            const modelSize = modelBlob.size / (1024 * 1024);  // MB

            // Test 4: Cache Performance
            const cacheStart = performance.now();
            await EmbeddingCache.cacheIfStable('test_user', Array.from(testEmbedding), 0.03);
            const cached = await EmbeddingCache.getCached('test_user');
            const cacheTime = performance.now() - cacheStart;

            // Test 5: Memory Usage (if available)
            const memory = performance.memory ? {
                used: (performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2),
                total: (performance.memory.totalJSHeapSize / (1024 * 1024)).toFixed(2),
                limit: (performance.memory.jsHeapSizeLimit / (1024 * 1024)).toFixed(2)
            } : null;

            // Compile results
            const benchmarkResults = {
                modelLoad: {
                    time: loadTime.toFixed(2),
                    target: 1000,  // 1 second
                    passed: loadTime < 1000
                },
                inference: {
                    avg: avgInference.toFixed(2),
                    min: minInference.toFixed(2),
                    max: maxInference.toFixed(2),
                    target: 300,  // 300ms
                    passed: avgInference < 300
                },
                modelSize: {
                    size: modelSize.toFixed(2),
                    target: 5,  // 5MB
                    passed: modelSize < 5
                },
                cache: {
                    time: cacheTime.toFixed(2),
                    works: !!cached,
                    passed: !!cached && cacheTime < 100
                },
                memory,
                overall: {
                    passed: loadTime < 1000 && avgInference < 300 && modelSize < 5
                }
            };

            setResults(benchmarkResults);
            console.log('[BENCHMARK] Results:', benchmarkResults);

        } catch (error) {
            console.error('[BENCHMARK] Error:', error);
            setResults({ error: error.message });
        } finally {
            setBenchmarking(false);
        }
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                        📊
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Mobile Benchmark</h3>
                        <p className="text-sm text-gray-500">Performance validation</p>
                    </div>
                </div>

                <button
                    onClick={runBenchmark}
                    disabled={benchmarking}
                    className={`px-6 py-2 rounded-xl font-semibold transition-all ${benchmarking
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'bg-orange-600 text-white hover:bg-orange-700 shadow-lg hover:shadow-xl'
                        }`}
                >
                    {benchmarking ? 'Running...' : 'Run Benchmark'}
                </button>
            </div>

            {/* Device Profile */}
            {deviceProfile && (
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                    <h4 className="font-semibold text-gray-900 mb-3">Device Profile</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                            <span className="text-gray-600">CPU Cores:</span>
                            <span className="font-semibold text-gray-900 ml-2">{deviceProfile.cpuCores}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Memory:</span>
                            <span className="font-semibold text-gray-900 ml-2">{deviceProfile.deviceMemory} GB</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Network:</span>
                            <span className="font-semibold text-gray-900 ml-2">{deviceProfile.connection.effectiveType}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Platform:</span>
                            <span className="font-semibold text-gray-900 ml-2">{deviceProfile.isMobile ? 'Mobile' : 'Desktop'}</span>
                        </div>
                    </div>

                    {/* Optimization Status */}
                    <div className="mt-3 pt-3 border-t border-gray-200">
                        <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${deviceProfile.isLowEnd || deviceProfile.isSlowNetwork
                                ? 'bg-orange-100 text-orange-700'
                                : 'bg-green-100 text-green-700'
                                }`}>
                                {deviceProfile.isLowEnd || deviceProfile.isSlowNetwork ? 'Optimized Mode' : 'Standard Mode'}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Results */}
            {results && !results.error && (
                <div className="space-y-4">
                    {/* Model Load */}
                    <BenchmarkResult
                        title="Model Load Time"
                        value={`${results.modelLoad.time} ms`}
                        target={`< ${results.modelLoad.target} ms`}
                        passed={results.modelLoad.passed}
                    />

                    {/* Inference */}
                    <BenchmarkResult
                        title="Inference Time (avg)"
                        value={`${results.inference.avg} ms`}
                        target={`< ${results.inference.target} ms`}
                        passed={results.inference.passed}
                        details={`Min: ${results.inference.min} ms, Max: ${results.inference.max} ms`}
                    />

                    {/* Model Size */}
                    <BenchmarkResult
                        title="Model Size"
                        value={`${results.modelSize.size} MB`}
                        target={`< ${results.modelSize.target} MB`}
                        passed={results.modelSize.passed}
                    />

                    {/* Cache */}
                    <BenchmarkResult
                        title="Cache Performance"
                        value={`${results.cache.time} ms`}
                        target="< 100 ms"
                        passed={results.cache.passed}
                        details={results.cache.works ? 'Cache working' : 'Cache failed'}
                    />

                    {/* Memory */}
                    {results.memory && (
                        <div className="bg-gray-50 rounded-xl p-4">
                            <h4 className="font-semibold text-gray-900 mb-2">Memory Usage</h4>
                            <div className="grid grid-cols-3 gap-2 text-sm">
                                <div>
                                    <span className="text-gray-600">Used:</span>
                                    <span className="font-semibold text-gray-900 ml-1">{results.memory.used} MB</span>
                                </div>
                                <div>
                                    <span className="text-gray-600">Total:</span>
                                    <span className="font-semibold text-gray-900 ml-1">{results.memory.total} MB</span>
                                </div>
                                <div>
                                    <span className="text-gray-600">Limit:</span>
                                    <span className="font-semibold text-gray-900 ml-1">{results.memory.limit} MB</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Overall */}
                    <div className={`p-4 rounded-xl border-2 ${results.overall.passed
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                        }`}>
                        <div className="flex items-center gap-2">
                            <span className="text-2xl">{results.overall.passed ? '✅' : '❌'}</span>
                            <div>
                                <h4 className={`font-bold ${results.overall.passed ? 'text-green-900' : 'text-red-900'
                                    }`}>
                                    {results.overall.passed ? 'All Targets Met!' : 'Some Targets Not Met'}
                                </h4>
                                <p className={`text-sm ${results.overall.passed ? 'text-green-700' : 'text-red-700'
                                    }`}>
                                    {results.overall.passed
                                        ? 'Model is optimized for mobile deployment'
                                        : 'Consider further optimization'
                                    }
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Error */}
            {results?.error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h4 className="font-semibold text-red-900 mb-2">Benchmark Error</h4>
                    <p className="text-sm text-red-700">{results.error}</p>
                </div>
            )}

            {/* Loading */}
            {benchmarking && (
                <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-orange-200 border-t-orange-600"></div>
                    <p className="text-gray-600 mt-4">Running benchmark tests...</p>
                </div>
            )}
        </div>
    );
}

function BenchmarkResult({ title, value, target, passed, details }) {
    return (
        <div className={`p-4 rounded-xl border ${passed ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
            }`}>
            <div className="flex items-center justify-between mb-1">
                <h4 className="font-semibold text-gray-900">{title}</h4>
                <span className="text-2xl">{passed ? '✅' : '⚠️'}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
                <div>
                    <span className={`font-bold ${passed ? 'text-green-700' : 'text-yellow-700'}`}>
                        {value}
                    </span>
                    <span className="text-gray-600 ml-2">Target: {target}</span>
                </div>
            </div>
            {details && (
                <p className="text-xs text-gray-600 mt-1">{details}</p>
            )}
        </div>
    );
}

export default MobileBenchmark;
