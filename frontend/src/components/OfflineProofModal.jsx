/**
 * Offline Proof Modal Component
 * Displays QR code for offline identity verification
 */

import { useState } from 'react';
import { generateOfflineProof, generateProofForUseCase, isOffline } from '../services/offlineProof';
import { saveProofToHistory } from '../services/credentialStorage';

function OfflineProofModal({ isOpen, onClose, password }) {
    const [loading, setLoading] = useState(false);
    const [proof, setProof] = useState(null);
    const [selectedUseCase, setSelectedUseCase] = useState('identity_verification');
    const [error, setError] = useState(null);

    const useCases = [
        { id: 'identity_verification', label: 'Identity Verification', icon: '🆔' },
        { id: 'age_verification', label: 'Age Verification', icon: '🔞' },
        { id: 'access_control', label: 'Access Control', icon: '🚪' },
        { id: 'university_enrollment', label: 'University Enrollment', icon: '🎓' },
        { id: 'government_service', label: 'Government Service', icon: '🏛️' }
    ];

    async function handleGenerateProof() {
        setLoading(true);
        setError(null);

        try {
            const generatedProof = await generateProofForUseCase(password, selectedUseCase);
            setProof(generatedProof);

            // Save to history
            await saveProofToHistory(generatedProof);
        } catch (err) {
            console.error('[OFFLINE PROOF] Error:', err);
            setError(err.message || 'Failed to generate proof');
        } finally {
            setLoading(false);
        }
    }

    function handleClose() {
        setProof(null);
        setError(null);
        onClose();
    }

    function downloadQR() {
        if (!proof) return;

        const link = document.createElement('a');
        link.download = `offline_proof_${proof.summary?.uin}_${Date.now()}.png`;
        link.href = proof.qrCode;
        link.click();
    }

    if (!isOpen) return null;

    const offlineStatus = isOffline();

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">Offline Identity Proof</h2>
                            <p className="text-blue-100 mt-1">Generate QR code for offline verification</p>
                        </div>
                        <button
                            onClick={handleClose}
                            className="text-white/80 hover:text-white transition-colors"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Offline Status */}
                    <div className={`mt-4 px-4 py-2 rounded-lg ${offlineStatus ? 'bg-green-500/20 border border-green-400' : 'bg-blue-500/20 border border-blue-400'}`}>
                        <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${offlineStatus ? 'bg-green-400' : 'bg-blue-400'} animate-pulse`}></div>
                            <span className="text-sm font-medium">
                                {offlineStatus ? '🔌 Offline Mode - Proofs work without internet!' : '🌐 Online - Proofs work offline too!'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    {!proof ? (
                        <>
                            {/* Use Case Selection */}
                            <div className="mb-6">
                                <label className="block text-sm font-semibold text-gray-700 mb-3">
                                    Select Verification Purpose
                                </label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {useCases.map((useCase) => (
                                        <button
                                            key={useCase.id}
                                            onClick={() => setSelectedUseCase(useCase.id)}
                                            className={`p-4 rounded-xl border-2 transition-all text-left ${selectedUseCase === useCase.id
                                                    ? 'border-blue-500 bg-blue-50 shadow-md'
                                                    : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{useCase.icon}</span>
                                                <span className="font-medium text-gray-800">{useCase.label}</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Info Box */}
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                                <h3 className="font-semibold text-blue-900 mb-2">How it works:</h3>
                                <ul className="text-sm text-blue-800 space-y-1">
                                    <li>✓ Generates a W3C Verifiable Presentation</li>
                                    <li>✓ Works completely offline (no internet needed)</li>
                                    <li>✓ QR code contains cryptographically signed proof</li>
                                    <li>✓ Valid for 1 hour from generation</li>
                                    <li>✓ Self-sovereign - you control your identity</li>
                                </ul>
                            </div>

                            {/* Error Display */}
                            {error && (
                                <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
                                    <p className="text-red-800 text-sm">{error}</p>
                                </div>
                            )}

                            {/* Generate Button */}
                            <button
                                onClick={handleGenerateProof}
                                disabled={loading}
                                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        Generating Proof...
                                    </span>
                                ) : (
                                    '🔐 Generate Offline Proof'
                                )}
                            </button>
                        </>
                    ) : (
                        <>
                            {/* QR Code Display */}
                            <div className="text-center">
                                <div className="bg-white p-6 rounded-2xl shadow-lg inline-block mb-6">
                                    <img
                                        src={proof.qrCode}
                                        alt="Offline Proof QR Code"
                                        className="w-80 h-80 mx-auto"
                                    />
                                </div>

                                {/* Proof Details */}
                                <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
                                    <h3 className="font-semibold text-gray-800 mb-3">Proof Details</h3>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">UIN:</span>
                                            <span className="font-mono font-semibold text-blue-600">{proof.summary?.uin}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Username:</span>
                                            <span className="font-medium">{proof.summary?.username}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Purpose:</span>
                                            <span className="font-medium capitalize">{selectedUseCase.replace('_', ' ')}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Expires:</span>
                                            <span className="font-medium">{new Date(proof.vp.expiresAt).toLocaleString()}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={downloadQR}
                                        className="flex-1 bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition-all shadow-md hover:shadow-lg"
                                    >
                                        📥 Download QR Code
                                    </button>
                                    <button
                                        onClick={() => setProof(null)}
                                        className="flex-1 bg-gray-600 text-white py-3 rounded-xl font-semibold hover:bg-gray-700 transition-all shadow-md hover:shadow-lg"
                                    >
                                        🔄 Generate New
                                    </button>
                                </div>

                                {/* Instructions */}
                                <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-left">
                                    <h4 className="font-semibold text-yellow-900 mb-2">📱 How to use:</h4>
                                    <ol className="text-sm text-yellow-800 space-y-1 list-decimal list-inside">
                                        <li>Show this QR code to the verifier</li>
                                        <li>They scan it with their verification app</li>
                                        <li>Your identity is verified instantly - no internet needed!</li>
                                        <li>QR code expires in 1 hour for security</li>
                                    </ol>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                    <p className="text-xs text-gray-600 text-center">
                        🔒 W3C Verifiable Presentation • Self-Sovereign Identity • Privacy-Preserving
                    </p>
                </div>
            </div>
        </div>
    );
}

export default OfflineProofModal;
