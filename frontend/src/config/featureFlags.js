/**
 * Feature Flags Configuration
 * Defines rollout phases, regions, and feature availability.
 */

export const ROLLOUT_PHASES = {
    PILOT: "pilot",           // Restricted to specific regions (Western Province)
    BETA: "beta",             // Restricted by User Whitelist or Tech Hubs
    NATIONAL: "national"      // Open to all
};

export const REGIONS = {
    WESTERN: "Western Province",
    SOUTHERN: "Southern Province",
    KANDY: "Kandy",
    COLOMBO: "Colombo"
};

/**
 * Feature definition per phase
 * Keys are features, Values are enabled status or criteria
 */
export const PHASE_CONFIG = {
    [ROLLOUT_PHASES.PILOT]: {
        allowedRegions: [REGIONS.WESTERN, REGIONS.COLOMBO],
        features: {
            activity_explorer_private_view: true, // Enable private logs only for Pilot in Western
            analytics_tracking: true,             // Enable analytics for Pilot
            biometric_login: true,
            advanced_consent_management: false    // Not ready for Pilot
        }
    },
    [ROLLOUT_PHASES.BETA]: {
        allowedRegions: [REGIONS.WESTERN, REGIONS.SOUTHERN, REGIONS.KANDY, REGIONS.COLOMBO],
        features: {
            activity_explorer_private_view: true,
            analytics_tracking: true,
            biometric_login: true,
            advanced_consent_management: true     // Enable for Beta
        }
    },
    [ROLLOUT_PHASES.NATIONAL]: {
        allowedRegions: [], // All allowed
        features: {
            activity_explorer_private_view: true,
            analytics_tracking: false,            // Disable detailed tracking for privacy in National
            biometric_login: true,
            advanced_consent_management: true
        }
    }
};

export const DEFAULT_CONFIG = {
    phase: ROLLOUT_PHASES.PILOT, // Default starting phase
    maintenanceMode: false
};
