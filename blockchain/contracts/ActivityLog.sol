// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract ActivityLog {
    event Activity(
        string did,
        string action,
        uint256 timestamp
    );

    function logActivity(string memory did, string memory action) public {
        emit Activity(did, action, block.timestamp);
    }
}
