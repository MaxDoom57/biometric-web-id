// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract DIDRegistry {
    mapping(string => bool) private registeredDIDs;

    event DIDRegistered(string did);

    function registerDID(string memory did) public {
        require(!registeredDIDs[did], "DID already registered");
        registeredDIDs[did] = true;
        emit DIDRegistered(did);
    }

    function isRegistered(string memory did) public view returns (bool) {
        return registeredDIDs[did];
    }
}
