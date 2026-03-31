// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IKYCRegistry {
    enum KYCLevel {
        NONE,     // 0 — not verified
        BASIC,    // 1 — identity confirmed
        ENHANCED, // 2 — address + ID confirmed
        FULL      // 3 — full AML/PEP cleared
    }

    struct KYCRecord {
        KYCLevel level;
        uint256 verifiedAt;
        uint256 expiresAt;
        bytes32 documentHash;      // keccak256 of the encrypted document bundle
        string  storageRootHash;   // 0G Storage Merkle root hash (immutable reference)
        bool    sanctionsCleared;
        bool    pepCleared;
    }

    function isVerified(address user) external view returns (bool);
    function getLevel(address user) external view returns (KYCLevel);
    function getRecord(address user) external view returns (KYCRecord memory);
    function requireKYC(address user, KYCLevel minLevel) external view;
}
