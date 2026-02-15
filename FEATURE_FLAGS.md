# Feature Flags & Phased Rollout System

## Overview

We use a robust feature flagging system to control the release of new features, manage risk, and target specific user segments (Regions/Phases). This allows for "Dark Launches", A/B testing capability, and maintenance controls without redeploying code.

## Architecture

```mermaid
graph TD
    Config[src/config/featureFlags.js] -->|Defines| Context[FeatureFlagsContext]
    Context -->|Exposes| Hook[useFeatureFlags]
    Hook -->|Consumed By| Components[React Components]
    
    User[User/Url Params] -->|Overrides/Region| Context
```

### Components

1.  **Configuration (`src/config/featureFlags.js`)**: Defines `PHASES` (Pilot, Beta, National), `REGIONS`, and the specific `features` enabled for each.
2.  **Context Provider (`FeatureFlagsContext.jsx`)**: manages global state, URL overrides, and analytics integration.
3.  **Components**: Use `isFeatureEnabled('feature_name')` to conditionally render UI or logic.

## Usage Guide

### 1. Defining a Feature

Add the feature key to `PHASE_CONFIG` in `src/config/featureFlags.js`:
```javascript
export const PHASE_CONFIG = {
    [ROLLOUT_PHASES.PILOT]: {
        // ...
        features: {
            new_awesome_feature: false // Disabled in Pilot
        }
    },
    [ROLLOUT_PHASES.BETA]: {
        // ...
        features: {
            new_awesome_feature: true // Enabled in Beta
        }
    }
}
```

### 2. Consuming in Components

```javascript
import { useFeatureFlags } from '../context/FeatureFlagsContext';

function MyComponent() {
    const { isFeatureEnabled } = useFeatureFlags();

    if (!isFeatureEnabled('new_awesome_feature')) {
        return null; // Or fallback UI
    }

    return <div>Awesome Feature Active!</div>;
}
```

### 3. URL Overrides (Testing)

You can force a specific phase or region via URL parameters for testing purposes on any environment (except perhaps Production if disabled).

-   **Force Phase**: `?phase=beta` or `?phase=national`
-   **Force Region**: `?region=Kandy`

**Example**: `http://localhost:3000/activities?phase=beta&region=Western Province`

## Analytics Integration

The system automatically initializes privacy-safe tracking (stubbed for Matomo/GA) when specific phases or flags are active.
Currently, `analytics_tracking` is enabled for Pilot and Beta to gather feedback, but disabled by default in National phase for privacy minimization.

## Rollout Strategy

1.  **Pilot (Current)**:
    -   Region: Western Province (Colombo).
    -   Features: Core Biometrics + Private Activity Explorer.
2.  **Beta**:
    -   Regions: Expanded (Southern, Kandy).
    -   Features: Advanced Consent Management enabled.
3.  **National**:
    -   Region: All.
    -   Feature Parity: Full suite.

## Control Dashboard

Currently, control is via code configuration. A future admin dashboard could connect to a remote config service (e.g., Firebase Remote Config or LaunchDarkly) to update these values dynamically.
