import { i as __toESM } from "../_runtime.mjs";
import { a as FOUNDERS_ID } from "./config-Jt85ZP8T.mjs";
import { v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { Vn as WaitForTransactionReceiptTimeoutError } from "../_libs/@wagmi/core+[...].mjs";
import { a as http, o as createPublicClient, r as baseSepolia, t as sepolia } from "../_libs/viem.mjs";
import { a as useConnection, t as useWalletClient } from "../_libs/wagmi.mjs";
import { o as reactiveLasna } from "./router-CXptlO4D.mjs";
import { a as isAddress, n as PREMIUM_GENERATION_ID, o as publicDeployment, s as requiredChain, t as CANONICAL } from "./deployment-B-Is2oqd.mjs";
import { n as EtherArcade_default, r as MembershipRegistry_default, t as AccessController_default } from "./EtherArcade-B3pIga3P.mjs";
import { n as saveOperation, t as loadOperations } from "./transactions-DIB3bkKu.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/use-local-service-C26IKchl.js
var import_react = /* @__PURE__ */ __toESM(require_react());
function readLocalRuntime(env = {
	"BASE_URL": "/",
	"DEV": false,
	"MODE": "production",
	"PROD": true,
	"SSR": true,
	"TSS_DEV_SERVER": "false",
	"TSS_DEV_SSR_STYLES_BASEPATH": "/",
	"TSS_DEV_SSR_STYLES_ENABLED": "true",
	"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
	"TSS_INLINE_CSS_ENABLED": "false",
	"TSS_ROUTER_BASEPATH": "",
	"TSS_SERVER_FN_BASE": "/_serverFn/",
	"VITE_AUTH_ENABLED": "false",
	"VITE_DEV_SERVER_HOST": "0.0.0.0"
}) {
	const rpc = env.VITE_ETHERPASS_LOCAL_RPC;
	const raw = env.VITE_ETHERPASS_LOCAL_DEPLOYMENT;
	if (!rpc || !raw) return null;
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}
	if (![
		parsed.registry,
		parsed.controller,
		parsed.arcade,
		parsed.coordinator,
		parsed.issuer
	].every((item) => isAddress(item))) return null;
	return {
		rpc,
		destinationRpc: env.VITE_ETHERPASS_LOCAL_DESTINATION_RPC || rpc,
		lasnaRpc: env.VITE_ETHERPASS_LOCAL_LASNA_RPC || rpc,
		issuer: parsed.issuer,
		deployment: {
			environment: "local-anvil",
			status: "local",
			registry: {
				name: "MembershipRegistry",
				chainId: 84532,
				address: parsed.registry
			},
			coordinator: {
				name: "EtherPassCoordinator",
				chainId: 5318007,
				address: parsed.coordinator
			},
			controller: {
				name: "AccessController",
				chainId: 11155111,
				address: parsed.controller
			},
			arcade: {
				name: "EtherArcade",
				chainId: 11155111,
				address: parsed.arcade
			},
			subscriptionStatus: "local-mock",
			lifecycleVerified: false,
			fundingVerified: false,
			writesAuthorized: false
		}
	};
}
var PUBLIC_OPERATION_ACTIVATION = {
	purchase: false,
	renew: false,
	revoke: false,
	resync: false,
	withdraw: true,
	standard: true,
	premium: true,
	price: true,
	sale: true
};
function publicOperationEnabled(action) {
	return PUBLIC_OPERATION_ACTIVATION[action];
}
function secondsToMs(seconds) {
	if (seconds > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Timestamp exceeds safe conversion.");
	return Number(seconds) * 1e3;
}
function isEmptyMembership(version) {
	return version === 0n;
}
function isEmptyEntitlement(version) {
	return version === 0n;
}
function normalizeMembership(member, issuer, passId, raw) {
	if (isEmptyMembership(raw.version)) return null;
	if (raw.version > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Membership version exceeds safe conversion.");
	return {
		member,
		issuer,
		passId,
		originChainId: 84532,
		purchasedAt: secondsToMs(raw.purchasedAt),
		expiresAt: secondsToMs(raw.expiresAt),
		active: raw.active,
		revoked: !raw.active,
		version: Number(raw.version)
	};
}
function normalizeEntitlement(member, issuer, passId, raw, destinationActive) {
	if (isEmptyEntitlement(raw.version)) return null;
	return {
		member,
		issuer,
		passId,
		permissionId: "resource-generation",
		destinationChainId: 11155111,
		expiresAt: secondsToMs(raw.expiresAt),
		active: raw.active && destinationActive,
		version: Number(raw.version),
		syncStatus: destinationActive ? "confirmed" : raw.active ? "unknown" : "confirmed"
	};
}
function permissionMatches(onChain) {
	return onChain.toLowerCase() === PREMIUM_GENERATION_ID;
}
function translateChainError(error) {
	const lower = (error instanceof Error ? error.message : String(error)).toLowerCase();
	if (lower.includes("user rejected") || lower.includes("user denied") || lower.includes("rejected the request")) return {
		code: "REJECTED",
		message: "The wallet rejected the request. No transaction was submitted."
	};
	if (lower.includes("insufficient funds") || lower.includes("insufficient")) return {
		code: "INSUFFICIENT",
		message: "The wallet does not have enough of the native token for this action."
	};
	if (lower.includes("unauthorized") || lower.includes("premiumaccessrequired")) return {
		code: "UNAUTHORIZED",
		message: "The contract rejected the caller."
	};
	if (lower.includes("chain") && lower.includes("mismatch")) return {
		code: "WRONG_NETWORK",
		message: "The wallet is on a different network from this action."
	};
	if (lower.includes("revert") || lower.includes("execution reverted")) return {
		code: "REVERTED",
		message: "The contract reverted the transaction."
	};
	if (lower.includes("timeout") || lower.includes("failed to fetch") || lower.includes("network")) return {
		code: "UNAVAILABLE",
		message: "The network did not respond. Nothing was marked successful."
	};
	return {
		code: "UNKNOWN",
		message: "The action could not be completed."
	};
}
/**
* A successful receipt for a different calldata, recipient, or a cancellation
* is not a successful membership action. A timeout does not resubmit.
*/
async function settleReceipt(client, hash, intent) {
	const noted = { current: null };
	try {
		const receipt = await client.waitForTransactionReceipt({
			hash,
			timeout: 12e3,
			retryCount: 8,
			checkReplacement: true,
			replacement: {
				from: intent.from,
				nonce: intent.nonce,
				to: intent.to,
				input: intent.input,
				value: intent.value
			},
			onReplaced(response) {
				noted.current = {
					reason: response.reason,
					hash: response.transaction.hash,
					status: response.transactionReceipt.status
				};
			}
		});
		if (noted.current) return verdict(noted.current.reason, noted.current.status, noted.current.hash);
		if (receipt.status !== "success") return {
			ok: false,
			phase: "reverted",
			hash,
			message: "The transaction reverted."
		};
		return {
			ok: true,
			phase: "confirmed",
			hash,
			replacement: "none"
		};
	} catch (error) {
		if (error instanceof WaitForTransactionReceiptTimeoutError) return {
			ok: false,
			phase: "confirmation-delayed",
			hash,
			message: "The transaction has not been confirmed. It was not submitted again."
		};
		const text = error instanceof Error ? error.message : String(error);
		if (/not found|could not be found|unknown hash/i.test(text)) return {
			ok: false,
			phase: "result-unknown",
			hash,
			message: "The receipt could not be found. The transaction was not submitted again."
		};
		return {
			ok: false,
			phase: "rpc-unavailable",
			hash,
			message: "The network did not return a receipt. The transaction was not submitted again."
		};
	}
}
function verdict(reason, status, hash) {
	if (reason === "cancelled") return {
		ok: false,
		phase: "cancelled",
		hash,
		message: "The transaction was cancelled. The membership action was not applied."
	};
	if (reason === "replaced") return {
		ok: false,
		phase: "replaced",
		hash,
		message: "A different transaction replaced this one. The membership action was not confirmed."
	};
	if (status !== "success") return {
		ok: false,
		phase: "reverted",
		hash,
		message: "The repriced transaction reverted."
	};
	return {
		ok: true,
		phase: "confirmed",
		hash,
		replacement: "repriced"
	};
}
var registry = MembershipRegistry_default;
var controller = AccessController_default;
var arcade = EtherArcade_default;
var ChainReadError = class extends Error {
	code = "UNAVAILABLE";
	constructor(message) {
		super(message);
		this.name = "ChainReadError";
	}
};
function publicClients() {
	return {
		origin: createPublicClient({
			chain: baseSepolia,
			transport: http("https://sepolia.base.org", { timeout: 8e3 })
		}),
		destination: createPublicClient({
			chain: sepolia,
			transport: http("https://ethereum-sepolia-rpc.publicnode.com", { timeout: 8e3 })
		}),
		lasna: createPublicClient({
			chain: reactiveLasna,
			transport: http("https://lasna-rpc.rnk.dev/", { timeout: 8e3 })
		})
	};
}
function locked(message) {
	return {
		ok: false,
		code: "NOT_CONFIGURED",
		message
	};
}
function writesEnabled(ports, action) {
	if (ports.localAnvil) return ports.deployment.environment === "local-anvil" && Boolean(ports.deployment.registry.address);
	return publicOperationEnabled(action);
}
function sameKindPending(ports, action) {
	if (!ports.storage || !ports.account) return false;
	const deploymentId = ports.deploymentId ?? ports.deployment.environment;
	return loadOperations(ports.storage, ports.account, deploymentId).some((item) => item.kind === action && (item.phase === "pending-confirmation" || item.phase === "confirmation-delayed" || item.phase === "result-unknown"));
}
async function readOrThrow(work) {
	try {
		return await work();
	} catch (error) {
		if (error instanceof ChainReadError) throw error;
		throw new ChainReadError(translateChainError(error).message);
	}
}
function createLiveService(ports) {
	const registryAddress = ports.deployment.registry.address;
	const controllerAddress = ports.deployment.controller.address;
	const arcadeAddress = ports.deployment.arcade.address;
	return {
		mode: "live",
		async listProducts() {
			const product = await this.getProduct(FOUNDERS_ID);
			return product ? [product] : [];
		},
		async getProduct(passId) {
			if (passId !== "etherpass-founders" || !registryAddress) return null;
			const pass = await readOrThrow(() => ports.origin.readContract({
				address: registryAddress,
				abi: registry,
				functionName: "getPass",
				args: [CANONICAL.foundersPassId]
			}));
			if (!pass.exists || !permissionMatches(pass.permissionId)) return null;
			return {
				id: FOUNDERS_ID,
				issuer: pass.issuer,
				name: "RelayPass Founders",
				description: "Origin membership on Base Sepolia.",
				category: "Applications",
				priceWei: pass.priceWei,
				durationSeconds: Number(pass.duration),
				originChainId: ports.deployment.registry.chainId,
				permissions: [],
				published: pass.saleEnabled,
				appearance: "spectral",
				source: "seed"
			};
		},
		async getMemberships(member) {
			const membership = await this.getMembership(member, FOUNDERS_ID);
			return membership ? [membership] : [];
		},
		async getMembership(member, passId) {
			if (!registryAddress) throw new ChainReadError("Membership registry is not deployed.");
			if (passId !== "etherpass-founders") return null;
			const raw = await readOrThrow(() => ports.origin.readContract({
				address: registryAddress,
				abi: registry,
				functionName: "getMembership",
				args: [member, CANONICAL.foundersPassId]
			}));
			const issuer = (await readOrThrow(() => ports.origin.readContract({
				address: registryAddress,
				abi: registry,
				functionName: "getPass",
				args: [CANONICAL.foundersPassId]
			}))).issuer;
			return normalizeMembership(member, issuer, passId, raw);
		},
		async getEntitlements(member, passId) {
			if (!controllerAddress) throw new ChainReadError("Access controller is not deployed.");
			const raw = await readOrThrow(() => ports.destination.readContract({
				address: controllerAddress,
				abi: controller,
				functionName: "getEntitlement",
				args: [
					member,
					CANONICAL.foundersPassId,
					CANONICAL.permissionId
				]
			}));
			const access = await readOrThrow(() => ports.destination.readContract({
				address: controllerAddress,
				abi: controller,
				functionName: "hasAccess",
				args: [
					member,
					CANONICAL.foundersPassId,
					CANONICAL.permissionId
				]
			}));
			const entitlement = normalizeEntitlement(member, ports.deployment.registry.address ?? member, passId, raw, Boolean(access));
			return entitlement ? [entitlement] : [];
		},
		async hasAccess(member, passId) {
			if (passId !== "etherpass-founders" || !controllerAddress) return false;
			try {
				const access = await ports.destination.readContract({
					address: controllerAddress,
					abi: controller,
					functionName: "hasAccess",
					args: [
						member,
						CANONICAL.foundersPassId,
						CANONICAL.permissionId
					]
				});
				return Boolean(access);
			} catch {
				throw new ChainReadError("Destination access could not be read.");
			}
		},
		async purchasePass(member, passId) {
			return send(ports, "purchase", member, passId, registryAddress, "purchasePass", [CANONICAL.foundersPassId], true);
		},
		async renewPass(member, passId) {
			return send(ports, "renew", member, passId, registryAddress, "renewPass", [CANONICAL.foundersPassId], true);
		},
		async revokePass(_actor, member, passId) {
			return send(ports, "revoke", member, passId, registryAddress, "revokePass", [member, CANONICAL.foundersPassId], false);
		},
		async resyncMembership(_actor, member, passId) {
			return send(ports, "resync", member, passId, registryAddress, "resyncMembership", [member, CANONICAL.foundersPassId], false);
		},
		async generateResources(member, mode) {
			const result = await send(ports, mode === "premium" ? "premium" : "standard", member, FOUNDERS_ID, arcadeAddress, mode === "premium" ? "generatePremium" : "generateStandard", [], false);
			if (!result.ok) return {
				ok: false,
				code: result.code,
				message: result.message
			};
			if (!arcadeAddress) return {
				ok: false,
				code: "NOT_CONFIGURED",
				message: "Relay Arcade is not deployed."
			};
			const balance = await ports.destination.readContract({
				address: arcadeAddress,
				abi: arcade,
				functionName: "getResourceBalance",
				args: [member]
			});
			return {
				ok: true,
				data: {
					balance: Number(balance),
					operationId: result.data?.operationId
				}
			};
		},
		async history() {
			return [];
		}
	};
}
async function send(ports, action, member, _passId, contractAddress, functionName, args, payable) {
	if (!writesEnabled(ports, action) || !contractAddress) return locked(action === "purchase" || action === "renew" || action === "revoke" || action === "resync" ? "This action asks Reactive to update Ethereum. It stays off until that callback is authorized." : "This action is not activated.");
	if (sameKindPending(ports, action)) return {
		ok: false,
		code: "UNAVAILABLE",
		message: "A transaction of this kind is already waiting for its receipt. Do not send another."
	};
	if (!ports.account) return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "Connect the wallet that will sign this action."
	};
	const signerIsSubject = ports.account.toLowerCase() === member.toLowerCase();
	if (action !== "revoke" && action !== "resync" && action !== "withdraw" && action !== "price" && action !== "sale" && !signerIsSubject) return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "The connected wallet is not the account for this action."
	};
	if (!ports.localAnvil && ports.walletChainId !== requiredChain(action)) return {
		ok: false,
		code: "UNAVAILABLE",
		message: "Switch to the network this action requires before signing."
	};
	if (ports.localAnvil && ports.walletChainId !== 31337 && ports.walletChainId !== requiredChain(action)) return {
		ok: false,
		code: "UNAVAILABLE",
		message: "Switch to the network this action requires before signing."
	};
	if (!ports.wallet) return {
		ok: false,
		code: "UNAVAILABLE",
		message: "No wallet client is available."
	};
	if (ports.confirmAccount && ports.confirmAccount()?.toLowerCase() !== ports.account.toLowerCase()) return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "The account changed before signing. Submit the action again."
	};
	const client = action === "standard" || action === "premium" ? ports.destination : ports.origin;
	const abi = action === "standard" || action === "premium" ? arcade : registry;
	try {
		const price = payable ? (await client.readContract({
			address: contractAddress,
			abi: registry,
			functionName: "getPass",
			args: [CANONICAL.foundersPassId]
		})).priceWei : 0n;
		await client.simulateContract({
			address: contractAddress,
			abi,
			functionName,
			args,
			account: ports.account,
			value: price
		});
		if (ports.confirmAccount && ports.confirmAccount()?.toLowerCase() !== ports.account.toLowerCase()) return {
			ok: false,
			code: "UNAUTHORIZED",
			message: "The account changed before signing. Submit the action again."
		};
		const hash = await ports.wallet.writeContract({
			address: contractAddress,
			abi,
			functionName,
			args,
			account: ports.account,
			chain: client.chain,
			value: price
		});
		const sent = await client.getTransaction({ hash });
		if (ports.storage) saveOperation(ports.storage, {
			id: hash,
			kind: action,
			chainId: Number(client.chain?.id ?? ports.walletChainId ?? 0),
			account: ports.account,
			contractAddress,
			deploymentId: ports.deploymentId ?? ports.deployment.environment,
			passId: "etherpass-founders",
			hash,
			submittedAt: Date.now(),
			phase: "pending-confirmation"
		});
		const settled = await settleReceipt(client, hash, {
			from: sent.from,
			to: sent.to ?? contractAddress,
			input: sent.input,
			value: sent.value,
			nonce: sent.nonce
		});
		if (ports.storage) saveOperation(ports.storage, {
			id: hash,
			kind: action,
			chainId: Number(client.chain?.id ?? ports.walletChainId ?? 0),
			account: ports.account,
			contractAddress,
			deploymentId: ports.deploymentId ?? ports.deployment.environment,
			passId: "etherpass-founders",
			hash,
			submittedAt: Date.now(),
			phase: settled.ok ? "confirmed" : settled.phase
		});
		if (!settled.ok) return {
			ok: false,
			code: settled.phase === "cancelled" ? "REJECTED" : "FAILED",
			message: settled.message,
			data: { operationId: settled.hash }
		};
		return {
			ok: true,
			data: { operationId: settled.hash }
		};
	} catch (error) {
		const translated = translateChainError(error);
		return {
			ok: false,
			code: translated.code === "REJECTED" ? "REJECTED" : "FAILED",
			message: translated.message
		};
	}
}
async function setPassPrice(ports, priceWei) {
	if (!ports.account || !ports.deployment.registry.address) return {
		ok: false,
		code: "NOT_CONFIGURED",
		message: "Price changes are not available."
	};
	return send(ports, "price", ports.account, "etherpass-founders", ports.deployment.registry.address, "setPrice", [CANONICAL.foundersPassId, priceWei], false);
}
async function setPassSale(ports, enabled) {
	if (!ports.account || !ports.deployment.registry.address) return {
		ok: false,
		code: "NOT_CONFIGURED",
		message: "Sale changes are not available."
	};
	return send(ports, "sale", ports.account, "etherpass-founders", ports.deployment.registry.address, "setSaleEnabled", [CANONICAL.foundersPassId, enabled], false);
}
async function previewOriginCall(ports, functionName, args, value) {
	if (!ports.account || !ports.deployment.registry.address) throw new ChainReadError("Connect a wallet before reviewing this action.");
	const address = ports.deployment.registry.address;
	await ports.origin.simulateContract({
		address,
		abi: registry,
		functionName,
		args,
		account: ports.account,
		value
	});
	const gas = await ports.origin.estimateContractGas({
		address,
		abi: registry,
		functionName,
		args,
		account: ports.account,
		value
	});
	return {
		gas,
		feeWei: gas * await ports.origin.getGasPrice(),
		value
	};
}
async function withdrawProceeds(ports, amount) {
	if (!ports.account || !ports.deployment.registry.address) return {
		ok: false,
		code: "NOT_CONFIGURED",
		message: "Issuer withdrawal is not available."
	};
	return send(ports, "withdraw", ports.account, "etherpass-founders", ports.deployment.registry.address, "withdraw", [amount], false);
}
async function readProceeds(ports, issuer) {
	if (!ports.deployment.registry.address) throw new ChainReadError("Membership registry is not deployed.");
	return ports.origin.readContract({
		address: ports.deployment.registry.address,
		abi: registry,
		functionName: "proceedsOf",
		args: [issuer]
	});
}
async function reconcilePending(ports) {
	if (!ports.storage || !ports.account) return;
	const deploymentId = ports.deploymentId ?? ports.deployment.environment;
	const pending = loadOperations(ports.storage, ports.account, deploymentId).filter((item) => item.phase === "pending-confirmation" || item.phase === "confirmation-delayed" || item.phase === "result-unknown");
	for (const item of pending) {
		const client = item.chainId === ports.destination.chain?.id ? ports.destination : ports.origin;
		try {
			const receipt = await client.getTransactionReceipt({ hash: item.hash });
			saveOperation(ports.storage, {
				...item,
				phase: receipt.status === "success" ? "confirmed" : "reverted"
			});
		} catch {}
	}
}
async function getResourceBalance(ports, member) {
	if (!ports.deployment.arcade.address) throw new ChainReadError("Relay Arcade is not deployed.");
	return ports.destination.readContract({
		address: ports.deployment.arcade.address,
		abi: arcade,
		functionName: "getResourceBalance",
		args: [member]
	});
}
/** Simulation only. Does not submit generatePremium. */
async function previewPremium(ports) {
	if (!ports.account || !ports.deployment.arcade.address || !ports.deployment.controller.address) throw new ChainReadError("Connect the member wallet before reviewing premium generation.");
	const member = ports.account;
	const arcadeAddress = ports.deployment.arcade.address;
	if (await ports.destination.readContract({
		address: ports.deployment.controller.address,
		abi: controller,
		functionName: "hasAccess",
		args: [
			member,
			CANONICAL.foundersPassId,
			CANONICAL.permissionId
		]
	}) !== true) throw new ChainReadError("Destination access is not active. Premium was not prepared.");
	const before = await ports.destination.readContract({
		address: arcadeAddress,
		abi: arcade,
		functionName: "getResourceBalance",
		args: [member]
	});
	const amount = await ports.destination.readContract({
		address: arcadeAddress,
		abi: arcade,
		functionName: "PREMIUM_AMOUNT"
	});
	await ports.destination.simulateContract({
		address: arcadeAddress,
		abi: arcade,
		functionName: "generatePremium",
		account: member
	});
	const gas = await ports.destination.estimateContractGas({
		address: arcadeAddress,
		abi: arcade,
		functionName: "generatePremium",
		account: member
	});
	const gasPrice = await ports.destination.getGasPrice();
	const walletWei = await ports.destination.getBalance({ address: member });
	return {
		access: true,
		before,
		amount,
		gas,
		gasPrice,
		feeWei: gas * gasPrice,
		walletWei,
		expectedAfter: before + amount
	};
}
/** Simulation only. Standard generation does not check a membership. */
async function previewStandard(ports) {
	if (!ports.account || !ports.deployment.arcade.address) throw new ChainReadError("Connect a wallet before reviewing standard generation.");
	const member = ports.account;
	const arcadeAddress = ports.deployment.arcade.address;
	const before = await ports.destination.readContract({
		address: arcadeAddress,
		abi: arcade,
		functionName: "getResourceBalance",
		args: [member]
	});
	const amount = await ports.destination.readContract({
		address: arcadeAddress,
		abi: arcade,
		functionName: "STANDARD_AMOUNT"
	});
	await ports.destination.simulateContract({
		address: arcadeAddress,
		abi: arcade,
		functionName: "generateStandard",
		account: member
	});
	const gas = await ports.destination.estimateContractGas({
		address: arcadeAddress,
		abi: arcade,
		functionName: "generateStandard",
		account: member
	});
	const gasPrice = await ports.destination.getGasPrice();
	const walletWei = await ports.destination.getBalance({ address: member });
	return {
		access: true,
		before,
		amount,
		gas,
		gasPrice,
		feeWei: gas * gasPrice,
		walletWei,
		expectedAfter: before + amount
	};
}
async function previewWithdraw(ports) {
	if (!ports.account || !ports.deployment.registry.address) throw new ChainReadError("Connect the issuer wallet before reviewing a withdrawal.");
	const amount = await readProceeds(ports, ports.account);
	if (amount === 0n) throw new ChainReadError("This wallet has no issuer proceeds.");
	await ports.origin.simulateContract({
		address: ports.deployment.registry.address,
		abi: registry,
		functionName: "withdraw",
		args: [amount],
		account: ports.account
	});
	const gas = await ports.origin.estimateContractGas({
		address: ports.deployment.registry.address,
		abi: registry,
		functionName: "withdraw",
		args: [amount],
		account: ports.account
	});
	return {
		amount,
		gas,
		feeWei: gas * await ports.origin.getGasPrice()
	};
}
function browserStorage() {
	if (typeof localStorage === "undefined") return void 0;
	return localStorage;
}
function useLocalService() {
	const runtime = readLocalRuntime();
	const account = useConnection();
	const wallet = useWalletClient();
	const addressRef = (0, import_react.useRef)(null);
	addressRef.current = account.address ?? null;
	const address = addressRef.current;
	const bundle = (0, import_react.useMemo)(() => {
		if (!runtime || !address) return null;
		const origin = createPublicClient({
			chain: baseSepolia,
			transport: http(runtime.rpc, { timeout: 8e3 })
		});
		const destination = createPublicClient({
			chain: sepolia,
			transport: http(runtime.destinationRpc, { timeout: 8e3 })
		});
		const ports = {
			deployment: runtime.deployment,
			account: address,
			walletChainId: account.chainId ?? null,
			origin,
			destination,
			wallet: wallet.data,
			localAnvil: true,
			confirmAccount: () => addressRef.current,
			storage: browserStorage(),
			deploymentId: "local-anvil"
		};
		return {
			service: createLiveService(ports),
			ports
		};
	}, [
		runtime,
		address,
		account.chainId,
		wallet.data
	]);
	(0, import_react.useEffect)(() => {
		if (!bundle) return;
		reconcilePending(bundle.ports);
	}, [bundle]);
	return {
		runtime,
		service: bundle?.service ?? null,
		ports: bundle?.ports ?? null,
		address,
		chainId: account.chainId ?? null
	};
}
function usePublicService() {
	const runtime = readLocalRuntime();
	const account = useConnection();
	const wallet = useWalletClient();
	const addressRef = (0, import_react.useRef)(null);
	const address = account.address ?? null;
	addressRef.current = address;
	const configured = !runtime && Boolean(publicDeployment.registry.address && publicDeployment.arcade.address && publicDeployment.controller.address);
	const bundle = (0, import_react.useMemo)(() => {
		if (!configured) return null;
		const clients = publicClients();
		const ports = {
			deployment: publicDeployment,
			account: address,
			walletChainId: account.chainId ?? null,
			origin: clients.origin,
			destination: clients.destination,
			wallet: wallet.data,
			localAnvil: false,
			confirmAccount: () => addressRef.current,
			storage: browserStorage(),
			deploymentId: "public-testnet"
		};
		return {
			service: createLiveService(ports),
			ports
		};
	}, [
		configured,
		address,
		account.chainId,
		wallet.data
	]);
	(0, import_react.useEffect)(() => {
		if (!bundle) return;
		reconcilePending(bundle.ports);
	}, [bundle]);
	return {
		configured,
		service: bundle?.service ?? null,
		ports: bundle?.ports ?? null,
		address,
		chainId: account.chainId ?? null
	};
}
//#endregion
export { previewWithdraw as a, readProceeds as c, useLocalService as d, usePublicService as f, previewStandard as i, setPassPrice as l, previewOriginCall as n, publicOperationEnabled as o, withdrawProceeds as p, previewPremium as r, readLocalRuntime as s, getResourceBalance as t, setPassSale as u };
