import { useState } from 'react';
import { generateAgeProof } from '../services/zkProofService';

export default function ZKProofModal({ isOpen, onClose, onProofGenerated }) {
    const [birthYear, setBirthYear] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    if (!isOpen) return null;

    async function handleGenerate() {
        if (!birthYear) {
            setError('Please enter your birth year');
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const proofData = await generateAgeProof(parseInt(birthYear));
            setResult(proofData);
            if (onProofGenerated) {
                onProofGenerated(proofData);
            }
        } catch (err) {
            console.error(err);
            setError(err.message || 'Proof generation failed');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-gray-900">Zero-Knowledge Age Proof</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>

                {!result ? (
                    <div className="space-y-4">
                        <p className="text-gray-600 text-sm">
                            Prove you are over 18 without revealing your actual birth date.
                            A cryptographic proof will be generated locally.
                        </p>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">
                                Enter Birth Year (Private Input)
                            </label>
                            <input
                                type="number"
                                value={birthYear}
                                onChange={(e) => setBirthYear(e.target.value)}
                                placeholder="Year (e.g., 1995)"
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                This stays on your device and is never sent to the server.
                            </p>
                        </div>

                        {error && (
                            <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">
                                {error}
                            </div>
                        )}

                        <button
                            onClick={handleGenerate}
                            disabled={loading || !birthYear}
                            className="w-full py-3 rounded-xl font-semibold bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50 transition-all shadow-lg"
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
                                'Generate ZK Proof'
                            )}
                        </button>
                    </div>
                ) : (
                    <div className="text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto text-3xl">
                            ✅
                        </div>
                        <h4 className="text-lg font-bold text-green-900">Proof Generated!</h4>
                        <p className="text-sm text-gray-600">
                            You have cryptographically proven your age is ≥ 18.
                        </p>

                        <div className="bg-gray-50 p-3 rounded-lg text-left text-xs font-mono overflow-x-auto border border-gray-200">
                            <div>Proof Hash: {result.proof.pi_a[0].slice(0, 20)}...</div>
                            <div>Valid: {result.publicSignals[0] === "1" ? "True" : "False"}</div>
                            <div>Min Age: {result.publicSignals[2]}</div>
                        </div>

                        <button
                            onClick={onClose}
                            className="w-full py-3 rounded-xl font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all"
                        >
                            Close
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
