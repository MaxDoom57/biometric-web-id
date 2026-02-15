import { BigInt } from "@graphprotocol/graph-ts"
import { Activity } from "../generated/ActivityLog/ActivityLog"
import { ActivityLog, GlobalStats, DIDHash } from "../generated/schema"

/**
 * Handle activity logged
 */
export function handleActivity(event: Activity): void {
    let activityId = event.transaction.hash.toHex() + "-" + event.logIndex.toString()
    let activity = new ActivityLog(activityId)

    // Convert DID string to bytes for user field
    activity.user = event.transaction.from
    activity.action = getActionString(event.params.action)
    activity.timestamp = event.params.timestamp

    // Attempt to lookup real DID string from hash
    let didHashHex = event.params.did.toHex()
    let didHash = DIDHash.load(didHashHex)
    if (didHash != null) {
        activity.metadata = didHash.did
    } else {
        activity.metadata = didHashHex
    }

    activity.tx = event.transaction.hash
    activity.blockNumber = event.block.number

    activity.save()

    // Update global stats
    let stats = getOrCreateGlobalStats()
    stats.totalActivities = stats.totalActivities.plus(BigInt.fromI32(1))
    stats.lastUpdated = event.block.timestamp
    stats.save()
}

/**
 * Convert activity type enum to string
 */
function getActionString(actionType: i32): string {
    if (actionType == 0) return "REGISTER"
    if (actionType == 1) return "LOGIN"
    if (actionType == 2) return "LOGOUT"
    if (actionType == 3) return "CONSENT"
    if (actionType == 4) return "REVOKE"
    if (actionType == 5) return "UPDATE"
    if (actionType == 6) return "FL_CONTRIBUTION"
    return "UNKNOWN"
}

/**
 * Get or create global stats
 */
function getOrCreateGlobalStats(): GlobalStats {
    let stats = GlobalStats.load("global")

    if (stats == null) {
        stats = new GlobalStats("global")
        stats.totalDIDs = BigInt.fromI32(0)
        stats.totalRegistrations = BigInt.fromI32(0)
        stats.totalConsents = BigInt.fromI32(0)
        stats.activeConsents = BigInt.fromI32(0)
        stats.revokedConsents = BigInt.fromI32(0)
        stats.totalProfiles = BigInt.fromI32(0)
        stats.totalProfileUpdates = BigInt.fromI32(0)
        stats.totalProfileSize = BigInt.fromI32(0)
        stats.totalActivities = BigInt.fromI32(0)
        stats.lastUpdated = BigInt.fromI32(0)
        stats.save()
    }

    return stats as GlobalStats
}
