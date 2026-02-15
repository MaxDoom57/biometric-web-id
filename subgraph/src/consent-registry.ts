import { BigInt } from "@graphprotocol/graph-ts"
import {
    ConsentGranted,
    ConsentRevoked
} from "../generated/ConsentRegistry/ConsentRegistry"
import { DID, Consent, GlobalStats } from "../generated/schema"

/**
 * Handle consent granted
 * Event: ConsentGranted(indexed address user, indexed address verifier, string field, uint256 expiry)
 */
export function handleConsentGranted(event: ConsentGranted): void {
    let consentId = event.params.user.toHex() + "-" + event.params.verifier.toHex() + "-" + event.params.field
    let consent = Consent.load(consentId)

    if (consent == null) {
        consent = new Consent(consentId)
        consent.verifier = event.params.verifier
        consent.totalUpdates = BigInt.fromI32(0)

        // Update DID consent count
        let didId = "did:biometric:" + event.params.user.toHex()
        let did = DID.load(didId)
        if (did != null) {
            did.totalConsents = did.totalConsents.plus(BigInt.fromI32(1))
            did.activeConsents = did.activeConsents.plus(BigInt.fromI32(1))
            did.save()
        }

        // Update global stats
        let stats = getOrCreateGlobalStats()
        stats.totalConsents = stats.totalConsents.plus(BigInt.fromI32(1))
        stats.activeConsents = stats.activeConsents.plus(BigInt.fromI32(1))
        stats.lastUpdated = event.block.timestamp
        stats.save()
    }

    // Update consent details
    consent.user = "did:biometric:" + event.params.user.toHex()
    consent.fields = [event.params.field] // Single field as array
    consent.purpose = "Access granted" // Default purpose
    consent.grantedAt = event.block.timestamp
    consent.expiresAt = event.params.expiry
    consent.isActive = true
    consent.grantedTx = event.transaction.hash

    consent.save()
}

/**
 * Handle consent revoked
 * Event: ConsentRevoked(indexed address user, indexed address verifier, string field)
 */
export function handleConsentRevoked(event: ConsentRevoked): void {
    let consentId = event.params.user.toHex() + "-" + event.params.verifier.toHex() + "-" + event.params.field
    let consent = Consent.load(consentId)

    if (consent != null && consent.isActive) {
        consent.isActive = false
        consent.revokedAt = event.block.timestamp
        consent.revokedTx = event.transaction.hash
        consent.save()

        // Update DID consent count
        let did = DID.load(consent.user)
        if (did != null) {
            did.activeConsents = did.activeConsents.minus(BigInt.fromI32(1))
            did.save()
        }

        // Update global stats
        let stats = getOrCreateGlobalStats()
        stats.activeConsents = stats.activeConsents.minus(BigInt.fromI32(1))
        stats.revokedConsents = stats.revokedConsents.plus(BigInt.fromI32(1))
        stats.lastUpdated = event.block.timestamp
        stats.save()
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
