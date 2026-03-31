// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockBUSD
 * @notice Test stablecoin for BNB Testnet (tBNB).
 *         Public mint — anyone can mint any amount for testing.
 *
 * @dev Replace with real BUSD address on mainnet:
 *      BSC Mainnet BUSD: 0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56
 *      USDT on BSC:      0x55d398326f99059fF775485246999027B3197955
 */
contract MockBUSD is ERC20, Ownable {
    constructor() ERC20("Mock BUSD", "BUSD") Ownable(msg.sender) {}

    /**
     * @notice Mint test BUSD. Open to any address on testnet.
     * @param to     Recipient address
     * @param amount Amount in wei (18 decimals). E.g. 1000e18 = $1,000
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function decimals() public pure override returns (uint8) {
        return 18;
    }
}
