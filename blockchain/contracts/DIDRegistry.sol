// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract DIDRegistry {
    // Mapping: DID -> Status
    mapping(string => bool) private registeredDIDs;
    
    // Mapping: DID -> IPFS CID (Encrypted Profile)
    mapping(string => string) private profileCIDs;

    // Events
    event DIDRegistered(string did, address indexed owner);
    event ProfileUpdated(string indexed did, string cid);

    // Modifiers (Simplification: In a full system, we'd map DID -> Owner Address for access control)
    // For this POC, we allow open updates or basic ownership checks later.

    function registerDID(string memory did) public {
        require(!registeredDIDs[did], "DID already registered");
        registeredDIDs[did] = true;
        emit DIDRegistered(did, msg.sender);
    }

    function isRegistered(string memory did) public view returns (bool) {
        return registeredDIDs[did];
    }
    
    /**
     * @notice Link an IPFS CID (Encrypted Profile) to a DID
     * @param did The decentralized identifier
     * @param cid The IPFS Content Identifier (e.g., "Qm..." or "bafy...")
     */
    function updateProfileCID(string memory did, string memory cid) public {
        // In production: require(msg.sender == didOwner[did], "Not owner");
        require(registeredDIDs[did], "DID not registered");
        profileCIDs[did] = cid;
        emit ProfileUpdated(did, cid);
    }
    
    function getProfileCID(string memory did) public view returns (string memory) {
        return profileCIDs[did];
    }
}
