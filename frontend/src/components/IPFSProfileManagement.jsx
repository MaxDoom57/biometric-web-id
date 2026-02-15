/**
 * IPFS Profile Management Component
 * UI for decentralized profile storage
 */

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { config } from '../config/wagmi';
import {
    saveProfileToIPFS,
    loadProfileFromIPFS,
    deleteProfileFromIPFS,
    getProfileMetadata,
    hasProfile,
    backupProfile
} from '../services/profileStorage';
import { testIPFSConnectivity } from '../services/ipfsService';

function IPFSProfileManagement({ user }) {
    const { address, isConnected } = useAccount();

    const [loading, setLoading] = useState(false);
    const [profileMetadata, setProfileMetadata] = useState(null);
    const [hasStoredProfile, setHasStoredProfile] = useState(false);
    const [connectivity, setConnectivity] = useState(null);
    const [password, setPassword] = useState('');
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [operation, setOperation] = useState(null); // 'save', 'load', 'delete'

    useEffect(() => {
        if (user?.did) {
            checkProfile();
            checkConnectivity();
        }
    }, [user?.did]);

    async function checkProfile() {
        try {
            const exists = await hasProfile(config, user.did);
            setHasStoredProfile(exists);

            if (exists) {
                const metadata = await getProfileMetadata(config, user.did);
                setProfileMetadata(metadata);
            }
        } catch (error) {
            console.error('[IPFS UI] Error checking profile:', error);
        }
    }

    async function checkConnectivity() {
        try {
            const result = await testIPFSConnectivity();
            setConnectivity(result);
        } catch (error) {
            console.error('[IPFS UI] Connectivity test failed:', error);
        }
    }

    function requestPassword(op) {
        setOperation(op);
        setPassword('');
        setShowPasswordModal(true);
    }

    async function handleSaveProfile() {
        if (!password) {
            alert('Please enter a password');
            return;
        }

        setLoading(true);
        setShowPasswordModal(false);

        try {
            // Collect profile data
            const profileData = {
                username: user.username,
                email: user.email,
                did: user.did,
                biometricHash: user.biometricHash,
                publicKey: user.publicKey,
                createdAt: user.createdAt,
                metadata: {
                    version: '1.0',
                    timestamp: Date.now()
                }
            };

            const result = await saveProfileToIPFS(config, user.did, profileData, password);

            alert(`Profile saved to IPFS!\n\nPrimary CID: ${result.primaryCID}\nBackup CID: ${result.backupCID}\nSize: ${(result.size / 1024).toFixed(2)} KB`);

            await checkProfile();

        } catch (error) {
            console.error('[IPFS UI] Save error:', error);
            alert('Failed to save profile: ' + error.message);
        } finally {
            setLoading(false);
            setPassword('');
        }
    }

    async function handleLoadProfile() {
        if (!password) {
            alert('Please enter a password');
            return;
        }

        setLoading(true);
        setShowPasswordModal(false);

        try {
            const result = await loadProfileFromIPFS(config, user.did, password);

            console.log('[IPFS UI] Loaded profile:', result.profileData);

            alert(`Profile loaded from IPFS!\n\nVersion: ${result.metadata.version}\nLast updated: ${new Date(result.metadata.timestamp * 1000).toLocaleString()}\nSize: ${(result.metadata.size / 1024).toFixed(2)} KB`);

        } catch (error) {
            console.error('[IPFS UI] Load error:', error);
            alert('Failed to load profile: ' + error.message);
        } finally {
            setLoading(false);
            setPassword('');
        }
    }

    async function handleDeleteProfile() {
        if (!confirm('Are you sure you want to delete your profile from IPFS? This cannot be undone.')) {
            return;
        }

        setLoading(true);

        try {
            await deleteProfileFromIPFS(config, user.did);
            alert('Profile deleted from IPFS successfully');
            await checkProfile();
        } catch (error) {
            console.error('[IPFS UI] Delete error:', error);
            alert('Failed to delete profile: ' + error.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleBackupProfile() {
        if (!password) {
            alert('Please enter a password');
            return;
        }

        setLoading(true);
        setShowPasswordModal(false);

        try {
            const result = await backupProfile(config, user.did, password);
            alert(`Backup created!\n\nNew Primary CID: ${result.primaryCID}\nNew Backup CID: ${result.backupCID}`);
        } catch (error) {
            console.error('[IPFS UI] Backup error:', error);
            alert('Failed to create backup: ' + error.message);
        } finally {
            setLoading(false);
            setPassword('');
        }
    }

    async function executeOperation() {
        switch (operation) {
            case 'save':
                await handleSaveProfile();
                break;
            case 'load':
                await handleLoadProfile();
                break;
            case 'backup':
                await handleBackupProfile();
                break;
            default:
                break;
        }
    }

    function formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    if (!user?.did) {
        return (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    📦
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">IPFS Profile Storage</h3>
                <p className="text-gray-600">
                    Please register and create a DID first
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                        📦
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">IPFS Profile Storage</h2>
                        <p className="text-gray-600">Decentralized, encrypted, censorship-resistant</p>
                    </div>
                </div>

                {/* DID Info */}
                <div className="bg-purple-50 rounded-xl p-4">
                    <div className="text-sm font-semibold text-purple-900 mb-1">Your DID</div>
                    <div className="font-mono text-purple-700">{user.did}</div>
                </div>
            </div>

            {/* Connectivity Status */}
            {connectivity && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">IPFS Connectivity</h3>

                    <div className="grid grid-cols-2 gap-4">
                        <div className={`p-4 rounded-xl ${connectivity.pinata ? 'bg-green-50' : 'bg-red-50'}`}>
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-2xl">📌</span>
                                <span className="font-semibold text-gray-900">Pinata</span>
                            </div>
                            <div className={`text-sm font-semibold ${connectivity.pinata ? 'text-green-700' : 'text-red-700'}`}>
                                {connectivity.pinata ? '✓ Connected' : '✗ Disconnected'}
                            </div>
                        </div>

                        <div className={`p-4 rounded-xl ${connectivity.web3Storage ? 'bg-green-50' : 'bg-red-50'}`}>
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-2xl">🌐</span>
                                <span className="font-semibold text-gray-900">Web3.Storage</span>
                            </div>
                            <div className={`text-sm font-semibold ${connectivity.web3Storage ? 'text-green-700' : 'text-red-700'}`}>
                                {connectivity.web3Storage ? '✓ Connected' : '✗ Disconnected'}
                            </div>
                        </div>
                    </div>

                    <div className="mt-4">
                        <div className="text-sm font-semibold text-gray-700 mb-2">Gateways</div>
                        <div className="grid grid-cols-2 gap-2">
                            {connectivity.gateways.map((gw, index) => (
                                <div key={index} className="flex items-center gap-2 text-sm">
                                    <span className={gw.available ? 'text-green-600' : 'text-red-600'}>
                                        {gw.available ? '✓' : '✗'}
                                    </span>
                                    <span className="text-gray-600 truncate">{gw.gateway.replace('https://', '')}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Profile Status */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Profile Status</h3>

                {hasStoredProfile && profileMetadata ? (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl">
                            <span className="text-3xl">✓</span>
                            <div>
                                <div className="font-semibold text-green-900">Profile Stored on IPFS</div>
                                <div className="text-sm text-green-700">Version {profileMetadata.version}</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 bg-gray-50 rounded-xl">
                                <div className="text-sm text-gray-600 mb-1">Primary CID</div>
                                <div className="font-mono text-xs text-gray-900 break-all">
                                    {profileMetadata.primaryCID}
                                </div>
                            </div>

                            {profileMetadata.backupCID && (
                                <div className="p-4 bg-gray-50 rounded-xl">
                                    <div className="text-sm text-gray-600 mb-1">Backup CID</div>
                                    <div className="font-mono text-xs text-gray-900 break-all">
                                        {profileMetadata.backupCID}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="p-3 bg-gray-50 rounded-lg">
                                <div className="text-xs text-gray-600 mb-1">Size</div>
                                <div className="font-semibold text-gray-900">{formatBytes(profileMetadata.size)}</div>
                            </div>

                            <div className="p-3 bg-gray-50 rounded-lg">
                                <div className="text-xs text-gray-600 mb-1">Version</div>
                                <div className="font-semibold text-gray-900">{profileMetadata.version}</div>
                            </div>

                            <div className="p-3 bg-gray-50 rounded-lg">
                                <div className="text-xs text-gray-600 mb-1">Last Updated</div>
                                <div className="font-semibold text-gray-900">
                                    {profileMetadata.lastUpdated.toLocaleDateString()}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-8 bg-gray-50 rounded-xl">
                        <div className="text-6xl mb-4">📦</div>
                        <p className="text-gray-600">No profile stored on IPFS</p>
                        <p className="text-sm text-gray-500 mt-2">Save your profile to get started</p>
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Actions</h3>

                <div className="grid grid-cols-2 gap-4">
                    <button
                        onClick={() => requestPassword('save')}
                        disabled={loading}
                        className="p-4 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transition-all disabled:opacity-50"
                    >
                        <div className="text-2xl mb-2">💾</div>
                        <div>{hasStoredProfile ? 'Update Profile' : 'Save Profile'}</div>
                        <div className="text-xs opacity-80 mt-1">Encrypt & upload to IPFS</div>
                    </button>

                    <button
                        onClick={() => requestPassword('load')}
                        disabled={loading || !hasStoredProfile}
                        className="p-4 rounded-xl font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-lg transition-all disabled:opacity-50"
                    >
                        <div className="text-2xl mb-2">📥</div>
                        <div>Load Profile</div>
                        <div className="text-xs opacity-80 mt-1">Download & decrypt from IPFS</div>
                    </button>

                    <button
                        onClick={() => requestPassword('backup')}
                        disabled={loading || !hasStoredProfile}
                        className="p-4 rounded-xl font-semibold bg-gradient-to-r from-green-600 to-teal-600 text-white hover:shadow-lg transition-all disabled:opacity-50"
                    >
                        <div className="text-2xl mb-2">🔄</div>
                        <div>Create Backup</div>
                        <div className="text-xs opacity-80 mt-1">Redundant pinning</div>
                    </button>

                    <button
                        onClick={handleDeleteProfile}
                        disabled={loading || !hasStoredProfile}
                        className="p-4 rounded-xl font-semibold bg-gradient-to-r from-red-600 to-pink-600 text-white hover:shadow-lg transition-all disabled:opacity-50"
                    >
                        <div className="text-2xl mb-2">🗑️</div>
                        <div>Delete Profile</div>
                        <div className="text-xs opacity-80 mt-1">Remove from IPFS</div>
                    </button>
                </div>
            </div>

            {/* Features */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Features</h3>

                <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                        <span className="text-2xl">🔒</span>
                        <div>
                            <div className="font-semibold text-gray-900">AES-256 Encryption</div>
                            <div className="text-sm text-gray-600">Client-side encryption</div>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <span className="text-2xl">🗜️</span>
                        <div>
                            <div className="font-semibold text-gray-900">Gzip Compression</div>
                            <div className="text-sm text-gray-600">~60% size reduction</div>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <span className="text-2xl">🔗</span>
                        <div>
                            <div className="font-semibold text-gray-900">Blockchain Anchored</div>
                            <div className="text-sm text-gray-600">Immutable CID storage</div>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <span className="text-2xl">🌐</span>
                        <div>
                            <div className="font-semibold text-gray-900">Redundant Pinning</div>
                            <div className="text-sm text-gray-600">Pinata + Web3.Storage</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Password Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-xl font-bold text-gray-900 mb-4">Enter Password</h3>
                        <p className="text-gray-600 mb-4">
                            This password will be used to encrypt/decrypt your profile.
                            <strong className="block mt-2 text-red-600">Do not lose this password!</strong>
                        </p>

                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter encryption password"
                            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent mb-4"
                            onKeyPress={(e) => e.key === 'Enter' && executeOperation()}
                        />

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowPasswordModal(false)}
                                className="flex-1 px-6 py-3 rounded-xl font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={executeOperation}
                                disabled={!password}
                                className="flex-1 px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transition-all disabled:opacity-50"
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading Overlay */}
            {loading && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 text-center">
                        <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-purple-200 border-t-purple-600 mb-4"></div>
                        <p className="text-gray-900 font-semibold">Processing...</p>
                        <p className="text-sm text-gray-600 mt-2">This may take a few moments</p>
                    </div>
                </div>
            )}
        </div>
    );
}

export default IPFSProfileManagement;
