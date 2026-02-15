import { BigInt, crypto, ByteArray } from "@graphprotocol/graph-ts"
import {
    DIDRegistered,
    ProfileUpdated
} from "../generated/DIDRegistry/DIDRegistry"
import { DID, ProfileUpdate, GlobalStats, DIDHash } from "../generated/schema"

/**
 * Handle DID registration
 * Event: DIDRegistered(string did, indexed address owner)
 */
export function handleDIDRegistered(event: DIDRegistered): void {
    let did = DID.load(event.params.did)

    if (did == null) {
        did = new DID(event.params.did)
        did.owner = event.params.owner
        did.registered = true
        did.registeredAt = event.block.timestamp
        did.registeredTx = event.transaction.hash

        // Initialize aggregates
        did.totalConsents = BigInt.fromI32(0)
        did.activeConsents = BigInt.fromI32(0)
        did.totalProfileUpdates = BigInt.fromI32(0)
        did.profileVersion = BigInt.fromI32(0) // Initialize to 0

        did.save()

        // Create hash mapping
        let didString = event.params.did
        let didHash = crypto.keccak256(ByteArray.fromUTF8(didString))
        let didHashEntity = new DIDHash(didHash.toHex())
        didHashEntity.did = didString
        didHashEntity.save()

        // Update global stats
        let stats = getOrCreateGlobalStats()
        stats.totalDIDs = stats.totalDIDs.plus(BigInt.fromI32(1))
        stats.totalRegistrations = stats.totalRegistrations.plus(BigInt.fromI32(1))
        stats.lastUpdated = event.block.timestamp
        stats.save()
    }
}

/**
 * Handle profile update
 * Event: ProfileUpdated(indexed string did, string cid)
 */
export function handleProfileUpdated(event: ProfileUpdated): void {
    let didHashHex = event.params.did.toHex()
    let didHash = DIDHash.load(didHashHex)

    if (didHash != null) {
        let did = DID.load(didHash.did)

        if (did != null) {
            // Update DID profile metadata
            did.profileCID = event.params.cid
            did.profileUpdatedAt = event.block.timestamp
            did.totalProfileUpdates = did.totalProfileUpdates.plus(BigInt.fromI32(1))

            // Increment version (always increment since it's initialized to 0)
            did.profileVersion = did.profileVersion.plus(BigInt.fromI32(1))

            did.save()

            // Create profile update record
            let updateId = event.transaction.hash.toHex() + "-" + event.logIndex.toString()
            let update = new ProfileUpdate(updateId)
            update.did = did.id // Use the real DID string
            update.primaryCID = event.params.cid
            update.backupCID = "" // Not available in this event
            update.size = BigInt.fromI32(0) // Not available in this event
            update.version = did.profileVersion
            update.timestamp = event.block.timestamp
            update.tx = event.transaction.hash
            update.blockNumber = event.block.number

            update.save()

            // Update global stats
            let stats = getOrCreateGlobalStats()
            stats.totalProfileUpdates = stats.totalProfileUpdates.plus(BigInt.fromI32(1))

            // Check if this is a new profile (version 1)
            // Use non-null assertion since we set profileVersion above
            if (did.profileVersion!.equals(BigInt.fromI32(1))) {
                stats.totalProfiles = stats.totalProfiles.plus(BigInt.fromI32(1))
            }

            stats.lastUpdated = event.block.timestamp
            stats.save()
        }
    }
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
