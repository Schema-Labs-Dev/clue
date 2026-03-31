// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./interfaces/IKYCRegistry.sol";

/**
 * @title KYCRegistry
 * @notice On-chain KYC whitelist for the Clue RWA platform.
 *
 * HOW IT WORKS:
 * 1. User completes KYC via Didit (identity + liveness + AML/PEP screening).
 * 2. Backend receives Didit webhook confirmation.
 * 3. Backend uploads encrypted KYC documents to 0G Storage (AES-256-GCM).
 *    - 0G Storage returns a `rootHash` (Merkle tree root) as the permanent reference.
 * 4. Backend calls `verify()` with the user's address, KYC level, and the 0G rootHash.
 * 5. On-chain verification is permanent and auditable.
 *    - To verify a document is authentic: download from 0G using the rootHash,
 *      decrypt, confirm keccak256 matches the on-chain `documentHash`.
 *
 * 0G STORAGE INTEGRATION:
 * - `storageRootHash`: the rootHash returned by `(await file.merkleTree())[0].rootHash()`
 *   after uploading the encrypted KYC document bundle to 0G.
 * - `documentHash`: keccak256 of the encrypted bytes — allows integrity checks
 *   without downloading the full file.
 *
 * ROLES:
 * - DEFAULT_ADMIN_ROLE: can grant/revoke verifier roles
 * - KYC_VERIFIER_ROLE: can call verify() and revoke() — assigned to backend signer
 */
contract KYCRegistry is IKYCRegistry, AccessControl {
    bytes32 public constant KYC_VERIFIER_ROLE = keccak256("KYC_VERIFIER_ROLE");

    // One year in seconds — recommended default validity period
    uint256 public constant ONE_YEAR = 365 days;

    mapping(address => KYCRecord) private _records;

    // ─── Events ───────────────────────────────────────────────────────────────

    event KYCVerified(
        address indexed user,
        KYCLevel  level,
        string    storageRootHash,
        uint256   expiresAt
    );
    event KYCRevoked(address indexed user, string reason);
    event KYCLevelChanged(address indexed user, KYCLevel from, KYCLevel to);

    // ─── Constructor ──────────────────────────────────────────────────────────

    constructor(address admin) {
        require(admin != address(0), "Zero admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(KYC_VERIFIER_ROLE, admin);
    }

    // ─── Verification ─────────────────────────────────────────────────────────

    /**
     * @notice Mark an address as KYC verified and link their encrypted documents.
     *
     * @param user              Wallet address of the verified user
     * @param level             KYC level (1=BASIC, 2=ENHANCED, 3=FULL)
     * @param validityPeriod    Seconds until this verification expires (use ONE_YEAR)
     * @param documentHash      keccak256(encrypted_document_bytes) — for integrity checks
     * @param storageRootHash   0G Storage rootHash — permanent link to encrypted KYC docs
     * @param sanctionsCleared  Whether user passed sanctions screening (required = true)
     * @param pepCleared        Whether user passed PEP screening
     */
    function verify(
        address user,
        KYCLevel level,
        uint256 validityPeriod,
        bytes32 documentHash,
        string calldata storageRootHash,
        bool sanctionsCleared,
        bool pepCleared
    ) external onlyRole(KYC_VERIFIER_ROLE) {
        require(user != address(0),             "Zero address");
        require(level != KYCLevel.NONE,         "Invalid level");
        require(validityPeriod > 0,             "Invalid period");
        require(sanctionsCleared,               "Sanctions check required");
        require(bytes(storageRootHash).length > 0, "Missing 0G rootHash");

        KYCLevel prev = _records[user].level;

        _records[user] = KYCRecord({
            level:            level,
            verifiedAt:       block.timestamp,
            expiresAt:        block.timestamp + validityPeriod,
            documentHash:     documentHash,
            storageRootHash:  storageRootHash,
            sanctionsCleared: sanctionsCleared,
            pepCleared:       pepCleared
        });

        if (prev != KYCLevel.NONE && prev != level) {
            emit KYCLevelChanged(user, prev, level);
        }
        emit KYCVerified(user, level, storageRootHash, block.timestamp + validityPeriod);
    }

    /**
     * @notice Revoke a user's KYC (sanctions hit, fraud, etc.)
     * @param user    Address to revoke
     * @param reason  Human-readable reason (stored in event for audit trail)
     */
    function revoke(
        address user,
        string calldata reason
    ) external onlyRole(KYC_VERIFIER_ROLE) {
        require(_records[user].level != KYCLevel.NONE, "Not verified");
        _records[user].level    = KYCLevel.NONE;
        _records[user].expiresAt = 0;
        emit KYCRevoked(user, reason);
    }

    // ─── Views ────────────────────────────────────────────────────────────────

    function isVerified(address user) external view override returns (bool) {
        KYCRecord memory r = _records[user];
        return r.level != KYCLevel.NONE
            && r.expiresAt > block.timestamp
            && r.sanctionsCleared;
    }

    function getLevel(address user) external view override returns (KYCLevel) {
        KYCRecord memory r = _records[user];
        if (r.expiresAt <= block.timestamp) return KYCLevel.NONE;
        return r.level;
    }

    function getRecord(address user) external view override returns (KYCRecord memory) {
        return _records[user];
    }

    function requireKYC(
        address user,
        KYCLevel minLevel
    ) external view override {
        KYCRecord memory r = _records[user];
        require(r.level    != KYCLevel.NONE,          "Not KYC verified");
        require(r.expiresAt > block.timestamp,         "KYC expired");
        require(r.sanctionsCleared,                    "Sanctions check failed");
        require(uint8(r.level) >= uint8(minLevel),     "Insufficient KYC level");
    }

    // ─── Admin ────────────────────────────────────────────────────────────────

    function addVerifier(address verifier) external onlyRole(DEFAULT_ADMIN_ROLE) {
        grantRole(KYC_VERIFIER_ROLE, verifier);
    }

    function removeVerifier(address verifier) external onlyRole(DEFAULT_ADMIN_ROLE) {
        revokeRole(KYC_VERIFIER_ROLE, verifier);
    }
}
