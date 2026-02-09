import { useNavigate } from 'react-router-dom';
import { useAccount, useWriteContract } from 'wagmi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useState } from 'react';

// ActivityLog Contract Address (Mock/Local)
const ACTIVITY_LOG_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const ABI = [
    {
        name: 'logActivity',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [{ name: 'did', type: 'string' }, { name: 'action', type: 'uint8' }],
        outputs: []
    }
];

export function LogoutButton({ className }) {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const { addToast } = useToast();
    const { isConnected } = useAccount();
    const { writeContractAsync } = useWriteContract();
    const [loading, setLoading] = useState(false);

    const handleLogout = async () => {
        if (!window.confirm("Are you sure you want to logout? Local session will be cleared.")) return;

        setLoading(true);
        try {
            // 1. On-Chain Audit Log (if wallet connected & user has DID)
            if (isConnected && user?.did) {
                try {
                    addToast("Logging audit trail on blockchain...", "info");
                    // Action 2 = LOGOUT
                    await writeContractAsync({
                        address: ACTIVITY_LOG_ADDRESS,
                        abi: ABI,
                        functionName: 'logActivity',
                        args: [user.did, 2],
                    });
                    addToast("On-chain logout logged.", "success");
                } catch (e) {
                    console.warn("On-chain log skipped/failed:", e);
                    addToast("Logged out locally only (Tx skipped).", "info");
                }
            }

            // 2. Clear Local Session
            logout();

            // 3. Clear Caches (IDB) - Optional but good for privacy
            // const db = await openDB('biometric-web-id');
            // await db.clear('profiles'); 

            // 4. Redirect
            navigate('/login');

        } catch (error) {
            console.error("Logout error:", error);
            logout(); // Force local logout anyway
            navigate('/login');
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleLogout}
            disabled={loading}
            className={`${className || "text-red-600 hover:text-red-700 font-bold"} transition-colors disabled:opacity-50`}
        >
            {loading ? "Logging out..." : "Logout"}
        </button>
    );
}
