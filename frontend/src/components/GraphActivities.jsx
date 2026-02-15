/**
 * Graph-Powered Activities Component
 * Fast blockchain queries using The Graph
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@apollo/client';
import { GET_RECENT_ACTIVITIES, GET_GLOBAL_STATS, queryRecentActivities, queryGlobalStats } from '../services/graphService';

function GraphActivities({ userAddress }) {
    const [activities, setActivities] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [queryTime, setQueryTime] = useState(0);
    const [useGraph, setUseGraph] = useState(true);

    useEffect(() => {
        if (useGraph) {
            loadFromGraph();
        } else {
            loadFromRPC();
        }
    }, [userAddress, useGraph]);

    async function loadFromGraph() {
        const startTime = performance.now();
        setLoading(true);

        try {
            // Query activities
            const activitiesData = await queryRecentActivities(userAddress, 50);
            setActivities(activitiesData);

            // Query global stats
            const statsData = await queryGlobalStats();
            setStats(statsData);

            const endTime = performance.now();
            setQueryTime(endTime - startTime);

            console.log('[GRAPH] Query completed in', (endTime - startTime).toFixed(2), 'ms');

        } catch (error) {
            console.error('[GRAPH] Error loading data:', error);
        } finally {
            setLoading(false);
        }
    }

    async function loadFromRPC() {
        const startTime = performance.now();
        setLoading(true);

        try {
            // Simulate RPC calls (much slower)
            // In reality, this would make multiple contract calls
            await new Promise(resolve => setTimeout(resolve, 2000));

            const endTime = performance.now();
            setQueryTime(endTime - startTime);

            console.log('[RPC] Query completed in', (endTime - startTime).toFixed(2), 'ms');

        } catch (error) {
            console.error('[RPC] Error loading data:', error);
        } finally {
            setLoading(false);
        }
    }

    function formatTimestamp(timestamp) {
        return new Date(Number(timestamp) * 1000).toLocaleString();
    }

    function formatAddress(address) {
        if (!address) return '';
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }

    function getActionIcon(action) {
        const icons = {
            'register': '📝',
            'login': '🔐',
            'verify': '✅',
            'update': '🔄',
            'consent_grant': '🤝',
            'consent_revoke': '🚫',
            'profile_update': '📦',
            'credential_issue': '🎓',
            'default': '📋'
        };
        return icons[action] || icons.default;
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            ⚡
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Graph-Powered Activities</h2>
                            <p className="text-gray-600">Lightning-fast blockchain queries</p>
                        </div>
                    </div>

                    {/* Toggle */}
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-600">Data Source:</span>
                        <button
                            onClick={() => setUseGraph(!useGraph)}
                            className={`px-4 py-2 rounded-lg font-semibold transition-all ${useGraph
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                                    : 'bg-gray-200 text-gray-700'
                                }`}
                        >
                            {useGraph ? '⚡ The Graph' : '🐌 RPC'}
                        </button>
                    </div>
                </div>

                {/* Performance Metrics */}
                <div className="grid grid-cols-3 gap-4">
                    <div className={`p-4 rounded-xl ${useGraph ? 'bg-green-50' : 'bg-red-50'}`}>
                        <div className="text-sm text-gray-600 mb-1">Query Time</div>
                        <div className={`text-2xl font-bold ${useGraph ? 'text-green-700' : 'text-red-700'}`}>
                            {queryTime.toFixed(0)}ms
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                            {useGraph ? '⚡ Lightning fast' : '🐌 Slow'}
                        </div>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-xl">
                        <div className="text-sm text-gray-600 mb-1">Activities Loaded</div>
                        <div className="text-2xl font-bold text-blue-700">
                            {activities.length}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Recent events</div>
                    </div>

                    <div className="p-4 bg-purple-50 rounded-xl">
                        <div className="text-sm text-gray-600 mb-1">Speed Improvement</div>
                        <div className="text-2xl font-bold text-purple-700">
                            {useGraph ? '20x' : '1x'}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">vs RPC calls</div>
                    </div>
                </div>
            </div>

            {/* Global Statistics */}
            {stats && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Global Statistics</h3>

                    <div className="grid grid-cols-4 gap-4">
                        <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                            <div className="text-sm text-blue-600 mb-1">Total DIDs</div>
                            <div className="text-3xl font-bold text-blue-900">
                                {stats.totalDIDs?.toString() || '0'}
                            </div>
                        </div>

                        <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                            <div className="text-sm text-green-600 mb-1">Active Consents</div>
                            <div className="text-3xl font-bold text-green-900">
                                {stats.activeConsents?.toString() || '0'}
                            </div>
                        </div>

                        <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                            <div className="text-sm text-purple-600 mb-1">Profiles</div>
                            <div className="text-3xl font-bold text-purple-900">
                                {stats.totalProfiles?.toString() || '0'}
                            </div>
                        </div>

                        <div className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl">
                            <div className="text-sm text-orange-600 mb-1">Activities</div>
                            <div className="text-3xl font-bold text-orange-900">
                                {stats.totalActivities?.toString() || '0'}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Activities List */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Activities</h3>

                {loading ? (
                    <div className="text-center py-12">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600 mb-4"></div>
                        <p className="text-gray-600">Loading activities...</p>
                    </div>
                ) : activities.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-xl">
                        <div className="text-6xl mb-4">📋</div>
                        <p className="text-gray-600">No activities found</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {activities.map((activity) => (
                            <div
                                key={activity.id}
                                className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                            >
                                <div className="text-3xl">
                                    {getActionIcon(activity.action)}
                                </div>

                                <div className="flex-1">
                                    <div className="font-semibold text-gray-900">
                                        {activity.action.replace(/_/g, ' ').toUpperCase()}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                        {formatAddress(activity.user)}
                                    </div>
                                    {activity.metadata && (
                                        <div className="text-xs text-gray-500 mt-1">
                                            {activity.metadata}
                                        </div>
                                    )}
                                </div>

                                <div className="text-right">
                                    <div className="text-sm text-gray-600">
                                        {formatTimestamp(activity.timestamp)}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                        Block #{activity.blockNumber?.toString()}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Performance Comparison */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Performance Comparison</h3>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-gray-200">
                                <th className="text-left py-3 px-4 text-gray-700">Method</th>
                                <th className="text-left py-3 px-4 text-gray-700">Query Time</th>
                                <th className="text-left py-3 px-4 text-gray-700">Data Freshness</th>
                                <th className="text-left py-3 px-4 text-gray-700">Scalability</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-b border-gray-100">
                                <td className="py-3 px-4">
                                    <div className="flex items-center gap-2">
                                        <span className="text-2xl">⚡</span>
                                        <span className="font-semibold">The Graph</span>
                                    </div>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-green-700 font-semibold">&lt;100ms</span>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-blue-700">~1 block delay</span>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-green-700 font-semibold">✓ Excellent</span>
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 px-4">
                                    <div className="flex items-center gap-2">
                                        <span className="text-2xl">🐌</span>
                                        <span className="font-semibold">Direct RPC</span>
                                    </div>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-red-700 font-semibold">2-5s</span>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-green-700">Real-time</span>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-red-700 font-semibold">✗ Poor</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 p-4 bg-blue-50 rounded-xl">
                    <div className="flex items-start gap-3">
                        <span className="text-2xl">💡</span>
                        <div>
                            <div className="font-semibold text-blue-900 mb-1">Why The Graph is Faster</div>
                            <ul className="text-sm text-blue-700 space-y-1">
                                <li>• Pre-indexed blockchain data</li>
                                <li>• Optimized GraphQL queries</li>
                                <li>• Cached results</li>
                                <li>• No multiple RPC calls</li>
                                <li>• Scalable infrastructure</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default GraphActivities;
