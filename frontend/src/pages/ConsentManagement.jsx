import { useState } from 'react';
import { useAccount, useSignTypedData, useWriteContract } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useToast } from '../context/ToastContext';
import { keccak256, toHex, encodePacked } from 'viem';

// Mock Contract ABI (Only relevant functions)
const ABI = [
    {
        name: 'grantConsent',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [{ name: 'verifier', type: 'address' }, { name: 'field', type: 'string' }, { name: 'expiry', type: 'uint256' }],
        outputs: []
    },
    {
        name: 'revokeConsent',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [{ name: 'verifier', type: 'address' }, { name: 'field', type: 'string' }],
        outputs: []
    }
];

// Mock Address (Devnet)
const CONTRACT_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; // Hardhat deploy default

function ConsentManagement() {
    const { address, isConnected } = useAccount();
    const { signTypedDataAsync } = useSignTypedData();
    const { writeContract } = useWriteContract();
    const { addToast } = useToast();

    const [verifier, setVerifier] = useState("");
    const [selectedFields, setSelectedFields] = useState([]); // Changed to array
    const [expiry, setExpiry] = useState("0");
    const [activeConsents, setActiveConsents] = useState([]); // In real app, fetch from subgraph/events

    const fields = ["full_name", "email", "phone", "dob", "address", "biometric_hash"];

    const toggleField = (f) => {
        if (selectedFields.includes(f)) {
            setSelectedFields(selectedFields.filter(item => item !== f));
        } else {
            setSelectedFields([...selectedFields, f]);
        }
    };

    // 1. Grant Consent (Direct On-Chain)
    // Optimization: Batch logic
    const handleGrantDirect = () => {
        if (!verifier || selectedFields.length === 0) return;

        if (selectedFields.length === 1) {
            writeContract({
                address: CONTRACT_ADDRESS,
                abi: ABI,
                functionName: 'grantConsent',
                args: [verifier, selectedFields[0], BigInt(expiry)],
            }, {
                onSuccess: () => {
                    addToast("Consent granted!", "success");
                    addMockConsent();
                },
                onError: (err) => addToast("Failed: " + err.message, "error")
            });
        } else {
            // Batch
            const expiries = selectedFields.map(() => BigInt(expiry));
            writeContract({
                address: CONTRACT_ADDRESS,
                abi: ABI,
                functionName: 'grantConsentBatch',
                args: [verifier, selectedFields, expiries],
            }, {
                onSuccess: () => {
                    addToast(`Batch grant (${selectedFields.length}) successful!`, "success");
                    addMockConsent();
                },
                onError: (err) => addToast("Batch failed: " + err.message, "error")
            });
        }
    };

    // 2. Grant Consent (Gasless / EIP-712)
    const handleGrantGasless = async () => {
        if (!verifier || selectedFields.length === 0) return; // Ensure at least one field is selected
        try {
            const domain = {
                name: "BiometricConsentRegistry",
                version: "1",
                chainId: 31337, // Hardhat
                verifyingContract: CONTRACT_ADDRESS
            };
            const types = {
                GrantConsent: [
                    { name: 'verifier', type: 'address' },
                    { name: 'field', type: 'string' },
                    { name: 'expiry', type: 'uint256' },
                    { name: 'nonce', type: 'uint256' }
                ]
            };
            // For gasless, we'll sign for the first selected field for simplicity, or implement batch signing if contract supports
            const message = {
                verifier,
                field: selectedFields[0], // Using the first selected field for single gasless grant
                expiry: BigInt(expiry),
                nonce: BigInt(Date.now()) // Should fetch real nonce
            };

            const sig = await signTypedDataAsync({
                domain,
                types,
                primaryType: 'GrantConsent',
                message
            });

            console.log("Signed Consent:", sig);
            addToast("Consent signed! (Sent to Relayer)", "success");
            addMockConsent(true);
        } catch (e) {
            console.error(e);
            addToast("Signing failed", "error");
        }
    };

    const addMockConsent = (isGasless = false) => {
        const newConsents = selectedFields.map(f => ({
            verifier, field: f, expiry, status: 'Active',
            type: isGasless ? 'Off-Chain (Sig)' : 'On-Chain'
        }));
        setActiveConsents([...activeConsents, ...newConsents]);
        setSelectedFields([]);
    };

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-8">
            <header className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                        Consent Registry
                    </h1>
                    <p className="text-gray-500 mt-1">Manage who can access your biometric identity fields.</p>
                </div>
                <ConnectButton />
            </header>

            {!isConnected ? (
                <div className="text-center py-20 bg-gray-50 rounded-3xl border-2 dashed border-gray-200">
                    <p className="text-xl text-gray-500 mb-4">Connect your wallet to manage consents</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Grant Form */}
                    <div className="md:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <span className="text-xl">✍️</span> New Permission
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Verifier Address</label>
                                <input
                                    type="text"
                                    placeholder="0x..."
                                    className="w-full px-4 py-2 bg-gray-50 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={verifier}
                                    onChange={e => setVerifier(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Fields to Share</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {fields.map(f => (
                                        <button
                                            key={f}
                                            onClick={() => toggleField(f)}
                                            className={`px-2 py-1.5 text-xs font-semibold rounded-md border transition-all ${selectedFields.includes(f)
                                                ? 'bg-blue-100 border-blue-500 text-blue-700'
                                                : 'bg-white border-gray-200 text-gray-600 hover:border-blue-300'
                                                }`}
                                        >
                                            {f.replace('_', ' ').toUpperCase()}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Expiry</label>
                                <select
                                    className="w-full px-4 py-2 bg-gray-50 border rounded-lg text-sm outline-none"
                                    value={expiry}
                                    onChange={e => setExpiry(e.target.value)}
                                >
                                    <option value="0">Permanent</option>
                                    <option value={Math.floor(Date.now() / 1000) + 3600}>1 Hour</option>
                                    <option value={Math.floor(Date.now() / 1000) + 86400}>24 Hours</option>
                                    <option value={Math.floor(Date.now() / 1000) + 604800}>7 Days</option>
                                </select>
                            </div>

                            <button
                                onClick={handleGrantDirect}
                                disabled={selectedFields.length === 0}
                                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-semibold rounded-lg shadow-md transition-all active:scale-95"
                            >
                                Grant Consent {selectedFields.length > 1 ? '(Batch)' : ''}
                            </button>

                            <button
                                onClick={handleGrantGasless}
                                disabled={selectedFields.length === 0} // Disable if no fields selected
                                className="w-full py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold rounded-lg shadow-sm transition-all text-sm flex items-center justify-center gap-2 disabled:bg-gray-100 disabled:text-gray-400"
                            >
                                ⚡ Gasless Grant (Sign {selectedFields.length > 1 ? '1st field' : ''})
                            </button>
                        </div>
                    </div>

                    {/* Consents List */}
                    <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold mb-4">Active Consents</h3>

                        {activeConsents.length === 0 ? (
                            <div className="text-center py-10 text-gray-400 text-sm">
                                No active consents found.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-gray-100 text-gray-500">
                                            <th className="pb-3 pl-2">Verifier</th>
                                            <th className="pb-3">Field</th>
                                            <th className="pb-3">Type</th>
                                            <th className="pb-3 text-right pr-2">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {activeConsents.map((c, i) => (
                                            <tr key={i} className="group hover:bg-gray-50 transition-colors">
                                                <td className="py-3 pl-2 font-mono text-gray-600 truncate max-w-[100px]" title={c.verifier}>{c.verifier}</td>
                                                <td className="py-3 font-medium text-gray-800 capitalize">{c.field.replace('_', ' ')}</td>
                                                <td className="py-3">
                                                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${c.type.includes('Gasless') ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}`}>
                                                        {c.type}
                                                    </span>
                                                </td>
                                                <td className="py-3 text-right pr-2">
                                                    <button className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-md transition-colors text-xs font-bold">
                                                        Revoke
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default ConsentManagement;
