/**
 * Live contract identifiers. Demonstration mode still uses string ids in the engine.
 * These constants are not wired into purchases. Live mode stays unavailable until
 * deployments/manifest.json records real addresses.
 */

export const FOUNDERS_DEMO_ID = "etherpass-founders";

/** Solidity `FOUNDERS_PASS_ID`. Night Circuit stays demonstration-only. */
export const FOUNDERS_PASS_ID = 1n;

export const PREMIUM_GENERATION_PREIMAGE = "ETHER_ARCADE_PREMIUM_GENERATION";

/** keccak256("ETHER_ARCADE_PREMIUM_GENERATION") */
export const PREMIUM_GENERATION_ID =
  "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45" as const;

/** keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)") */
export const MEMBERSHIP_UPDATED_TOPIC =
  "0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4" as const;

/** applyMembershipUpdate(address,address,uint256,bytes32,uint256,bool,uint256) */
export const APPLY_MEMBERSHIP_UPDATE_SELECTOR = "0xff5981a7" as const;

/** Demo permission string. It is not the on-chain bytes32. */
export const DEMO_RESOURCE_PERMISSION_ID = "resource-generation";
