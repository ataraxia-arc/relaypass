import { i as ETH_SEPOLIA_ID, o as LASNA_ID, t as BASE_SEPOLIA_ID } from "./config-Jt85ZP8T.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/deployment-B-Is2oqd.js
var manifest_default = {
	status: "deployed",
	environment: "public-testnet",
	note: "Addresses and hashes below were read back from Base Sepolia, Ethereum Sepolia, and Reactive Lasna on 5 December 2026. They are not Anvil addresses. LIVE_WRITES_AUTHORIZED stays false.",
	compiler: "0.8.29",
	dependencies: {
		"forge-std": "v1.11.0",
		"openzeppelin-contracts": "v5.4.0",
		"reactive-lib-omni": "3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8",
		"foundry": "1.10.1"
	},
	contracts: [
		{
			"name": "MembershipRegistry",
			"network": "Base Sepolia",
			"chainId": 84532,
			"address": "0x0295EB5b01EccB010b784429a28d50E4260D61cA",
			"deploymentTransaction": "0xcfc385dbee79795ac9be5247c8def7396abf5b5891051bd688a45fa4a7322174",
			"deploymentBlock": 67565766,
			"constructor": {
				"foundersPassId": 1,
				"priceWei": "1000000000000000",
				"durationSeconds": 2592e3,
				"permission": "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45",
				"issuer": "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef",
				"registrar": "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef"
			},
			"sourceVerified": false,
			"abi": "src/contracts/abis/MembershipRegistry.json"
		},
		{
			"name": "AccessController",
			"network": "Ethereum Sepolia",
			"chainId": 11155111,
			"address": "0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8",
			"deploymentTransaction": "0xfbe7dcab8987ccb87121d87b816dfc0badf2d6ff08f859605ebda89ac0778a0a",
			"deploymentBlock": 12273085,
			"constructor": {
				"callbackProxy": "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4",
				"reactiveSender": "0x0295EB5b01EccB010b784429a28d50E4260D61cA",
				"originChainId": 84532,
				"originRegistry": "0x0295EB5b01EccB010b784429a28d50E4260D61cA",
				"passId": 1,
				"permission": "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45"
			},
			"sourceVerified": false,
			"abi": "src/contracts/abis/AccessController.json"
		},
		{
			"name": "EtherArcade",
			"network": "Ethereum Sepolia",
			"chainId": 11155111,
			"address": "0x241B6815a3A2d4746a736CB9c4bBF287DCd23144",
			"deploymentTransaction": "0xe3de4c971240812a52b807a6dcdf44265b26d7e79e163a28bfdef5317a3d1607",
			"deploymentBlock": 12273088,
			"constructor": {
				"accessController": "0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8",
				"foundersPassId": 1
			},
			"sourceVerified": false,
			"abi": "src/contracts/abis/EtherArcade.json"
		},
		{
			"name": "EtherPassCoordinator",
			"network": "Reactive Lasna",
			"chainId": 5318007,
			"address": "0x0295EB5b01EccB010b784429a28d50E4260D61cA",
			"deploymentTransaction": "0x883f4d01098e3da82cfa221642a073365eac622cfcf883a99e370084f97770ae",
			"deploymentBlock": 9977247,
			"note": "Same CREATE address as the Base registry because both were nonce 0 from the same signer. The Lasna bytecode is the coordinator. subscriptionIntended is true and the Lasna filter is independently active.",
			"configureTransaction": "0xe7cc1c21a378e81cc9465b3ae6a302c929f2bbdb68cb95910acd43e94c2a925c",
			"sourceVerified": false,
			"abi": "src/contracts/abis/EtherPassCoordinator.json"
		}
	],
	subscription: {
		"status": "verified",
		"originChainId": 84532,
		"destinationChainId": 11155111,
		"topic0": "0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4",
		"callbackSelector": "0xff5981a7",
		"callbackGasLimit": 1e6,
		"callbackGasNote": "Configured at 1000000. One real callback executed. This is not a measured minimum.",
		"activationTransaction": "0xd1491f678070323263225da1e937fa4d826556a8e5b7cfbf95512eddbdcd30fc",
		"filterId": "0xc222a8e11560b5c29e11cf92959b663a",
		"filterActive": true,
		"evidence": "rnk_getFilters on 5 December 2026. Chain 84532, registry and coordinator 0x0295EB5b01EccB010b784429a28d50E4260D61cA, MembershipUpdated topic, topic2 pass 1, wildcards on topic1 and topic3, Configs.Active true."
	},
	lifecycle: {
		"originPurchase": "0x61b26bf23284c730fae08010e4202902e291d57dafce49c22cb0eee5b461eef6",
		"originPurchaseNote": "MetaMask submitted this through an EIP-7702 delegation. The outer sender is the delegation redeemer. The MembershipUpdated member is the funded signer and the registry recorded 0.001 ETH of proceeds.",
		"reactiveExecution": "0xa2aee4bba9bd400826dddd81e0f0b009f233b02bdd8570530a3b25af3926b8f9",
		"destinationCallback": "0xf3df5309f20e402bd71fed36b7c18427f57ebdfcf2b47c1766ad3fe1c63d8108",
		"premiumGeneration": "0x5adddb28e2544c001c470e9791f6d2832b9c51fcd6e2874d4435ed19fda1312c",
		"resourceIncrement": "50",
		"resourceBalanceBefore": "0",
		"resourceBalanceAfter": "50"
	},
	funding: {
		"coordinatorDeposit": "0x2aababbbad2307003a5217787426c99eb5e26c2797462f6d8da6b6535e9bc2f0",
		"coordinatorDepositWei": "1000000000000000000",
		"controllerDeposit": "0x96c52896456c43325a18f098f22d6e7b5dc80bd8b042ade676a847ae5477e623",
		"controllerDepositWei": "15000000000000000",
		"reactiveDebt": "0",
		"callbackDebt": "0",
		"note": "depositTo credits the Reactive system, not the contract's own balance. Both contracts reported balance 0 and debt 0. The remaining system credit is not exposed by a public getter, so leftover callback capacity is not an exact number."
	},
	lifecycleVerified: true,
	fundingVerified: true,
	systemContract: "0x8888888888888888888888888888888888888888",
	ethereumSepoliaCallbackProxy: "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4"
};
/** Solidity `FOUNDERS_PASS_ID`. Night Circuit stays demonstration-only. */
var FOUNDERS_PASS_ID = 1n;
/** keccak256("ETHER_ARCADE_PREMIUM_GENERATION") */
var PREMIUM_GENERATION_ID = "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45";
/** keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)") */
var MEMBERSHIP_UPDATED_TOPIC = "0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4";
/** applyMembershipUpdate(address,address,uint256,bytes32,uint256,bool,uint256) */
var APPLY_MEMBERSHIP_UPDATE_SELECTOR = "0xff5981a7";
var ZERO = "0x0000000000000000000000000000000000000000";
function isAddress(value) {
	return typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value) && value.toLowerCase() !== ZERO;
}
function slot(contracts, name, chainId) {
	const found = contracts.find((item) => item.name === name);
	const raw = found?.address ?? null;
	return {
		name,
		chainId: found?.chainId ?? chainId,
		address: isAddress(raw) ? raw : null
	};
}
function snapshotFromManifest(raw, writesAuthorized = false) {
	return {
		environment: raw.environment,
		status: raw.status,
		registry: slot(raw.contracts, "MembershipRegistry", BASE_SEPOLIA_ID),
		coordinator: slot(raw.contracts, "EtherPassCoordinator", LASNA_ID),
		controller: slot(raw.contracts, "AccessController", ETH_SEPOLIA_ID),
		arcade: slot(raw.contracts, "EtherArcade", ETH_SEPOLIA_ID),
		subscriptionStatus: raw.subscription?.status ?? "unknown",
		lifecycleVerified: raw.lifecycleVerified === true,
		fundingVerified: raw.fundingVerified === true,
		writesAuthorized
	};
}
var publicDeployment = snapshotFromManifest(manifest_default);
function assessReadiness(snapshot, probe) {
	const reasons = [];
	if ([
		snapshot.registry,
		snapshot.coordinator,
		snapshot.controller,
		snapshot.arcade
	].some((item) => !item.address)) {
		reasons.push("One or more contract addresses are unset. Null is not a deployment.");
		return {
			status: "not-deployed",
			writesEnabled: false,
			reasons
		};
	}
	if (probe?.rpcOk === false) {
		reasons.push("A required RPC did not return bytecode for a configured address.");
		return {
			status: "rpc-unavailable",
			writesEnabled: false,
			reasons
		};
	}
	if (probe?.configOk === false) {
		reasons.push("A public getter did not match the expected origin, destination, or arcade wiring.");
		return {
			status: "configuration-incomplete",
			writesEnabled: false,
			reasons
		};
	}
	if (snapshot.subscriptionStatus !== "verified") {
		reasons.push("Subscription readiness is not externally verified. subscriptionIntended is not that evidence.");
		return {
			status: "subscription-unverified",
			writesEnabled: false,
			reasons
		};
	}
	if (!snapshot.fundingVerified) {
		reasons.push("Callback and reactive execution funding have not been verified.");
		return {
			status: "funding-unverified",
			writesEnabled: false,
			reasons
		};
	}
	if (!snapshot.lifecycleVerified) {
		reasons.push("No verified public purchase-to-premium lifecycle is recorded.");
		return {
			status: "live-verification-incomplete",
			writesEnabled: false,
			reasons
		};
	}
	if (!snapshot.writesAuthorized) {
		reasons.push("Live writes are not explicitly authorized.");
		return {
			status: "live-verification-incomplete",
			writesEnabled: false,
			reasons
		};
	}
	return {
		status: "ready",
		writesEnabled: true,
		reasons: []
	};
}
var CANONICAL = {
	foundersPassId: FOUNDERS_PASS_ID,
	permissionId: PREMIUM_GENERATION_ID,
	topic: MEMBERSHIP_UPDATED_TOPIC,
	selector: APPLY_MEMBERSHIP_UPDATE_SELECTOR
};
function requiredChain(action) {
	if (action === "standard" || action === "premium") return ETH_SEPOLIA_ID;
	return BASE_SEPOLIA_ID;
}
function explorerAddress(chainId, address) {
	if (!isAddress(address)) return null;
	if (chainId === 84532) return `https://sepolia.basescan.org/address/${address}`;
	if (chainId === 11155111) return `https://sepolia.etherscan.io/address/${address}`;
	if (chainId === 5318007) return `https://lasna.reactscan.net/address/${address}`;
	return null;
}
//#endregion
export { isAddress as a, explorerAddress as i, PREMIUM_GENERATION_ID as n, publicDeployment as o, assessReadiness as r, requiredChain as s, CANONICAL as t };
