import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { checkFLStatus, contributeToFL } from "../services/flService";
import { useToast } from "../context/ToastContext";

export default function Settings() {
    const { user } = useAuth();
    const { showToast } = useToast();
    const [optIn, setOptIn] = useState(localStorage.getItem('fl_opt_in') === 'true');
    const [status, setStatus] = useState("Idle");
    const [logs, setLogs] = useState([]);
    const [serverInfo, setServerInfo] = useState(null);

    useEffect(() => {
        localStorage.setItem('fl_opt_in', optIn);
        // Fetch server info on load
        checkFLStatus().then(setServerInfo).catch(console.error);
    }, [optIn]);

    const handleRunTraining = async () => {
        if (!optIn) {
            showToast("Please opt-in first!", "error");
            return;
        }

        setStatus("Training...");
        setLogs(prev => [...prev, "🚀 Starting Federated Learning round..."]);

        try {
            // Check if server is ready
            const serverState = await checkFLStatus();
            setServerInfo(serverState);
            setLogs(prev => [...prev, `📡 Server Round: ${serverState.round}`]);

            // Start local training
            const result = await contributeToFL();
            if (result.success) {
                setStatus("Completed");
                setLogs(prev => [...prev, "✅ DP-Protected update uploaded!"]);
                showToast("AI Contribution Successful", "success");
            } else {
                setStatus("Failed");
                setLogs(prev => [...prev, "❌ Training failed. See console."]);
            }
        } catch (e) {
            setStatus("Error");
            setLogs(prev => [...prev, `❌ Error: ${e.message}`]);
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-8">
            <h1 className="text-3xl font-black text-blue-900 mb-8">System Settings</h1>

            <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <span>🧠</span> Collaborative AI Improvement
                </h2>

                <p className="text-slate-600 mb-6">
                    Help improve the biometric model's accuracy for diverse lighting and ethnicities by
                    contributing encrypted model updates. Your raw face data <strong>never leaves your device</strong>.
                </p>

                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
                    <div>
                        <span className="font-bold text-slate-800 block">Contribute to Federated Learning</span>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-slate-500">Only uploads mathematical gradients (model diffs)</span>
                            {serverInfo?.epsilon != null && (
                                <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-xs font-bold border border-emerald-200">
                                    🛡️ Privacy Protected (ε={serverInfo.epsilon})
                                </span>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={() => setOptIn(!optIn)}
                        className={`relative w-14 h-8 rounded-full transition-colors ${optIn ? 'bg-blue-600' : 'bg-slate-300'}`}
                    >
                        <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform ${optIn ? 'translate-x-6' : 'translate-x-0'}`}></div>
                    </button>
                </div>

                {optIn && (
                    <div className="space-y-4 animate-fade-in">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={handleRunTraining}
                                disabled={status === "Training..."}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl font-bold shadow-lg shadow-indigo-500/30 disabled:opacity-50 transition-all"
                            >
                                {status === "Training..." ? "Training in Background..." : "Run Training Now"}
                            </button>
                            <span className="text-sm font-bold text-slate-500">Status: {status}</span>
                        </div>

                        {logs.length > 0 && (
                            <div className="bg-slate-900 text-green-400 font-mono text-xs p-4 rounded-xl mt-4 max-h-40 overflow-y-auto">
                                {logs.map((log, i) => <div key={i}>{log}</div>)}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
