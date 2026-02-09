import { createContext, useContext, useEffect, useState } from "react";

// Types
const ROLLOUT_PHASES = {
    PILOT: "pilot",           // Restricted to specific regions (e.g., Kandy)
    BETA: "beta",             // Restricted by User Whitelist
    NATIONAL: "national"      // Open to all
};

const FeatureFlagsContext = createContext(null);

export function FeatureFlagsProvider({ children }) {
    const [config, setConfig] = useState({
        phase: ROLLOUT_PHASES.PILOT,
        allowedRegions: ["Kandy", "Colombo"],
        maintenanceMode: false
    });

    const [userRegion, setUserRegion] = useState("Kandy");

    // Optimization: Allow URL overrides for Demo/Pilot testing (e.g., ?phase=national)
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const urlPhase = params.get("phase");
        const urlRegion = params.get("region");

        if (urlPhase && Object.values(ROLLOUT_PHASES).includes(urlPhase)) {
            console.log("🚩 Feature Flag Override: Phase ->", urlPhase);
            setConfig(prev => ({ ...prev, phase: urlPhase }));
        }
        if (urlRegion) {
            console.log("🚩 Feature Flag Override: Region ->", urlRegion);
            setUserRegion(urlRegion);
        }
    }, []);

    // Check if the current user/region allows access
    const isFeatureEnabled = (featureName) => {
        if (config.maintenanceMode) return false;

        // Example: 'GovInterop' only enabled in National Phase
        if (featureName === "GovInterop" && config.phase !== ROLLOUT_PHASES.NATIONAL) {
            return false;
        }

        return true;
    };

    const isAccessAllowed = () => {
        if (config.phase === ROLLOUT_PHASES.NATIONAL) return true;
        if (config.phase === ROLLOUT_PHASES.PILOT) {
            return config.allowedRegions.includes(userRegion);
        }
        return false;
    };

    return (
        <FeatureFlagsContext.Provider value={{ config, isFeatureEnabled, isAccessAllowed, userRegion }}>
            {children}

            {/* Visual Indicator for Pilot Mode */}
            {config.phase !== ROLLOUT_PHASES.NATIONAL && (
                <div className="fixed bottom-0 left-0 w-full bg-yellow-500 text-black text-xs font-bold text-center py-1 z-50">
                    🚧 {config.phase.toUpperCase()} MODE ACTIVE | Region: {userRegion} | <span className="underline cursor-pointer">Feedback</span>
                </div>
            )}
        </FeatureFlagsContext.Provider>
    );
}

export const useFeatureFlags = () => useContext(FeatureFlagsContext);
