// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract ConsentRegistry {

    // did => verifier => consent
    mapping(string => mapping(address => bool)) private consent;

    event ConsentGranted(string did, address verifier);
    event ConsentRevoked(string did, address verifier);

    function grantConsent(string memory did, address verifier) public {
        consent[did][verifier] = true;
        emit ConsentGranted(did, verifier);
    }

    function revokeConsent(string memory did, address verifier) public {
        consent[did][verifier] = false;
        emit ConsentRevoked(did, verifier);
    }

    function hasConsent(string memory did, address verifier)
        public
        view
        returns (bool)
    {
        return consent[did][verifier];
    }
}
