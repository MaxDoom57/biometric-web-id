/**
 * Sync Status Component
 * Displays background sync queue status and statistics
 */

import { useState, useEffect } from 'react';
import { getSyncStats, getSyncStatus, clearCompletedItems } from '../services/syncQueue';
import { forceSyncNow, checkSyncHealth } from '../services/backgroundSync';

function SyncStatus({ compact = false }) {
    const [stats, setStats] = useState(null);
    const [status, setStatus] = useState(null);
    const [health, setHealth] = useState(null);
    const [syncing, setSyncing] = useState(false);

    useEffect(() => {
        loadStats();

        // Refresh every 10 seconds
        const interval = setInterval(loadStats, 10000);

        return () => clearInterval(interval);
    }, []);

    async function loadStats() {
        try {
            const [statsData, statusData, healthData] = await Promise.all([
                getSyncStats(),
                getSyncStatus(),
                checkSyncHealth()
            ]);

            setStats(statsData);
            setStatus(statusData);
            setHealth(healthData);
        } catch (error) {
            console.error('[SYNC STATUS] Error loading stats:', error);
        }
    }

    async function handleForceSync() {
        setSyncing(true);
        try {
            await forceSyncNow();
            await loadStats();
        } catch (error) {
            console.error('[SYNC STATUS] Force sync failed:', error);
        } finally {
            setSyncing(false);
        }
    }

    async function handleClearCompleted() {
        try {
            await clearCompletedItems();
            await loadStats();
        } catch (error) {
            console.error('[SYNC STATUS] Clear failed:', error);
        }
    }

    if (!stats || !status) {
        return <div className="text-gray-400 text-sm">Loading sync status...</div>;
    }

    if (compact) {
        return (
            <div className="flex items-center gap-3 text-sm">
                {/* Online/Offline Indicator */}
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${status.isOnline ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
                    <span className="text-gray-600">{status.isOnline ? 'Online' : 'Offline'}</span>
                </div>

                {/* Queue Status */}
                {stats.pending > 0 && (
                    <div className="flex items-center gap-2 bg-yellow-50 px-3 py-1 rounded-full">
                        <span className="text-yellow-700 font-semibold">{stats.pending} pending</span>
                    </div>
                )}

                {/* Sync Button */}
                {status.isOnline && stats.pending > 0 && (
                    <button
                        onClick={handleForceSync}
                        disabled={syncing}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                    >
                        {syncing ? 'Syncing...' : 'Sync Now'}
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        🔄
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Blockchain Sync</h3>
                        <p className="text-sm text-gray-500">Background synchronization status</p>
                    </div>
                </div>

                {/* Online/Offline Badge */}
                <div className={`px-4 py-2 rounded-full flex items-center gap-2 ${status.isOnline ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                    <div className={`w-2 h-2 rounded-full ${status.isOnline ? 'bg-green-500' : 'bg-red-500'
                        } animate-pulse`}></div>
                    <span className="font-semibold text-sm">{status.isOnline ? 'Online' : 'Offline'}</span>
                </div>
            </div>

            {/* Statistics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <StatCard
                    label="Total"
                    value={stats.total}
                    icon="📊"
                    color="blue"
                />
                <StatCard
                    label="Pending"
                    value={stats.pending}
                    icon="⏳"
                    color="yellow"
                />
                <StatCard
                    label="Synced"
                    value={stats.synced}
                    icon="✅"
                    color="green"
                />
                <StatCard
                    label="Failed"
                    value={stats.failed}
                    icon="❌"
                    color="red"
                />
            </div>

            {/* Health Status */}
            {health && (
                <div className={`p-4 rounded-xl mb-6 ${health.healthy ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
                    }`}>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">{health.healthy ? '✅' : '⚠️'}</span>
                        <span className={`font-semibold ${health.healthy ? 'text-green-900' : 'text-yellow-900'
                            }`}>
                            {health.healthy ? 'Sync Healthy' : 'Sync Issues Detected'}
                        </span>
                    </div>
                    {!health.healthy && health.oldItemsCount > 0 && (
                        <p className="text-sm text-yellow-800">
                            {health.oldItemsCount} item(s) pending for over 1 hour
                        </p>
                    )}
                </div>
            )}

            {/* Last Sync Info */}
            {status.lastSync && (
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div>
                            <span className="text-gray-600">Last Sync:</span>
                            <span className="ml-2 font-semibold text-gray-900">
                                {new Date(status.lastSync).toLocaleString()}
                            </span>
                        </div>
                        {status.lastSuccess && (
                            <div>
                                <span className="text-gray-600">Last Success:</span>
                                <span className="ml-2 font-semibold text-green-600">
                                    {new Date(status.lastSuccess).toLocaleString()}
                                </span>
                            </div>
                        )}
                    </div>
                    {status.lastError && (
                        <div className="mt-2 text-sm text-red-600">
                            <span className="font-semibold">Last Error:</span> {status.lastError}
                        </div>
                    )}
                </div>
            )}

            {/* Oldest Pending */}
            {stats.oldestPending && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
                    <h4 className="font-semibold text-yellow-900 mb-2">Oldest Pending Item</h4>
                    <div className="text-sm text-yellow-800 space-y-1">
                        <div>UUID: <span className="font-mono">{stats.oldestPending.uuid.substring(0, 8)}...</span></div>
                        <div>Type: <span className="font-semibold">{stats.oldestPending.proof_type}</span></div>
                        <div>Age: <span className="font-semibold">
                            {Math.round((Date.now() - new Date(stats.oldestPending.timestamp).getTime()) / 60000)} minutes
                        </span></div>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
                <button
                    onClick={handleForceSync}
                    disabled={syncing || !status.isOnline || stats.pending === 0}
                    className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {syncing ? (
                        <span className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Syncing...
                        </span>
                    ) : (
                        '🔄 Force Sync Now'
                    )}
                </button>

                <button
                    onClick={handleClearCompleted}
                    disabled={stats.synced === 0}
                    className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    🗑️ Clear Completed
                </button>

                <button
                    onClick={loadStats}
                    className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all"
                >
                    🔃 Refresh
                </button>
            </div>

            {/* Info */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h4 className="font-semibold text-blue-900 mb-2">ℹ️ How it works</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Offline proofs are queued automatically</li>
                    <li>• Background sync runs every minute when online</li>
                    <li>• Failed items retry with exponential backoff</li>
                    <li>• All proofs logged to blockchain for audit trail</li>
                </ul>
            </div>
        </div>
    );
}

function StatCard({ label, value, icon, color }) {
    const colors = {
        blue: 'bg-blue-50 text-blue-700 border-blue-200',
        yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200',
        green: 'bg-green-50 text-green-700 border-green-200',
        red: 'bg-red-50 text-red-700 border-red-200'
    };

    return (
        <div className={`p-4 rounded-xl border ${colors[color]}`}>
            <div className="text-2xl mb-2">{icon}</div>
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-sm opacity-80">{label}</div>
        </div>
    );
}

export default SyncStatus;
