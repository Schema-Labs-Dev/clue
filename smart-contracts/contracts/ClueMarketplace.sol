// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/utils/ERC1155Holder.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title ClueMarketplace
 * @notice Secondary market for trading Clue RWA shares peer-to-peer.
 *
 * ─── MECHANISM ────────────────────────────────────────────────────────────────
 *
 * Fixed-price listings with partial fills:
 *   1. Seller calls createListing(tokenId, shares, pricePerShare)
 *      → Shares are immediately escrowed in this contract
 *      → Approval required: clueRWA.setApprovalForAll(marketplace, true)
 *
 *   2. Buyer calls buyListing(listingId, shares)
 *      → Buyer pays shares × pricePerShare + 2.5% platform fee
 *      → Seller receives subtotal; platform receives fee
 *      → Shares transferred from escrow to buyer
 *      → Partial fills: any amount ≤ listing.remaining
 *
 *   3. Seller calls cancelListing(listingId)
 *      → Remaining escrowed shares returned to seller
 *
 * ─── DIVIDEND NOTE (v1 trade-off) ─────────────────────────────────────────────
 *
 * Shares escrowed here do NOT earn dividends from ClueRWA.
 * - Sellers' dividends are settled in ClueRWA at the moment of listing.
 * - Buyers earn dividends from the moment of purchase.
 * - While listed, those shares are excluded from dividend distribution,
 *   so the per-share dividend for active holders is slightly higher.
 *
 * This is a documented v1 simplification. v2 will track per-listing dividend
 * attribution so sellers don't miss earnings on long-duration listings.
 *
 * ─── SECURITY ─────────────────────────────────────────────────────────────────
 *
 * - ReentrancyGuard on all state-changing public functions
 * - SafeERC20 for BUSD transfers (handles non-standard ERC20s)
 * - Sellers cannot buy their own listings
 * - Cancelled listings cannot be filled
 * - Admin can cancel any listing (for emergency/compliance)
 */
contract ClueMarketplace is ERC1155Holder, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ─── Types ────────────────────────────────────────────────────────────────

    struct Listing {
        address seller;
        uint256 tokenId;        // ERC-1155 asset ID
        uint256 total;          // Total shares originally listed
        uint256 remaining;      // Shares still available to purchase
        uint256 pricePerShare;  // BUSD per share (18 decimals)
        bool    active;
        uint256 createdAt;
    }

    // ─── State ────────────────────────────────────────────────────────────────

    IERC20   public immutable busd;
    IERC1155 public immutable clueRWA;

    uint256 public platformFeeBps = 250; // 2.5%
    address public feeRecipient;
    uint256 public nextListingId  = 1;

    mapping(uint256 => Listing) public listings;

    // ─── Events ───────────────────────────────────────────────────────────────

    event Listed(
        uint256 indexed listingId,
        address indexed seller,
        uint256 indexed tokenId,
        uint256 shares,
        uint256 pricePerShare
    );
    event SharesSold(
        uint256 indexed listingId,
        address indexed buyer,
        address indexed seller,
        uint256 tokenId,
        uint256 shares,
        uint256 subtotal,
        uint256 fee
    );
    event ListingCancelled(
        uint256 indexed listingId,
        address indexed seller,
        uint256 sharesReturned
    );
    event ListingPriceUpdated(
        uint256 indexed listingId,
        uint256 oldPrice,
        uint256 newPrice
    );
    event PlatformFeeUpdated(uint256 oldBps, uint256 newBps);

    // ─── Constructor ──────────────────────────────────────────────────────────

    constructor(
        address _busd,
        address _clueRWA,
        address _feeRecipient
    ) Ownable(msg.sender) {
        require(_busd         != address(0), "Zero BUSD");
        require(_clueRWA      != address(0), "Zero ClueRWA");
        require(_feeRecipient != address(0), "Zero fee recipient");
        busd         = IERC20(_busd);
        clueRWA      = IERC1155(_clueRWA);
        feeRecipient = _feeRecipient;
    }

    // ─── Listing ──────────────────────────────────────────────────────────────

    /**
     * @notice List shares for sale on the secondary market.
     *
     * Prerequisites:
     *   await clueRWA.setApprovalForAll(marketplaceAddress, true);
     *
     * The caller's dividend earnings are settled in ClueRWA's _update hook
     * at the moment of transfer (they keep everything earned up to this point).
     *
     * @param tokenId       Asset ERC-1155 token ID
     * @param shares        How many shares to list
     * @param pricePerShare BUSD price per share
     * @return listingId    Assigned listing ID
     */
    function createListing(
        uint256 tokenId,
        uint256 shares,
        uint256 pricePerShare
    ) external nonReentrant returns (uint256 listingId) {
        require(shares > 0,        "Shares required");
        require(pricePerShare > 0, "Price required");
        require(
            clueRWA.balanceOf(msg.sender, tokenId) >= shares,
            "Insufficient shares"
        );
        require(
            clueRWA.isApprovedForAll(msg.sender, address(this)),
            "Approve marketplace first"
        );

        listingId = nextListingId++;

        listings[listingId] = Listing({
            seller:       msg.sender,
            tokenId:      tokenId,
            total:        shares,
            remaining:    shares,
            pricePerShare: pricePerShare,
            active:       true,
            createdAt:    block.timestamp
        });

        // Escrow shares — ClueRWA._update will settle seller's dividends here
        clueRWA.safeTransferFrom(msg.sender, address(this), tokenId, shares, "");

        emit Listed(listingId, msg.sender, tokenId, shares, pricePerShare);
    }

    // ─── Buying ───────────────────────────────────────────────────────────────

    /**
     * @notice Buy shares from a secondary market listing.
     *
     * Cost = shares × pricePerShare × (1 + platformFee%)
     * Seller receives subtotal. Platform receives fee.
     * Buyer's dividend checkpoint is set at purchase in ClueRWA._update hook.
     *
     * Supports partial fills — buy any amount ≤ listing.remaining.
     *
     * @param listingId  ID of the listing
     * @param shares     Number of shares to purchase
     */
    function buyListing(uint256 listingId, uint256 shares) external nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.active,                      "Listing not active");
        require(shares > 0,                           "Shares required");
        require(shares <= listing.remaining,          "Exceeds available");
        require(listing.seller != msg.sender,         "Cannot buy own listing");

        uint256 subtotal = shares * listing.pricePerShare;
        uint256 fee      = (subtotal * platformFeeBps) / 10_000;
        uint256 total    = subtotal + fee;

        // Pull BUSD from buyer
        busd.safeTransferFrom(msg.sender, address(this), total);

        // Distribute proceeds
        if (fee > 0)      busd.safeTransfer(feeRecipient, fee);
        busd.safeTransfer(listing.seller, subtotal);

        // Transfer shares from escrow to buyer
        // ClueRWA._update hook will set buyer's dividend checkpoint here
        clueRWA.safeTransferFrom(address(this), msg.sender, listing.tokenId, shares, "");

        listing.remaining -= shares;
        if (listing.remaining == 0) {
            listing.active = false;
        }

        emit SharesSold(
            listingId, msg.sender, listing.seller,
            listing.tokenId, shares, subtotal, fee
        );
    }

    // ─── Cancel ───────────────────────────────────────────────────────────────

    /**
     * @notice Cancel a listing and recover escrowed shares.
     * @dev    Callable by seller or contract owner (for compliance/emergency).
     *         Seller's dividend checkpoint is updated in ClueRWA._update hook.
     */
    function cancelListing(uint256 listingId) external nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.active, "Not active");
        require(
            listing.seller == msg.sender || owner() == msg.sender,
            "Unauthorized"
        );

        uint256 sharesBack = listing.remaining;
        listing.active    = false;
        listing.remaining = 0;

        // Return remaining shares to seller
        clueRWA.safeTransferFrom(address(this), listing.seller, listing.tokenId, sharesBack, "");

        emit ListingCancelled(listingId, listing.seller, sharesBack);
    }

    // ─── Seller Actions ───────────────────────────────────────────────────────

    /**
     * @notice Update the price of an active listing.
     */
    function updateListingPrice(uint256 listingId, uint256 newPrice) external {
        Listing storage listing = listings[listingId];
        require(listing.seller == msg.sender, "Not seller");
        require(listing.active,               "Not active");
        require(newPrice > 0,                 "Price required");
        uint256 old = listing.pricePerShare;
        listing.pricePerShare = newPrice;
        emit ListingPriceUpdated(listingId, old, newPrice);
    }

    // ─── Views ────────────────────────────────────────────────────────────────

    function getListing(uint256 listingId) external view returns (Listing memory) {
        return listings[listingId];
    }

    // ─── Admin ────────────────────────────────────────────────────────────────

    function setPlatformFee(uint256 newBps) external onlyOwner {
        require(newBps <= 1000, "Max 10%");
        emit PlatformFeeUpdated(platformFeeBps, newBps);
        platformFeeBps = newBps;
    }

    function setFeeRecipient(address _feeRecipient) external onlyOwner {
        require(_feeRecipient != address(0), "Zero address");
        feeRecipient = _feeRecipient;
    }
}
