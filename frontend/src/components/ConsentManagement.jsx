/**
 * Consent Management Component
 * Full-featured UI for granular consent control
 */

import { useState, useEffect } from 'react';
import { useAccount, useSignTypedData } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { config } from '../config/wagmi';
import { DATA_FIELDS, COMMON_VERIFIERS, EIP712_DOMAIN, EIP712_TYPES } from '../config/wagmi';
import {
    grantConsent,
    grantConsentBatch,
    revokeConsent,
    updateConsentFields,
    getActiveConsents,
    estimateConsentGas
} from '../services/consentService';
import ZKProofModal from './ZKProofModal';

function ConsentManagement() {
    const { address, isConnected } = useAccount();
    const { signTypedDataAsync } = useSignTypedData();

    const [activeConsents, setActiveConsents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showGrantModal, setShowGrantModal] = useState(false);
    const [showBatchModal, setShowBatchModal] = useState(false);
    const [showZKModal, setShowZKModal] = useState(false);

    // Grant form state
    const [selectedVerifier, setSelectedVerifier] = useState('');
    const [customVerifier, setCustomVerifier] = useState('');
    const [selectedFields, setSelectedFields] = useState([]);
    const [expiryDays, setExpiryDays] = useState(365);
    const [purpose, setPurpose] = useState('');
    const [useGasless, setUseGasless] = useState(false);

    // Batch grant state
    const [batchConsents, setBatchConsents] = useState([]);

    // Gas estimation
    const [estimatedGas, setEstimatedGas] = useState(null);

    useEffect(() => {
        if (isConnected && address) {
            loadConsents();
        }
    }, [isConnected, address]);

    async function loadConsents() {
        setLoading(true);
        try {
            const consents = await getActiveConsents(config, address);
            setActiveConsents(consents);
        } catch (error) {
            console.error('[CONSENT UI] Error loading consents:', error);
        } finally {
            setLoading(false);
        }
    }

    async function handleGrantConsent() {
        if (!selectedFields.length) {
            alert('Please select at least one field');
            return;
        }

        const verifierAddress = customVerifier || selectedVerifier;
        if (!verifierAddress) {
            alert('Please select or enter a verifier address');
            return;
        }

        setLoading(true);
        try {
            const expiresAt = expiryDays > 0
                ? Math.floor(Date.now() / 1000) + (expiryDays * 24 * 60 * 60)
                : 0;

            if (useGasless) {
                // EIP-712 gasless signature
                const message = {
                    verifier: verifierAddress,
                    fields: selectedFields,
                    expiresAt,
                    purpose,
                    nonce: Date.now(),
                };

                const signature = await signTypedDataAsync({
                    domain: EIP712_DOMAIN,
                    types: EIP712_TYPES,
                    primaryType: 'Consent',
                    message,
                });

                console.log('[CONSENT UI] Gasless signature:', signature);
                alert('Gasless consent signed! (In production, send to relayer)');

            } else {
                // On-chain transaction
                await grantConsent(config, verifierAddress, selectedFields, expiresAt, purpose);
                alert('Consent granted successfully!');
            }

            // Reset form
            setSelectedVerifier('');
            setCustomVerifier('');
            setSelectedFields([]);
            setPurpose('');
            setShowGrantModal(false);

            // Reload consents
            await loadConsents();

        } catch (error) {
            console.error('[CONSENT UI] Error granting consent:', error);
            alert('Failed to grant consent: ' + error.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleBatchGrant() {
        if (!batchConsents.length) {
            alert('Please add at least one consent');
            return;
        }

        setLoading(true);
        try {
            await grantConsentBatch(config, batchConsents);
            alert(`${batchConsents.length} consents granted successfully!`);

            // Reset
            setBatchConsents([]);
            setShowBatchModal(false);

            // Reload
            await loadConsents();

        } catch (error) {
            console.error('[CONSENT UI] Error granting batch consents:', error);
            alert('Failed to grant batch consents: ' + error.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleRevokeConsent(verifier) {
        if (!confirm('Are you sure you want to revoke this consent?')) return;

        setLoading(true);
        try {
            await revokeConsent(config, verifier);
            alert('Consent revoked successfully!');
            await loadConsents();
        } catch (error) {
            console.error('[CONSENT UI] Error revoking consent:', error);
            alert('Failed to revoke consent: ' + error.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleUpdateFields(verifier, currentFields) {
        const newFieldsStr = prompt('Enter new fields (comma-separated):', currentFields.join(', '));
        if (!newFieldsStr) return;

        const newFields = newFieldsStr.split(',').map(f => f.trim());

        setLoading(true);
        try {
            await updateConsentFields(config, verifier, newFields);
            alert('Consent fields updated successfully!');
            await loadConsents();
        } catch (error) {
            console.error('[CONSENT UI] Error updating fields:', error);
            alert('Failed to update fields: ' + error.message);
        } finally {
            setLoading(false);
        }
    }

    function toggleField(fieldId) {
        setSelectedFields(prev =>
            prev.includes(fieldId)
                ? prev.filter(f => f !== fieldId)
                : [...prev, fieldId]
        );
    }

    function addToBatch() {
        const verifierAddress = customVerifier || selectedVerifier;
        if (!verifierAddress || !selectedFields.length) {
            alert('Please select verifier and fields');
            return;
        }

        const expiresAt = expiryDays > 0
            ? Math.floor(Date.now() / 1000) + (expiryDays * 24 * 60 * 60)
            : 0;

        setBatchConsents(prev => [...prev, {
            verifier: verifierAddress,
            fields: selectedFields,
            expiresAt,
            purpose,
        }]);

        // Reset form
        setSelectedVerifier('');
        setCustomVerifier('');
        setSelectedFields([]);
        setPurpose('');
    }

    function getVerifierName(address) {
        const verifier = COMMON_VERIFIERS.find(v => v.address.toLowerCase() === address.toLowerCase());
        return verifier ? `${verifier.icon} ${verifier.name}` : address.slice(0, 10) + '...';
    }

    function formatDate(timestamp) {
        if (timestamp === 0) return 'Never';
        return new Date(timestamp * 1000).toLocaleDateString();
    }

    if (!isConnected) {
        return (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    🔐
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Connect Your Wallet</h3>
                <p className="text-gray-600 mb-6">
                    Connect your wallet to manage consent permissions
                </p>
                <ConnectButton />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            🔐
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Consent Management</h2>
                            <p className="text-gray-600">Granular control over your data access</p>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={() => setShowGrantModal(true)}
                            className="px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-lg transition-all"
                        >
                            + Grant Consent
                        </button>
                        <button
                            onClick={() => setShowBatchModal(true)}
                            className="px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transition-all"
                        >
                            📦 Batch Grant
                        </button>
                    </div>
                </div>
            </div>

            {/* Active Consents */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Active Consents ({activeConsents.length})</h3>

                {loading ? (
                    <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                        <p className="text-gray-600 mt-4">Loading consents...</p>
                    </div>
                ) : activeConsents.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-xl">
                        <div className="text-6xl mb-4">🔒</div>
                        <p className="text-gray-600">No active consents</p>
                        <p className="text-sm text-gray-500 mt-2">Grant consent to allow entities to access your data</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-gray-200">
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Verifier</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Fields</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Purpose</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Granted</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Expires</th>
                                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {activeConsents.map((consent, index) => (
                                    <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                                        <td className="py-4 px-4">
                                            <div className="font-semibold text-gray-900">
                                                {getVerifierName(consent.verifier)}
                                            </div>
                                            <div className="text-xs text-gray-500 font-mono">
                                                {consent.verifier.slice(0, 10)}...
                                            </div>
                                        </td>
                                        <td className="py-4 px-4">
                                            <div className="flex flex-wrap gap-1">
                                                {consent.fields.map((field, i) => (
                                                    <span
                                                        key={i}
                                                        className="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold"
                                                    >
                                                        {field}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="py-4 px-4 text-sm text-gray-600">
                                            {consent.purpose || 'Not specified'}
                                        </td>
                                        <td className="py-4 px-4 text-sm text-gray-600">
                                            {formatDate(consent.grantedAt)}
                                        </td>
                                        <td className="py-4 px-4 text-sm text-gray-600">
                                            {formatDate(consent.expiresAt)}
                                        </td>
                                        <td className="py-4 px-4">
                                            <div className="flex gap-2 justify-end">
                                                <button
                                                    onClick={() => handleUpdateFields(consent.verifier, consent.fields)}
                                                    className="px-3 py-1 rounded-lg text-sm font-semibold bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleRevokeConsent(consent.verifier)}
                                                    className="px-3 py-1 rounded-lg text-sm font-semibold bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                                                >
                                                    Revoke
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Privacy Tools */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Privacy Tools (Zero-Knowledge)</h3>
                <div className="p-4 bg-purple-50 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-2xl">
                            🕵️
                        </div>
                        <div>
                            <div className="font-semibold text-purple-900">Prove Age ≥ 18</div>
                            <div className="text-sm text-purple-700">Generate a cryptographic proof without revealing your birth date.</div>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowZKModal(true)}
                        className="px-6 py-2 rounded-lg font-semibold bg-purple-600 text-white hover:bg-purple-700 transition-colors shadow-sm"
                    >
                        Generate Proof
                    </button>
                </div>
            </div>

            {/* ZK Proof Modal */}
            <ZKProofModal
                isOpen={showZKModal}
                onClose={() => setShowZKModal(false)}
            />

            {/* Grant Modal */}
            {showGrantModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200">
                            <h3 className="text-xl font-bold text-gray-900">Grant Consent</h3>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Verifier Selection */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Select Verifier
                                </label>
                                <select
                                    value={selectedVerifier}
                                    onChange={(e) => setSelectedVerifier(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                >
                                    <option value="">Choose a verifier...</option>
                                    {COMMON_VERIFIERS.map((verifier, index) => (
                                        <option key={index} value={verifier.address}>
                                            {verifier.icon} {verifier.name} - {verifier.description}
                                        </option>
                                    ))}
                                </select>

                                <div className="mt-3">
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Or enter custom address
                                    </label>
                                    <input
                                        type="text"
                                        value={customVerifier}
                                        onChange={(e) => setCustomVerifier(e.target.value)}
                                        placeholder="0x..."
                                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                                    />
                                </div>
                            </div>

                            {/* Field Selection */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-3">
                                    Select Fields to Share
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    {DATA_FIELDS.map((field) => (
                                        <div
                                            key={field.id}
                                            onClick={() => toggleField(field.id)}
                                            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedFields.includes(field.id)
                                                ? 'border-blue-500 bg-blue-50'
                                                : 'border-gray-200 hover:border-gray-300'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedFields.includes(field.id)}
                                                    onChange={() => { }}
                                                    className="w-5 h-5"
                                                />
                                                <div>
                                                    <div className="font-semibold text-gray-900">{field.label}</div>
                                                    <div className="text-xs text-gray-500">{field.description}</div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Purpose */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Purpose
                                </label>
                                <input
                                    type="text"
                                    value={purpose}
                                    onChange={(e) => setPurpose(e.target.value)}
                                    placeholder="e.g., Identity verification"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Expiry */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Expiry (days)
                                </label>
                                <input
                                    type="number"
                                    value={expiryDays}
                                    onChange={(e) => setExpiryDays(parseInt(e.target.value))}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <p className="text-xs text-gray-500 mt-1">Set to 0 for no expiry</p>
                            </div>

                            {/* Gasless Option */}
                            <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-xl">
                                <input
                                    type="checkbox"
                                    checked={useGasless}
                                    onChange={(e) => setUseGasless(e.target.checked)}
                                    className="w-5 h-5"
                                />
                                <div>
                                    <div className="font-semibold text-purple-900">Use Gasless Signature (EIP-712)</div>
                                    <div className="text-xs text-purple-700">Sign consent off-chain (no gas fees)</div>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-200 flex gap-3">
                            <button
                                onClick={() => setShowGrantModal(false)}
                                className="flex-1 px-6 py-3 rounded-xl font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleGrantConsent}
                                disabled={loading}
                                className="flex-1 px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-lg transition-all disabled:opacity-50"
                            >
                                {loading ? 'Processing...' : 'Grant Consent'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Batch Modal */}
            {showBatchModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200">
                            <h3 className="text-xl font-bold text-gray-900">Batch Grant Consents</h3>
                            <p className="text-sm text-gray-600 mt-1">Add multiple consents and grant them in one transaction</p>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Add to Batch Form */}
                            <div className="bg-purple-50 rounded-xl p-4 space-y-4">
                                <h4 className="font-semibold text-purple-900">Add Consent to Batch</h4>

                                {/* Same form fields as grant modal */}
                                <select
                                    value={selectedVerifier}
                                    onChange={(e) => setSelectedVerifier(e.target.value)}
                                    className="w-full px-4 py-2 rounded-lg border border-purple-200"
                                >
                                    <option value="">Choose verifier...</option>
                                    {COMMON_VERIFIERS.map((v, i) => (
                                        <option key={i} value={v.address}>{v.icon} {v.name}</option>
                                    ))}
                                </select>

                                <div className="grid grid-cols-4 gap-2">
                                    {DATA_FIELDS.map((field) => (
                                        <div
                                            key={field.id}
                                            onClick={() => toggleField(field.id)}
                                            className={`p-2 rounded-lg border cursor-pointer text-sm ${selectedFields.includes(field.id)
                                                ? 'border-purple-500 bg-purple-100'
                                                : 'border-gray-200'
                                                }`}
                                        >
                                            {field.label}
                                        </div>
                                    ))}
                                </div>

                                <button
                                    onClick={addToBatch}
                                    className="w-full px-4 py-2 rounded-lg font-semibold bg-purple-600 text-white hover:bg-purple-700"
                                >
                                    + Add to Batch
                                </button>
                            </div>

                            {/* Batch List */}
                            <div>
                                <h4 className="font-semibold text-gray-900 mb-3">Batch Queue ({batchConsents.length})</h4>
                                {batchConsents.length === 0 ? (
                                    <p className="text-gray-500 text-center py-8">No consents in batch</p>
                                ) : (
                                    <div className="space-y-2">
                                        {batchConsents.map((consent, index) => (
                                            <div key={index} className="p-4 bg-gray-50 rounded-lg flex justify-between items-center">
                                                <div>
                                                    <div className="font-semibold">{getVerifierName(consent.verifier)}</div>
                                                    <div className="text-sm text-gray-600">
                                                        {consent.fields.join(', ')}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => setBatchConsents(prev => prev.filter((_, i) => i !== index))}
                                                    className="text-red-600 hover:text-red-700"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-200 flex gap-3">
                            <button
                                onClick={() => setShowBatchModal(false)}
                                className="flex-1 px-6 py-3 rounded-xl font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleBatchGrant}
                                disabled={loading || batchConsents.length === 0}
                                className="flex-1 px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg disabled:opacity-50"
                            >
                                {loading ? 'Processing...' : `Grant ${batchConsents.length} Consents`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ConsentManagement;
