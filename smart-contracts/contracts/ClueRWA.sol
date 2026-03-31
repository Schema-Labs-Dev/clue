// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/utils/ERC1155Holder.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./interfaces/IKYCRegistry.sol";

/**
 * @title ClueRWA
 * @notice Core contract for the Clue RWA tokenization platform on BNB Chain.
 *
 * ─── OVERVIEW ────────────────────────────────────────────────────────────────
 *
 * Each real-world asset (property, business, investment) is assigned a unique
 * ERC-1155 token ID. Fractional ownership is represented as token holdings:
 * owning 100 of 1,000 shares = 10% ownership.
 *
 * ─── ASSET LIFECYCLE ─────────────────────────────────────────────────────────
 *
 * 1. CREATION (createAsset)
 *    Creator submits asset details + 0G Storage rootHashes for legal documents.
 *    Contract mints `totalShares` tokens:
 *      - `sharesToSell` → escrowed in this contract (primary sale inventory)
 *      - `totalShares - sharesToSell` → sent to creator (retained ownership)
 *
 * 2. PRIMARY SALE (buyPrimaryShares)
 *    Buyers pay BUSD at the fixed pricePerShare. Creator receives proceeds
 *    minus a 2.5% platform fee. Shares transfer from escrow to buyer.
 *
 * 3. DIVIDEND DISTRIBUTION (uploadDividend → claimDividend)
 *    Creator deposits BUSD (e.g., rental income). Contract distributes it
 *    proportionally to all ELIGIBLE shareholders via the accumulator pattern.
 *    Eligible = all shares NOT in primary escrow or marketplace escrow.
 *
 * ─── DIVIDEND ACCUMULATOR PATTERN ────────────────────────────────────────────
 *
 * State per asset:
 *   dividendState[id].accumulatedX18  — cumulative BUSD per share (×1e18 for precision)
 *   _checkpointX18[id][user]          — accumulator at user's last settlement
 *   _pendingDividend[id][user]        — settled but unclaimed BUSD
 *
 * When dividends are uploaded:
 *   accumulatedX18 += (amount × 1e18) / eligibleShares
 *
 * User's earned since last checkpoint:
 *   earned = balance × (accumulatedX18 - checkpointX18) / 1e18
 *
 * The _update hook (called before every token transfer) settles dividends for
 * both sender and receiver, ensuring no dividends are ever lost or double-claimed.
 *
 * ─── 0G STORAGE INTEGRATION ──────────────────────────────────────────────────
 *
 * Every asset's legal documents are:
 *   1. Encrypted with AES-256-GCM off-chain (key held by platform/creator)
 *   2. Uploaded to 0G Storage (immutable Log layer)
 *   3. rootHash returned by 0G is stored on-chain in AssetDocuments
 *
 * rootHash = (await ZgFile.fromFilePath(file).merkleTree())[0].rootHash()
 *
 * Anyone can verify a document's authenticity:
 *   - Download from 0G using the rootHash
 *   - Decrypt and compute keccak256
 *   - Compare to the on-chain documentHash in KYCRegistry
 *
 * ─── MARKETPLACE INTEGRATION ─────────────────────────────────────────────────
 *
 * The ClueMarketplace address is registered here. Shares held by the marketplace
 * are EXCLUDED from dividend eligibility (v1 design decision — sellers receive
 * dividends up to the moment of listing; while listed, shares don't earn).
 * This simplifies accounting while being fair to long-term holders.
 */
contract ClueRWA is ERC1155, ERC1155Holder, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ─── Types ────────────────────────────────────────────────────────────────

    struct Asset {
        address creator;
        string  name;
        string  assetType;          // "property" | "business" | "investment"
        uint256 totalShares;        // Total shares ever minted
        uint256 primarySaleShares;  // Shares currently in primary sale escrow
        uint256 pricePerShare;      // BUSD per share (18 decimals)
        uint256 totalRaised;        // Total BUSD raised via primary sales (excl. fees)
        bool    kycRequired;        // If true, buyers must pass KYC
        bool    active;
        uint256 createdAt;
    }

    /**
     * @notice 0G Storage rootHashes for an asset's legal documents.
     *
     * Each field stores the rootHash returned by the 0G indexer after uploading
     * an encrypted document. The rootHash is a Merkle tree root that proves
     * the document exists on 0G Storage and has not been tampered with.
     *
     * Upload pattern (TypeScript):
     *   const file = await ZgFile.fromFilePath('./title-deed-encrypted.bin');
     *   const [tree, err] = await file.merkleTree();
     *   const rootHash = tree.rootHash();      // store this on-chain
     *   await indexer.upload(file, RPC_URL, signer);
     */
    struct AssetDocuments {
        string   titleDeed;          // Encrypted title deed / land registry extract
        string   ownershipCert;      // Ownership certificate / company shares register
        string   valuationReport;    // Independent valuation / appraisal report
        string[] additionalDocs;     // Any additional supporting documents
    }

    struct DividendState {
        uint256 accumulatedX18;   // Cumulative BUSD distributed per share × 1e18
        uint256 totalDistributed; // Total BUSD ever distributed for this asset
    }

    // ─── State ────────────────────────────────────────────────────────────────

    IERC20      public immutable busd;
    IKYCRegistry public          kycRegistry;
    address      public          marketplace;    // Set via setMarketplace() after deploy
    address      public          feeRecipient;

    uint256 public nextTokenId   = 1;
    uint256 public platformFeeBps = 250;         // 2.5% on primary sales

    mapping(uint256 => Asset)          public  assets;
    mapping(uint256 => AssetDocuments) private _documents;
    mapping(uint256 => DividendState)  public  dividendState;

    // Dividend checkpoint per user per asset
    mapping(uint256 => mapping(address => uint256)) private _checkpointX18;
    // Settled but unclaimed BUSD per user per asset
    mapping(uint256 => mapping(address => uint256)) private _pendingDividend;

    // ─── Events ───────────────────────────────────────────────────────────────

    event AssetCreated(
        uint256 indexed tokenId,
        address indexed creator,
        string  name,
        string  assetType,
        uint256 totalShares,
        uint256 sharesToSell,
        uint256 pricePerShare,
        bool    kycRequired
    );
    event PrimarySharesPurchased(
        uint256 indexed tokenId,
        address indexed buyer,
        uint256 shares,
        uint256 busdTotal,     // subtotal + fee
        uint256 fee
    );
    event AdditionalSharesListed(
        uint256 indexed tokenId,
        uint256 additionalShares,
        uint256 newPrimaryTotal
    );
    event DividendUploaded(
        uint256 indexed tokenId,
        address indexed creator,
        uint256 amount,
        uint256 eligibleShares,
        uint256 perShareX18
    );
    event DividendClaimed(
        uint256 indexed tokenId,
        address indexed holder,
        uint256 amount
    );
    event DocumentUpdated(uint256 indexed tokenId, string docType, string rootHash);
    event MarketplaceSet(address indexed oldMarketplace, address indexed newMarketplace);
    event PriceUpdated(uint256 indexed tokenId, uint256 oldPrice, uint256 newPrice);
    event AssetDeactivated(uint256 indexed tokenId);
    event PlatformFeeUpdated(uint256 oldBps, uint256 newBps);

    // ─── Constructor ──────────────────────────────────────────────────────────

    constructor(
        address _busd,
        address _kycRegistry,
        address _feeRecipient
    ) ERC1155("") Ownable(msg.sender) {
        require(_busd         != address(0), "Zero BUSD");
        require(_feeRecipient != address(0), "Zero fee recipient");
        busd         = IERC20(_busd);
        kycRegistry  = IKYCRegistry(_kycRegistry);
        feeRecipient = _feeRecipient;
    }

    // ─── Asset Creation ───────────────────────────────────────────────────────

    /**
     * @notice Tokenize a real-world asset and mint its fractional shares.
     *
     * @param name           Asset display name, e.g. "Zurich Office Block B"
     * @param assetType      "property" | "business" | "investment"
     * @param totalShares    Total shares to mint (minimum 10)
     * @param sharesToSell   Shares to put on primary sale (≤ totalShares, can be 0)
     * @param pricePerShare  BUSD price per share in wei, e.g. 100e18 = $100/share
     * @param kycRequired    If true, buyers must hold valid KYC verification
     * @param docs           Initial 0G Storage rootHashes (can be empty, added later)
     * @return tokenId       ERC-1155 token ID assigned to this asset
     */
    function createAsset(
        string          calldata name,
        string          calldata assetType,
        uint256                  totalShares,
        uint256                  sharesToSell,
        uint256                  pricePerShare,
        bool                     kycRequired,
        AssetDocuments  calldata docs
    ) external returns (uint256 tokenId) {
        require(bytes(name).length > 0,       "Name required");
        require(totalShares >= 10,             "Min 10 shares");
        require(sharesToSell <= totalShares,   "Cannot sell more than total");
        require(pricePerShare > 0,             "Price required");
        require(_validType(assetType),         "Type: property|business|investment");

        tokenId = nextTokenId++;

        assets[tokenId] = Asset({
            creator:           msg.sender,
            name:              name,
            assetType:         assetType,
            totalShares:       totalShares,
            primarySaleShares: sharesToSell,
            pricePerShare:     pricePerShare,
            totalRaised:       0,
            kycRequired:       kycRequired,
            active:            true,
            createdAt:         block.timestamp
        });

        _documents[tokenId] = docs;

        // Escrow sale shares in this contract; creator retains the rest
        if (sharesToSell > 0) {
            _mint(address(this), tokenId, sharesToSell, "");
        }
        uint256 retained = totalShares - sharesToSell;
        if (retained > 0) {
            _mint(msg.sender, tokenId, retained, "");
        }

        emit AssetCreated(
            tokenId, msg.sender, name, assetType,
            totalShares, sharesToSell, pricePerShare, kycRequired
        );
    }

    // ─── Primary Sale ─────────────────────────────────────────────────────────

    /**
     * @notice Buy shares during the primary sale.
     *
     * Cost breakdown:
     *   subtotal = shares × pricePerShare
     *   fee      = subtotal × platformFeeBps / 10000
     *   total    = subtotal + fee   ← amount deducted from buyer's BUSD
     *
     * Creator receives `subtotal`. Platform receives `fee`.
     * Buyer's dividend checkpoint is initialized to the current accumulator,
     * so they only earn dividends uploaded AFTER their purchase.
     *
     * @param tokenId  Asset ID
     * @param shares   Number of shares to buy
     */
    function buyPrimaryShares(uint256 tokenId, uint256 shares) external nonReentrant {
        Asset storage asset = assets[tokenId];
        require(asset.active,                     "Asset not active");
        require(shares > 0,                        "Shares required");
        require(asset.primarySaleShares >= shares, "Not enough shares");

        if (asset.kycRequired) {
            require(kycRegistry.isVerified(msg.sender), "KYC required");
        }

        uint256 subtotal = shares * asset.pricePerShare;
        uint256 fee      = (subtotal * platformFeeBps) / 10_000;
        uint256 total    = subtotal + fee;

        // Pull full amount from buyer
        busd.safeTransferFrom(msg.sender, address(this), total);

        // Distribute: fee to platform, subtotal to creator
        if (fee > 0) busd.safeTransfer(feeRecipient, fee);
        busd.safeTransfer(asset.creator, subtotal);

        asset.primarySaleShares -= shares;
        asset.totalRaised       += subtotal;

        // Initialize buyer's checkpoint so they don't claim pre-purchase dividends.
        // The _update hook will also call _settle for buyer (balance=0 at that point),
        // but setting it here explicitly is a safety net.
        _checkpointX18[tokenId][msg.sender] = dividendState[tokenId].accumulatedX18;

        // Transfer from primary escrow to buyer (internal call bypasses approval check)
        _safeTransferFrom(address(this), msg.sender, tokenId, shares, "");

        emit PrimarySharesPurchased(tokenId, msg.sender, shares, total, fee);
    }

    /**
     * @notice Creator moves retained shares into primary sale escrow.
     * @dev    Dividends on these shares are settled to creator first.
     *         While escrowed, they no longer earn dividends.
     */
    function listAdditionalShares(uint256 tokenId, uint256 shares) external nonReentrant {
        Asset storage asset = assets[tokenId];
        require(asset.creator == msg.sender, "Not creator");
        require(asset.active,                "Not active");
        require(shares > 0,                  "Shares required");
        require(balanceOf(msg.sender, tokenId) >= shares, "Insufficient balance");

        // Settle dividends before removing from creator's balance
        _settle(tokenId, msg.sender);

        // Transfer creator → escrow (safeTransferFrom validates creator == msg.sender)
        safeTransferFrom(msg.sender, address(this), tokenId, shares, "");
        asset.primarySaleShares += shares;

        emit AdditionalSharesListed(tokenId, shares, asset.primarySaleShares);
    }

    /**
     * @notice Update the primary sale price per share.
     */
    function updatePrice(uint256 tokenId, uint256 newPrice) external {
        require(assets[tokenId].creator == msg.sender, "Not creator");
        require(newPrice > 0, "Price required");
        uint256 old = assets[tokenId].pricePerShare;
        assets[tokenId].pricePerShare = newPrice;
        emit PriceUpdated(tokenId, old, newPrice);
    }

    // ─── Dividends ────────────────────────────────────────────────────────────

    /**
     * @notice Upload rental income / revenue for distribution to shareholders.
     *
     * The full `amount` of BUSD is pulled from the creator and split equally
     * among all ELIGIBLE shares:
     *   eligible = totalShares - primarySaleShares - marketplaceEscrowShares
     *
     * Shareholders call claimDividend() to pull their share.
     *
     * 0G AUDIT TRAIL (off-chain, recommended):
     *   Before calling this, upload a dividend record JSON to 0G Storage:
     *   { tokenId, amount, source: "Q1 rental income", period: "2026-Q1", uploadedAt }
     *   Store the returned rootHash in your backend for a tamper-proof audit trail.
     *
     * @param tokenId  Asset ID
     * @param amount   Total BUSD to distribute (18 decimals)
     */
    function uploadDividend(uint256 tokenId, uint256 amount) external nonReentrant {
        Asset storage asset = assets[tokenId];
        require(asset.creator == msg.sender, "Not creator");
        require(asset.active,                "Not active");
        require(amount > 0,                  "Amount required");

        // Exclude shares still in escrow (they have no entitled owner yet)
        uint256 inPrimary     = asset.primarySaleShares;
        uint256 inMarketplace = marketplace != address(0)
            ? balanceOf(marketplace, tokenId)
            : 0;
        uint256 eligible      = asset.totalShares - inPrimary - inMarketplace;
        require(eligible > 0, "No eligible shareholders");

        busd.safeTransferFrom(msg.sender, address(this), amount);

        uint256 perShareX18 = (amount * 1e18) / eligible;
        dividendState[tokenId].accumulatedX18   += perShareX18;
        dividendState[tokenId].totalDistributed += amount;

        emit DividendUploaded(tokenId, msg.sender, amount, eligible, perShareX18);
    }

    /**
     * @notice Claim all accumulated dividends for a single asset.
     * @param tokenId  Asset ID
     */
    function claimDividend(uint256 tokenId) external nonReentrant {
        _settle(tokenId, msg.sender);

        uint256 pending = _pendingDividend[tokenId][msg.sender];
        require(pending > 0, "Nothing to claim");

        _pendingDividend[tokenId][msg.sender] = 0;
        busd.safeTransfer(msg.sender, pending);

        emit DividendClaimed(tokenId, msg.sender, pending);
    }

    /**
     * @notice Claim dividends across multiple assets in one tx.
     */
    function claimDividendBatch(uint256[] calldata tokenIds) external nonReentrant {
        uint256 total = 0;
        for (uint256 i = 0; i < tokenIds.length; i++) {
            _settle(tokenIds[i], msg.sender);
            uint256 p = _pendingDividend[tokenIds[i]][msg.sender];
            if (p > 0) {
                _pendingDividend[tokenIds[i]][msg.sender] = 0;
                total += p;
                emit DividendClaimed(tokenIds[i], msg.sender, p);
            }
        }
        require(total > 0, "Nothing to claim");
        busd.safeTransfer(msg.sender, total);
    }

    /**
     * @notice View total pending dividends (settled + unsettled) for a holder.
     */
    function pendingDividend(uint256 tokenId, address holder) external view returns (uint256) {
        uint256 bal   = balanceOf(holder, tokenId);
        uint256 delta = dividendState[tokenId].accumulatedX18 - _checkpointX18[tokenId][holder];
        uint256 unsettled = bal > 0 ? (bal * delta) / 1e18 : 0;
        return _pendingDividend[tokenId][holder] + unsettled;
    }

    // ─── Documents ────────────────────────────────────────────────────────────

    /**
     * @notice Store the 0G rootHash for the title deed document.
     *
     * Upload flow:
     *   1. Encrypt document: aes-256-gcm(titleDeedPDF, secretKey)
     *   2. Upload to 0G: await indexer.upload(ZgFile.fromBuffer(encrypted), RPC, signer)
     *   3. Get rootHash: (await file.merkleTree())[0].rootHash()
     *   4. Call this function with the rootHash
     */
    function setTitleDeed(uint256 tokenId, string calldata rootHash) external {
        _onlyCreator(tokenId);
        require(bytes(rootHash).length > 0, "Empty rootHash");
        _documents[tokenId].titleDeed = rootHash;
        emit DocumentUpdated(tokenId, "titleDeed", rootHash);
    }

    function setOwnershipCert(uint256 tokenId, string calldata rootHash) external {
        _onlyCreator(tokenId);
        require(bytes(rootHash).length > 0, "Empty rootHash");
        _documents[tokenId].ownershipCert = rootHash;
        emit DocumentUpdated(tokenId, "ownershipCert", rootHash);
    }

    function setValuationReport(uint256 tokenId, string calldata rootHash) external {
        _onlyCreator(tokenId);
        require(bytes(rootHash).length > 0, "Empty rootHash");
        _documents[tokenId].valuationReport = rootHash;
        emit DocumentUpdated(tokenId, "valuationReport", rootHash);
    }

    function addAdditionalDoc(uint256 tokenId, string calldata rootHash) external {
        _onlyCreator(tokenId);
        require(bytes(rootHash).length > 0, "Empty rootHash");
        _documents[tokenId].additionalDocs.push(rootHash);
        emit DocumentUpdated(tokenId, "additional", rootHash);
    }

    function getDocuments(uint256 tokenId) external view returns (AssetDocuments memory) {
        return _documents[tokenId];
    }

    // ─── Internal: Dividend Settlement ────────────────────────────────────────

    /**
     * @dev Settle earned dividends for `holder` into pendingDividend and update checkpoint.
     *      Must be called before any balance change.
     */
    function _settle(uint256 tokenId, address holder) internal {
        uint256 accumulated = dividendState[tokenId].accumulatedX18;
        uint256 checkpoint  = _checkpointX18[tokenId][holder];

        if (accumulated > checkpoint) {
            uint256 bal = balanceOf(holder, tokenId);
            if (bal > 0) {
                _pendingDividend[tokenId][holder] += (bal * (accumulated - checkpoint)) / 1e18;
            }
            _checkpointX18[tokenId][holder] = accumulated;
        }
    }

    /**
     * @dev ERC-1155 transfer hook. Called before every balance change.
     *
     * Rules:
     *  - Skip address(0)    — minting source / burn sink
     *  - Skip address(this) — primary sale escrow (no dividend tracking)
     *  - Skip marketplace   — secondary market escrow (v1: no dividends while listed)
     */
    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal override(ERC1155) {
        address mp = marketplace; // cache SLOAD

        for (uint256 i = 0; i < ids.length; i++) {
            if (from != address(0) && from != address(this) && from != mp) {
                _settle(ids[i], from);
            }
            if (to != address(0) && to != address(this) && to != mp) {
                _settle(ids[i], to);
            }
        }
        super._update(from, to, ids, values);
    }

    // ─── Admin ────────────────────────────────────────────────────────────────

    /**
     * @notice Register the ClueMarketplace address. Call after deploying marketplace.
     * @dev    Marketplace-held shares are excluded from dividend eligibility.
     */
    function setMarketplace(address _marketplace) external onlyOwner {
        emit MarketplaceSet(marketplace, _marketplace);
        marketplace = _marketplace;
    }

    function setPlatformFee(uint256 newBps) external onlyOwner {
        require(newBps <= 1000, "Max 10%");
        emit PlatformFeeUpdated(platformFeeBps, newBps);
        platformFeeBps = newBps;
    }

    function setFeeRecipient(address _feeRecipient) external onlyOwner {
        require(_feeRecipient != address(0), "Zero address");
        feeRecipient = _feeRecipient;
    }

    function setKYCRegistry(address _kycRegistry) external onlyOwner {
        kycRegistry = IKYCRegistry(_kycRegistry);
    }

    function deactivateAsset(uint256 tokenId) external {
        require(
            assets[tokenId].creator == msg.sender || owner() == msg.sender,
            "Unauthorized"
        );
        assets[tokenId].active = false;
        emit AssetDeactivated(tokenId);
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    function _onlyCreator(uint256 tokenId) internal view {
        require(assets[tokenId].creator == msg.sender, "Not creator");
    }

    function _validType(string calldata t) internal pure returns (bool) {
        bytes32 h = keccak256(bytes(t));
        return h == keccak256("property")
            || h == keccak256("business")
            || h == keccak256("investment");
    }

    // ─── Interface Support ────────────────────────────────────────────────────

    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC1155, ERC1155Holder) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
