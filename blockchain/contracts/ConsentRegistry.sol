// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title ConsentRegistry
 * @dev Manages granular access consents for user profile fields.
 * Supports direct grants, revocations, and gasless EIP-712 signing.
 */
contract ConsentRegistry is Ownable {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    // --- State Variables ---

    // --- State Variables ---

    struct Consent {
        uint64 expiry;      // 0 = permanent. Fits in 1 slot with active.
        uint64 grantedAt;
        bool active;
    }

    // Mapping: User -> Verifier -> FieldHash -> Consent
    mapping(address => mapping(address => mapping(bytes32 => Consent))) private consents;
    
    // Nonces for EIP-712 replay protection
    mapping(address => uint256) public nonces;

    // EIP-712 Domain Separator components
    bytes32 private constant DOMAIN_TYPEHASH = keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    bytes32 private constant CONSENT_TYPEHASH = keccak256("GrantConsent(address verifier,string field,uint256 expiry,uint256 nonce)");
    bytes32 private immutable DOMAIN_SEPARATOR;

    // --- Events ---
    event ConsentGranted(address indexed user, address indexed verifier, string field, uint256 expiry);
    event ConsentRevoked(address indexed user, address indexed verifier, string field);

    // --- Errors ---
    error ConsentExpired();
    error InvalidSignature();
    error ConsentAlreadyActive();
    error ArrayLengthMismatch();

    constructor() Ownable(msg.sender) {
        DOMAIN_SEPARATOR = keccak256(abi.encode(
            DOMAIN_TYPEHASH,
            keccak256(bytes("BiometricConsentRegistry")),
            keccak256(bytes("1")),
            block.chainid,
            address(this)
        ));
    }

    // --- Core Functions ---

    /**
     * @notice Grant consent directly (Gas paid by User)
     * @param verifier Who can access the data
     * @param field Data field identifier (e.g., "email", "dob")
     * @param expiry Unix timestamp when consent expires (0 for never)
     */
    function grantConsent(address verifier, string calldata field, uint64 expiry) external {
        _grantConsent(msg.sender, verifier, field, expiry);
    }

    /**
     * @notice Grant multiple consents in one transaction (Gas Optimization)
     */
    function grantConsentBatch(address verifier, string[] calldata fields, uint64[] calldata expiries) external {
        if (fields.length != expiries.length) revert ArrayLengthMismatch();
        // Caching sender saves gas in loop? msg.sender is cheap.
        for (uint256 i = 0; i < fields.length; i++) {
            _grantConsent(msg.sender, verifier, fields[i], expiries[i]);
        }
    }

    /**
     * @notice Revoke consent directly
     */
    function revokeConsent(address verifier, string calldata field) external {
        bytes32 fieldHash = keccak256(abi.encodePacked(field));
        delete consents[msg.sender][verifier][fieldHash];
        emit ConsentRevoked(msg.sender, verifier, field);
    }

    /**
     * @notice Check if a verifier has active consent for a field
     */
    function hasConsent(address user, address verifier, string calldata field) external view returns (bool) {
        bytes32 fieldHash = keccak256(abi.encodePacked(field));
        Consent memory c = consents[user][verifier][fieldHash];
        
        if (!c.active) return false;
        if (c.expiry != 0 && block.timestamp > c.expiry) return false;
        
        return true;
    }

    // --- EIP-712 Gasless Functions ---

    /**
     * @notice Grant consent via signature (Gas paid by Relayer/Verifier)
     */
    function grantConsentWithSig(
        address user,
        address verifier,
        string calldata field,
        uint64 expiry,
        uint8 v, bytes32 r, bytes32 s
    ) external {
        bytes32 structHash = keccak256(abi.encode(
            CONSENT_TYPEHASH,
            verifier,
            keccak256(bytes(field)),
            expiry,
            nonces[user]++ // Increment nonce to prevent replay
        ));

        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash));
        address recovered = ECDSA.recover(digest, v, r, s);

        if (recovered != user || user == address(0)) revert InvalidSignature();

        _grantConsent(user, verifier, field, expiry);
    }

    // --- Internal Helpers ---

    function _grantConsent(address user, address verifier, string memory field, uint64 expiry) internal {
        bytes32 fieldHash = keccak256(abi.encodePacked(field));
        // Storage packing: all 3 fields fit in 1 slot (32 bytes)
        // uint64 (8) + uint64 (8) + bool (1) = 17 bytes.
        consents[user][verifier][fieldHash] = Consent({
            active: true,
            expiry: expiry,
            grantedAt: uint64(block.timestamp)
        });
        emit ConsentGranted(user, verifier, field, expiry);
    }
    
    function getNonce(address user) external view returns (uint256) {
        return nonces[user];
    }
}
