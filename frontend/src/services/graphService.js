/**
 * Apollo Client Configuration
 * GraphQL client for The Graph queries
 */

import { ApolloClient, InMemoryCache, HttpLink, gql } from '@apollo/client';

// Subgraph endpoint
const SUBGRAPH_URL = import.meta.env.VITE_SUBGRAPH_URL || 'http://localhost:8000/subgraphs/name/biometric-web-id';

// Create Apollo Client
export const apolloClient = new ApolloClient({
    link: new HttpLink({
        uri: SUBGRAPH_URL,
    }),
    cache: new InMemoryCache(),
    defaultOptions: {
        watchQuery: {
            fetchPolicy: 'cache-and-network',
        },
        query: {
            fetchPolicy: 'network-only',
        },
    },
});

// GraphQL Queries

/**
 * Get DID by ID
 */
export const GET_DID = gql`
    query GetDID($id: ID!) {
        did(id: $id) {
            id
            owner
            registered
            registeredAt
            profileCID
            profileBackupCID
            profileSize
            profileVersion
            profileUpdatedAt
            totalConsents
            activeConsents
            totalProfileUpdates
        }
    }
`;

/**
 * Get all DIDs
 */
export const GET_ALL_DIDS = gql`
    query GetAllDIDs($first: Int = 100, $skip: Int = 0, $orderBy: DID_orderBy = registeredAt, $orderDirection: OrderDirection = desc) {
        dids(first: $first, skip: $skip, orderBy: $orderBy, orderDirection: $orderDirection) {
            id
            owner
            registered
            registeredAt
            profileCID
            profileVersion
            totalConsents
            activeConsents
        }
    }
`;

/**
 * Get consents for a user
 */
export const GET_USER_CONSENTS = gql`
    query GetUserConsents($userId: ID!, $first: Int = 100) {
        consents(where: { user: $userId, isActive: true }, first: $first, orderBy: grantedAt, orderDirection: desc) {
            id
            verifier
            verifierName
            fields
            purpose
            grantedAt
            expiresAt
            isActive
            totalUpdates
        }
    }
`;

/**
 * Get all active consents
 */
export const GET_ACTIVE_CONSENTS = gql`
    query GetActiveConsents($first: Int = 100, $skip: Int = 0) {
        consents(where: { isActive: true }, first: $first, skip: $skip, orderBy: grantedAt, orderDirection: desc) {
            id
            user {
                id
                owner
            }
            verifier
            fields
            purpose
            grantedAt
            expiresAt
        }
    }
`;

/**
 * Get profile updates for a DID
 */
export const GET_PROFILE_UPDATES = gql`
    query GetProfileUpdates($didId: ID!, $first: Int = 10) {
        profileUpdates(where: { did: $didId }, first: $first, orderBy: timestamp, orderDirection: desc) {
            id
            primaryCID
            backupCID
            size
            version
            timestamp
            tx
            blockNumber
        }
    }
`;

/**
 * Get recent activities
 */
export const GET_RECENT_ACTIVITIES = gql`
    query GetRecentActivities($user: Bytes, $first: Int = 50, $skip: Int = 0) {
        activityLogs(
            where: { user: $user }
            first: $first
            skip: $skip
            orderBy: timestamp
            orderDirection: desc
        ) {
            id
            user
            action
            timestamp
            metadata
            tx
            blockNumber
        }
    }
`;

/**
 * Get all activities (global)
 */
export const GET_ALL_ACTIVITIES = gql`
    query GetAllActivities($first: Int = 100, $skip: Int = 0) {
        activityLogs(first: $first, skip: $skip, orderBy: timestamp, orderDirection: desc) {
            id
            user
            action
            timestamp
            metadata
            tx
            blockNumber
        }
    }
`;

/**
 * Get global statistics
 */
export const GET_GLOBAL_STATS = gql`
    query GetGlobalStats {
        globalStats(id: "global") {
            totalDIDs
            totalRegistrations
            totalConsents
            activeConsents
            revokedConsents
            totalProfiles
            totalProfileUpdates
            totalProfileSize
            totalActivities
            lastUpdated
        }
    }
`;

/**
 * Search DIDs by owner
 */
export const SEARCH_DIDS_BY_OWNER = gql`
    query SearchDIDsByOwner($owner: Bytes!) {
        dids(where: { owner: $owner }) {
            id
            owner
            registered
            registeredAt
            profileCID
            profileVersion
            totalConsents
            activeConsents
        }
    }
`;

/**
 * Get consent updates
 */
export const GET_CONSENT_UPDATES = gql`
    query GetConsentUpdates($consentId: ID!, $first: Int = 10) {
        consentUpdates(where: { consent: $consentId }, first: $first, orderBy: updatedAt, orderDirection: desc) {
            id
            oldFields
            newFields
            updatedAt
            updatedTx
        }
    }
`;

// Helper Functions

/**
 * Query DID by ID
 */
export async function queryDID(id) {
    try {
        const result = await apolloClient.query({
            query: GET_DID,
            variables: { id },
        });
        return result.data.did;
    } catch (error) {
        console.error('[GRAPH] Error querying DID:', error);
        return null;
    }
}

/**
 * Query all DIDs
 */
export async function queryAllDIDs(first = 100, skip = 0) {
    try {
        const result = await apolloClient.query({
            query: GET_ALL_DIDS,
            variables: { first, skip },
        });
        return result.data.dids;
    } catch (error) {
        console.error('[GRAPH] Error querying DIDs:', error);
        return [];
    }
}

/**
 * Query user consents
 */
export async function queryUserConsents(userId, first = 100) {
    try {
        const result = await apolloClient.query({
            query: GET_USER_CONSENTS,
            variables: { userId, first },
        });
        return result.data.consents;
    } catch (error) {
        console.error('[GRAPH] Error querying consents:', error);
        return [];
    }
}

/**
 * Get activities by DID (metadata)
 */
export const GET_ACTIVITIES_BY_DID = gql`
    query GetActivitiesByDID($did: String, $first: Int = 50, $skip: Int = 0) {
        activityLogs(
            where: { metadata: $did }
            first: $first
            skip: $skip
            orderBy: timestamp
            orderDirection: desc
        ) {
            id
            user
            action
            timestamp
            metadata
            tx
            blockNumber
        }
    }
`;

/**
 * Query recent activities
 */
export async function queryRecentActivities(user = null, first = 50, skip = 0) {
    try {
        const result = await apolloClient.query({
            query: user ? GET_RECENT_ACTIVITIES : GET_ALL_ACTIVITIES,
            variables: user ? { user, first, skip } : { first, skip },
        });
        return result.data.activityLogs;
    } catch (error) {
        console.error('[GRAPH] Error querying activities:', error);
        return [];
    }
}

/**
 * Query activities by DID string
 */
export async function queryActivitiesByDID(did, first = 50, skip = 0) {
    try {
        const result = await apolloClient.query({
            query: GET_ACTIVITIES_BY_DID,
            variables: { did, first, skip },
        });
        return result.data.activityLogs;
    } catch (error) {
        console.error('[GRAPH] Error querying activities by DID:', error);
        return [];
    }
}

/**
 * Query global statistics
 */
export async function queryGlobalStats() {
    try {
        const result = await apolloClient.query({
            query: GET_GLOBAL_STATS,
        });
        return result.data.globalStats;
    } catch (error) {
        console.error('[GRAPH] Error querying global stats:', error);
        return null;
    }
}

/**
 * Query profile updates
 */
export async function queryProfileUpdates(didId, first = 10) {
    try {
        const result = await apolloClient.query({
            query: GET_PROFILE_UPDATES,
            variables: { didId, first },
        });
        return result.data.profileUpdates;
    } catch (error) {
        console.error('[GRAPH] Error querying profile updates:', error);
        return [];
    }
}

/**
 * Search DIDs by owner address
 */
export async function searchDIDsByOwner(owner) {
    try {
        const result = await apolloClient.query({
            query: SEARCH_DIDS_BY_OWNER,
            variables: { owner },
        });
        return result.data.dids;
    } catch (error) {
        console.error('[GRAPH] Error searching DIDs:', error);
        return [];
    }
}

export { gql };
