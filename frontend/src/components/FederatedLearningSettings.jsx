/**
 * Federated Learning Settings Component
 * Opt-in/out and contribution management
 */

import { useState, useEffect } from 'react';
import {
    getFLOptIn,
    setFLOptIn,
    checkFLEligibility,
    getFLStats,
    getFLServerStatus,
    simulateFLContribution
} from '../services/flService';
import { useAuth } from '../context/AuthContext';

function FederatedLearningSettings() {
    const { user } = useAuth();
    const [optedIn, setOptedIn] = useState(false);
    const [eligibility, setEligibility] = useState(null);
    const [stats, setStats] = useState(null);
    const [serverStatus, setServerStatus] = useState(null);
    const [contributing, setContributing] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        try {
            const [optIn, elig, flStats, flServer] = await Promise.all([
                getFLOptIn(),
                checkFLEligibility(),
                getFLStats(),
                getFLServerStatus()
            ]);

            setOptedIn(optIn);
            setEligibility(elig);
            setStats(flStats);
            setServerStatus(flServer);
        } catch (error) {
            console.error('[FL SETTINGS] Error loading data:', error);
        } finally {
            setLoading(false);
        }
    }

    async function handleOptInToggle() {
        const newOptIn = !optedIn;
        await setFLOptIn(newOptIn, user?.username);
        setOptedIn(newOptIn);

        if (newOptIn) {
            // Refresh eligibility
            const elig = await checkFLEligibility();
            setEligibility(elig);
        }
    }

    async function handleContribute() {
        if (!user?.username) return;

        setContributing(true);
        try {
            const result = await simulateFLContribution(user.username);

            if (result.success) {
                // Refresh stats
                const newStats = await getFLStats();
                setStats(newStats);
            }
        } catch (error) {
            console.error('[FL SETTINGS] Contribution error:', error);
        } finally {
            setContributing(false);
        }
    }

    if (loading) {
        return (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-200 border-t-purple-600"></div>
                    <p className="text-gray-600 mt-4">Loading FL settings...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    🤝
                </div>
                <div>
                    <h3 className="text-lg font-bold text-gray-900">Federated Learning</h3>
                    <p className="text-sm text-gray-500">Collaborative model improvement</p>
                </div>
            </div>

            {/* Opt-in Toggle */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Participate in FL</h4>
                        <p className="text-sm text-gray-600">
                            Help improve biometric recognition for everyone
                        </p>
                    </div>

                    <button
                        onClick={handleOptInToggle}
                        className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${optedIn ? 'bg-purple-600' : 'bg-gray-300'
                            }`}
                    >
                        <span
                            className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${optedIn ? 'translate-x-7' : 'translate-x-1'
                                }`}
                        />
                    </button>
                </div>

                {optedIn && (
                    <div className="bg-white rounded-lg p-4">
                        <div className="flex items-center gap-2 text-sm text-green-700">
                            <span>✓</span>
                            <span className="font-semibold">You're contributing to FL</span>
                        </div>
                        <p className="text-xs text-gray-600 mt-2">
                            Your device will train locally and share only model updates (no raw data)
                        </p>
                    </div>
                )}
            </div>

            {/* Eligibility */}
            {eligibility && (
                <div className={`rounded-xl p-4 mb-6 ${eligibility.eligible
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-yellow-50 border border-yellow-200'
                    }`}>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">{eligibility.eligible ? '✅' : '⚠️'}</span>
                        <h4 className={`font-semibold ${eligibility.eligible ? 'text-green-900' : 'text-yellow-900'
                            }`}>
                            {eligibility.eligible ? 'Device Eligible' : 'Limited Eligibility'}
                        </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                        <div>
                            <span className="text-gray-600">CPU Cores:</span>
                            <span className="font-semibold text-gray-900 ml-2">{eligibility.cpuCores}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Memory:</span>
                            <span className="font-semibold text-gray-900 ml-2">{eligibility.memory} GB</span>
                        </div>
                    </div>

                    {!eligibility.eligible && (
                        <p className="text-xs text-yellow-700 mt-2">
                            {eligibility.reason}
                        </p>
                    )}
                </div>
            )}

            {/* Statistics */}
            {stats && stats.totalContributions > 0 && (
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                    <h4 className="font-semibold text-gray-900 mb-3">Your Contributions</h4>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <div className="text-2xl font-bold text-purple-600">{stats.totalContributions}</div>
                            <div className="text-sm text-gray-600">Total Contributions</div>
                        </div>
                        <div>
                            <div className="text-2xl font-bold text-blue-600">{stats.totalExamples}</div>
                            <div className="text-sm text-gray-600">Training Examples</div>
                        </div>
                    </div>

                    {stats.lastContribution && (
                        <div className="mt-3 pt-3 border-t border-gray-200 text-sm">
                            <span className="text-gray-600">Last contribution:</span>
                            <span className="font-semibold text-gray-900 ml-2">
                                {new Date(stats.lastContribution).toLocaleDateString()}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* Server Status */}
            {serverStatus && (
                <div className="bg-blue-50 rounded-xl p-4 mb-6">
                    <h4 className="font-semibold text-blue-900 mb-3">Global FL Status</h4>

                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-blue-700">Status:</span>
                            <span className={`font-semibold ${serverStatus.active ? 'text-green-700' : 'text-gray-700'
                                }`}>
                                {serverStatus.active ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-blue-700">Rounds:</span>
                            <span className="font-semibold text-blue-900">
                                {serverStatus.rounds_completed} / {serverStatus.total_rounds}
                            </span>
                        </div>

                        {serverStatus.latest_round && (
                            <>
                                <div className="flex justify-between">
                                    <span className="text-blue-700">Clients:</span>
                                    <span className="font-semibold text-blue-900">
                                        {serverStatus.latest_round.num_clients}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-blue-700">Accuracy:</span>
                                    <span className="font-semibold text-blue-900">
                                        {(serverStatus.latest_round.avg_accuracy * 100).toFixed(1)}%
                                    </span>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Contribute Button */}
            {optedIn && eligibility?.eligible && (
                <button
                    onClick={handleContribute}
                    disabled={contributing}
                    className={`w-full py-3 rounded-xl font-semibold transition-all ${contributing
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:shadow-lg'
                        }`}
                >
                    {contributing ? 'Contributing...' : '🚀 Contribute Now (Test)'}
                </button>
            )}

            {/* Info */}
            <div className="mt-6 bg-purple-50 border border-purple-200 rounded-xl p-4">
                <h4 className="font-semibold text-purple-900 mb-2">ℹ️ How it works</h4>
                <ul className="text-sm text-purple-800 space-y-1">
                    <li>• Your device trains locally on your data</li>
                    <li>• Only model updates are shared (no raw data)</li>
                    <li>• Helps improve accuracy for everyone</li>
                    <li>• Completely privacy-preserving</li>
                    <li>• You can opt out anytime</li>
                </ul>
            </div>
        </div>
    );
}

export default FederatedLearningSettings;
