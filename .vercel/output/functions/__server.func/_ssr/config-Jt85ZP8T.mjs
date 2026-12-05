//#region node_modules/.nitro/vite/services/ssr/assets/config-Jt85ZP8T.js
var BASE_SEPOLIA_ID = 84532;
var LASNA_ID = 5318007;
var ETH_SEPOLIA_ID = 11155111;
var SYNC_DELAY_MS = 4e3;
var DELAYED_SYNC_MS = 18e3;
var RESOURCE_PERMISSION_ID = "resource-generation";
var ARCADE_APP_ID = "ether-arcade";
var FOUNDERS_ID = "etherpass-founders";
var NIGHT_ID = "night-circuit";
var DEMO_ISSUER = "0x2222222222222222222222222222222222222222";
var CHAINS = [
	{
		id: BASE_SEPOLIA_ID,
		name: "Base Sepolia",
		short: "Base Sepolia",
		role: "Origin",
		currency: "ETH",
		rpc: "https://sepolia.base.org",
		explorer: "https://sepolia.basescan.org",
		note: "Records the membership purchase."
	},
	{
		id: LASNA_ID,
		name: "Reactive Lasna",
		short: "Reactive Lasna",
		role: "Coordination",
		currency: "lREACT",
		rpc: "https://lasna-rpc.rnk.dev/",
		explorer: "https://lasna.reactscan.net",
		note: "Reactive Omni is intended to observe the origin event and coordinate the destination update."
	},
	{
		id: ETH_SEPOLIA_ID,
		name: "Ethereum Sepolia",
		short: "Ethereum Sepolia",
		role: "Destination",
		currency: "ETH",
		rpc: "https://ethereum-sepolia-rpc.publicnode.com",
		explorer: "https://sepolia.etherscan.io",
		note: "Destination applications enforce access locally."
	}
];
function chainById(id) {
	return CHAINS.find((chain) => chain.id === id);
}
var PERMISSIONS = [
	{
		id: RESOURCE_PERMISSION_ID,
		applicationId: ARCADE_APP_ID,
		destinationChainId: ETH_SEPOLIA_ID,
		name: "Resource generation",
		description: "Premium energy crystal generation inside Relay Arcade.",
		simulated: true
	},
	{
		id: "creator-library",
		applicationId: "creator-desk",
		destinationChainId: ETH_SEPOLIA_ID,
		name: "Creator library",
		description: "Reserved for a future creator-tools integration. Not enforced in this demonstration.",
		simulated: false
	},
	{
		id: "ecosystem-bundle",
		applicationId: "ecosystem-gate",
		destinationChainId: ETH_SEPOLIA_ID,
		name: "Ecosystem bundle",
		description: "Reserved for coordinated entitlement bundles. Not enforced in this demonstration.",
		simulated: false
	}
];
function permissionById(id) {
	return PERMISSIONS.find((permission) => permission.id === id);
}
var DAY_SECONDS = 86400;
function seedProducts() {
	const resource = permissionById(RESOURCE_PERMISSION_ID);
	return [{
		id: FOUNDERS_ID,
		issuer: DEMO_ISSUER,
		name: "RelayPass Founders",
		description: "A thirty-day membership that records on Base Sepolia and authorizes premium resource generation in Relay Arcade after destination confirmation.",
		category: "Ecosystems",
		priceWei: 1000000000000000n,
		durationSeconds: 30 * DAY_SECONDS,
		originChainId: BASE_SEPOLIA_ID,
		permissions: [resource],
		published: true,
		appearance: "spectral",
		source: "seed"
	}, {
		id: NIGHT_ID,
		issuer: DEMO_ISSUER,
		name: "Night Circuit",
		description: "A seven-day gaming membership with the same premium arcade permission and a shorter cycle, so renewal and expiration are easy to inspect.",
		category: "Gaming",
		priceWei: 2000000000000000n,
		durationSeconds: 7 * DAY_SECONDS,
		originChainId: BASE_SEPOLIA_ID,
		permissions: [resource],
		published: true,
		appearance: "mint",
		source: "seed"
	}];
}
//#endregion
export { FOUNDERS_ID as a, SYNC_DELAY_MS as c, seedProducts as d, ETH_SEPOLIA_ID as i, chainById as l, DELAYED_SYNC_MS as n, LASNA_ID as o, DEMO_ISSUER as r, PERMISSIONS as s, BASE_SEPOLIA_ID as t, permissionById as u };
