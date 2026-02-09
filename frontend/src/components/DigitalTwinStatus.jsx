/**
 * Digital Twin Status Component
 * Displays adaptive biometric matching statistics and drift information
 */

import { useState, useEffect } from 'react';
import { getTwinStatistics, getTwinMetadata, getDriftVector } from '../services/digitalTwin';

function DigitalTwinStatus({ compact = false }) {
    const [stats, setStats] = useState(null);
    const [metadata, setMetadata] = useState(null);
    const [hasDrift, setHasDrift] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();

        // Refresh every 30 seconds
        const interval = setInterval(loadStats, 30000);

        return () => clearInterval(interval);
    }, []);

    async function loadStats() {
        try {
            const [statsData, metadataData, driftVector] = await Promise.all([
                getTwinStatistics(),
                getTwinMetadata(),
                getDriftVector()
            ]);

            setStats(statsData);
            setMetadata(metadataData);
            setHasDrift(!!driftVector);
            setLoading(false);
        } catch (error) {
            console.error('[DIGITAL TWIN STATUS] Error loading stats:', error);
            setLoading(false);
        }
    }

    if (loading) {
        return <div className="text-gray-400 text-sm">Loading digital twin status...</div>;
    }

    if (!stats || !stats.initialized) {
        return (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-600">
                    <span className="text-2xl">🤖</span>
                    <div>
                        <h4 className="font-semibold">Digital Twin Not Initialized</h4>
                        <p className="text-sm text-gray-500">Will activate on first login</p>
                    </div>
                </div>
            </div>
        );
    }

    if (compact) {
        return (
            <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-2">
                    <span className="text-lg">🤖</span>
                    <span className="text-gray-600">Digital Twin</span>
                </div>

                {hasDrift && (
                    <div className="bg-blue-50 px-3 py-1 rounded-full">
                        <span className="text-blue-700 font-semibold">
                            {stats.updateCount} adaptations
                        </span>
                    </div>
                )}

                {!hasDrift && (
                    <div className="bg-gray-50 px-3 py-1 rounded-full">
                        <span className="text-gray-600">No drift detected</span>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        🤖
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Digital Twin</h3>
                        <p className="text-sm text-gray-500">Adaptive biometric matching</p>
                    </div>
                </div>

                {/* Status Badge */}
                <div className={`px-4 py-2 rounded-full flex items-center gap-2 ${hasDrift ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                    }`}>
                    <div className={`w-2 h-2 rounded-full ${hasDrift ? 'bg-blue-500' : 'bg-green-500'
                        } animate-pulse`}></div>
                    <span className="font-semibold text-sm">
                        {hasDrift ? 'Adapting' : 'Baseline'}
                    </span>
                </div>
            </div>

            {/* Statistics Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
                <StatCard
                    label="Adaptations"
                    value={stats.updateCount || 0}
                    icon="🔄"
                    color="blue"
                />
                <StatCard
                    label="Last Confidence"
                    value={stats.lastConfidence ? `${(stats.lastConfidence * 100).toFixed(1)}%` : 'N/A'}
                    icon="📊"
                    color="green"
                />
            </div>

            {/* Drift Status */}
            <div className={`p-4 rounded-xl mb-6 ${hasDrift ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50 border border-gray-200'
                }`}>
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{hasDrift ? '📈' : '📉'}</span>
                    <span className={`font-semibold ${hasDrift ? 'text-blue-900' : 'text-gray-900'
                        }`}>
                        {hasDrift ? 'Drift Vector Active' : 'No Drift Detected'}
                    </span>
                </div>
                <p className="text-sm text-gray-600">
                    {hasDrift
                        ? 'Your biometric model is adapting to appearance changes'
                        : 'Your biometric signature is stable'
                    }
                </p>
            </div>

            {/* Timeline */}
            {metadata && (
                <div className="bg-gray-50 rounded-xl p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">Timeline</h4>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Created:</span>
                            <span className="font-semibold text-gray-900">
                                {new Date(metadata.createdAt).toLocaleDateString()}
                            </span>
                        </div>
                        {metadata.lastUpdate && (
                            <div className="flex justify-between">
                                <span className="text-gray-600">Last Update:</span>
                                <span className="font-semibold text-gray-900">
                                    {new Date(metadata.lastUpdate).toLocaleDateString()}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span className="text-gray-600">Total Updates:</span>
                            <span className="font-semibold text-gray-900">
                                {metadata.updateCount || 0}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Info */}
            <div className="mt-6 bg-purple-50 border border-purple-200 rounded-xl p-4">
                <h4 className="font-semibold text-purple-900 mb-2">ℹ️ How it works</h4>
                <ul className="text-sm text-purple-800 space-y-1">
                    <li>• Learns from high-confidence matches</li>
                    <li>• Adapts to aging and appearance changes</li>
                    <li>• Maintains security while improving accuracy</li>
                    <li>• No re-enrollment needed</li>
                </ul>
            </div>
        </div>
    );
}

function StatCard({ label, value, icon, color }) {
    const colors = {
        blue: 'bg-blue-50 text-blue-700 border-blue-200',
        green: 'bg-green-50 text-green-700 border-green-200',
        purple: 'bg-purple-50 text-purple-700 border-purple-200',
        gray: 'bg-gray-50 text-gray-700 border-gray-200'
    };

    return (
        <div className={`p-4 rounded-xl border ${colors[color]}`}>
            <div className="text-2xl mb-2">{icon}</div>
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-sm opacity-80">{label}</div>
        </div>
    );
}

export default DigitalTwinStatus;
