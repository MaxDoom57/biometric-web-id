/**
 * Differential Privacy Dashboard
 * Privacy budget tracking and DP statistics
 */

import { useState, useEffect } from 'react';
import {
    getDPStatistics,
    resetPrivacyBudget,
    tuneDPParameters,
    simulateGradientInversionAttack,
    getDPConfig,
    updateDPConfig
} from '../services/dpService';

function DifferentialPrivacyDashboard() {
    const [stats, setStats] = useState(null);
    const [config, setConfig] = useState(null);
    const [tuning, setTuning] = useState(null);
    const [attackResult, setAttackResult] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        try {
            const [dpStats, dpConfig] = await Promise.all([
                getDPStatistics(),
                Promise.resolve(getDPConfig())
            ]);

            setStats(dpStats);
            setConfig(dpConfig);
        } catch (error) {
            console.error('[DP DASHBOARD] Error loading data:', error);
        } finally {
            setLoading(false);
        }
    }

    async function handleReset() {
        if (confirm('Reset privacy budget? This will clear all DP history.')) {
            await resetPrivacyBudget();
            await loadData();
        }
    }

    async function handleTune() {
        const targetEpsilon = parseFloat(prompt('Enter target epsilon (e.g., 1.0):', '1.0'));
        if (isNaN(targetEpsilon)) return;

        const result = tuneDPParameters(targetEpsilon, 0.05);
        setTuning(result);
    }

    async function handleAttackSimulation(withDP) {
        const mockGradients = Array.from({ length: 5 }, () =>
            Array.from({ length: 100 }, () => Math.random())
        );

        const result = simulateGradientInversionAttack(mockGradients, withDP);
        setAttackResult(result);
    }

    if (loading) {
        return (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600"></div>
                    <p className="text-gray-600 mt-4">Loading DP statistics...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                        🔒
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Differential Privacy</h3>
                        <p className="text-sm text-gray-500">Privacy budget & attack resistance</p>
                    </div>
                </div>

                <button
                    onClick={handleReset}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
                >
                    Reset Budget
                </button>
            </div>

            {/* Privacy Budget */}
            {stats && (
                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 mb-6">
                    <h4 className="font-semibold text-indigo-900 mb-4">Privacy Budget</h4>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <div className="text-3xl font-bold text-indigo-600">
                                ε = {stats.budget.totalEpsilon.toFixed(4)}
                            </div>
                            <div className="text-sm text-indigo-700">Total Epsilon Used</div>
                        </div>
                        <div>
                            <div className="text-3xl font-bold text-purple-600">
                                {stats.budget.remaining.toFixed(4)}
                            </div>
                            <div className="text-sm text-purple-700">Remaining Budget</div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="bg-white rounded-lg p-3">
                        <div className="flex justify-between text-xs text-gray-600 mb-2">
                            <span>Budget Used</span>
                            <span>{((stats.budget.totalEpsilon / stats.budget.maxEpsilon) * 100).toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                            <div
                                className={`h-3 rounded-full transition-all ${stats.budget.exhausted
                                        ? 'bg-red-500'
                                        : stats.budget.totalEpsilon / stats.budget.maxEpsilon > 0.7
                                            ? 'bg-yellow-500'
                                            : 'bg-green-500'
                                    }`}
                                style={{ width: `${Math.min(100, (stats.budget.totalEpsilon / stats.budget.maxEpsilon) * 100)}%` }}
                            />
                        </div>
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>0</span>
                            <span>{stats.budget.maxEpsilon.toFixed(1)}</span>
                        </div>
                    </div>

                    {stats.budget.exhausted && (
                        <div className="mt-3 p-3 bg-red-100 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-800 font-semibold">
                                ⚠️ Privacy budget exhausted! No more contributions allowed.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* DP Configuration */}
            {config && (
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                    <h4 className="font-semibold text-gray-900 mb-3">DP Parameters</h4>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                            <span className="text-gray-600">Clip Norm:</span>
                            <span className="font-semibold text-gray-900 ml-2">{config.clipNorm}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Noise σ:</span>
                            <span className="font-semibold text-gray-900 ml-2">{config.noiseSigma}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Target ε:</span>
                            <span className="font-semibold text-gray-900 ml-2">{config.epsilon}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Delta δ:</span>
                            <span className="font-semibold text-gray-900 ml-2">{config.delta}</span>
                        </div>
                    </div>

                    <button
                        onClick={handleTune}
                        className="mt-3 w-full py-2 rounded-lg text-sm font-semibold bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-colors"
                    >
                        🎛️ Tune Parameters
                    </button>
                </div>
            )}

            {/* Tuning Results */}
            {tuning && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                    <h4 className="font-semibold text-blue-900 mb-3">Tuning Results</h4>

                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-blue-700">Epsilon:</span>
                            <span className="font-semibold text-blue-900">{tuning.epsilon.toFixed(4)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-blue-700">Sigma:</span>
                            <span className="font-semibold text-blue-900">{tuning.sigma.toFixed(4)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-blue-700">Est. Accuracy Drop:</span>
                            <span className="font-semibold text-blue-900">{(tuning.estimatedAccuracyDrop * 100).toFixed(2)}%</span>
                        </div>
                    </div>

                    <p className="text-xs text-blue-700 mt-3">{tuning.recommendation}</p>
                </div>
            )}

            {/* Attack Resistance */}
            <div className="bg-purple-50 rounded-xl p-4 mb-6">
                <h4 className="font-semibold text-purple-900 mb-3">Attack Resistance</h4>

                {stats && (
                    <div className="mb-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-purple-700">Current Level:</span>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${stats.attackResistance === 'Strong'
                                    ? 'bg-green-100 text-green-700'
                                    : stats.attackResistance === 'Moderate'
                                        ? 'bg-yellow-100 text-yellow-700'
                                        : 'bg-red-100 text-red-700'
                                }`}>
                                {stats.attackResistance}
                            </span>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={() => handleAttackSimulation(true)}
                        className="py-2 rounded-lg text-sm font-semibold bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                    >
                        Test with DP
                    </button>
                    <button
                        onClick={() => handleAttackSimulation(false)}
                        className="py-2 rounded-lg text-sm font-semibold bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                    >
                        Test without DP
                    </button>
                </div>

                {attackResult && (
                    <div className={`mt-3 p-3 rounded-lg border ${attackResult.success
                            ? 'bg-red-50 border-red-200'
                            : 'bg-green-50 border-green-200'
                        }`}>
                        <p className={`text-sm font-semibold ${attackResult.success ? 'text-red-800' : 'text-green-800'
                            }`}>
                            {attackResult.success ? '❌ Attack Succeeded' : '✅ Attack Failed'}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">{attackResult.message}</p>
                    </div>
                )}
            </div>

            {/* Contribution History */}
            {stats && stats.history.length > 0 && (
                <div className="bg-gray-50 rounded-xl p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">Contribution History</h4>

                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {stats.history.slice(-5).reverse().map((entry, index) => (
                            <div key={index} className="bg-white rounded-lg p-3 text-sm">
                                <div className="flex justify-between items-center">
                                    <span className="font-semibold text-gray-900">Round {entry.round}</span>
                                    <span className="text-indigo-600 font-mono">ε = {entry.epsilon.toFixed(4)}</span>
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    {new Date(entry.timestamp).toLocaleString()}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Info */}
            <div className="mt-6 bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                <h4 className="font-semibold text-indigo-900 mb-2">ℹ️ What is Differential Privacy?</h4>
                <ul className="text-sm text-indigo-800 space-y-1">
                    <li>• Adds mathematical noise to gradients</li>
                    <li>• Prevents gradient inversion attacks</li>
                    <li>• Guarantees (ε, δ)-privacy</li>
                    <li>• Lower ε = stronger privacy</li>
                    <li>• Minimal accuracy impact (&lt;5%)</li>
                </ul>
            </div>
        </div>
    );
}

export default DifferentialPrivacyDashboard;
