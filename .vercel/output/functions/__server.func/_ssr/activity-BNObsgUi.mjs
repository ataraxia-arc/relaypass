import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { n as parseAbiItem } from "../_libs/abitype.mjs";
import { a as http, o as createPublicClient, r as baseSepolia, t as sepolia } from "../_libs/viem.mjs";
import { l as useActor } from "./use-app-CQ4wAWfr.mjs";
import { o as publicDeployment } from "./deployment-D-TKFthr.mjs";
import { t as loadOperations } from "./transactions-DIB3bkKu.mjs";
import { n as Page } from "./product-v0TQEw-M.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/activity-BNObsgUi.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var membershipEvent = parseAbiItem("event MembershipUpdated(address indexed member, uint256 indexed passId, uint256 expiresAt, bool active, uint256 version)");
var entitlementEvent = parseAbiItem("event EntitlementUpdated(address indexed member, uint256 indexed passId, bytes32 indexed permissionId, uint256 expiresAt, bool active, uint256 version)");
var resourceEvent = parseAbiItem("event ResourcesGenerated(address indexed member, uint256 amount, bool premium)");
var callbackEvent = parseAbiItem("event MembershipCallbackRequested(bytes32 indexed originLogId, address indexed member, uint256 indexed passId, uint256 version, bool active, uint256 expiresAt)");
function ActivityPage() {
	const actor = useActor();
	const [rows, setRows] = (0, import_react.useState)([]);
	const [note, setNote] = (0, import_react.useState)("Connect a wallet to read its activity.");
	(0, import_react.useEffect)(() => {
		if (!actor.address || !publicDeployment.registry.address) return;
		let cancelled = false;
		const localRows = (typeof localStorage === "undefined" ? [] : loadOperations({
			getItem: (key) => localStorage.getItem(key),
			setItem: () => void 0
		}, actor.address, "public-testnet")).map((item) => ({
			id: item.hash,
			title: item.kind,
			detail: `${item.phase} on chain ${item.chainId}`,
			href: item.chainId === 11155111 ? `https://sepolia.etherscan.io/tx/${item.hash}` : item.chainId === 84532 ? `https://sepolia.basescan.org/tx/${item.hash}` : null
		}));
		setRows(localRows);
		setNote("Reading bounded event ranges for this wallet.");
		const member = actor.address;
		const origin = createPublicClient({
			chain: baseSepolia,
			transport: http("https://sepolia.base.org")
		});
		const destination = createPublicClient({
			chain: sepolia,
			transport: http("https://ethereum-sepolia-rpc.publicnode.com")
		});
		const lasna = createPublicClient({ transport: http("https://lasna-rpc.rnk.dev/") });
		const limits = [];
		Promise.allSettled([
			publicDeployment.registry.address ? origin.getLogs({
				address: publicDeployment.registry.address,
				event: membershipEvent,
				args: { member },
				fromBlock: 67565766n,
				toBlock: "latest"
			}) : Promise.resolve([]),
			publicDeployment.controller.address ? destination.getLogs({
				address: publicDeployment.controller.address,
				event: entitlementEvent,
				args: { member },
				fromBlock: 9000000n,
				toBlock: "latest"
			}) : Promise.resolve([]),
			publicDeployment.arcade.address ? destination.getLogs({
				address: publicDeployment.arcade.address,
				event: resourceEvent,
				args: { member },
				fromBlock: 9000000n,
				toBlock: "latest"
			}) : Promise.resolve([]),
			publicDeployment.coordinator.address ? lasna.getLogs({
				address: publicDeployment.coordinator.address,
				event: callbackEvent,
				args: { member },
				fromBlock: 9800000n,
				toBlock: "latest"
			}) : Promise.resolve([])
		]).then((results) => {
			if (cancelled) return;
			const chainRows = [];
			const [originLogs, destinationLogs, arcadeLogs, reactiveLogs] = results;
			if (originLogs.status === "fulfilled") for (const log of originLogs.value) chainRows.push({
				id: `${log.transactionHash}-${log.logIndex}`,
				title: log.args.active ? "Origin membership updated" : "Origin membership inactive",
				detail: `Version ${log.args.version?.toString() ?? "unknown"} · Base Sepolia block ${log.blockNumber?.toString() ?? "unknown"}`,
				href: `https://sepolia.basescan.org/tx/${log.transactionHash}`
			});
			else limits.push("origin logs");
			if (destinationLogs.status === "fulfilled") for (const log of destinationLogs.value) chainRows.push({
				id: `dest-${log.transactionHash}-${log.logIndex}`,
				title: log.args.active ? "Destination entitlement updated" : "Destination entitlement inactive",
				detail: `Version ${log.args.version?.toString() ?? "unknown"} · Ethereum Sepolia`,
				href: `https://sepolia.etherscan.io/tx/${log.transactionHash}`
			});
			else limits.push("destination entitlement logs");
			if (arcadeLogs.status === "fulfilled") for (const log of arcadeLogs.value) chainRows.push({
				id: `arcade-${log.transactionHash}-${log.logIndex}`,
				title: log.args.premium ? "Premium generation" : "Standard generation",
				detail: `${log.args.amount?.toString() ?? "unknown"} crystals · Ethereum Sepolia`,
				href: `https://sepolia.etherscan.io/tx/${log.transactionHash}`
			});
			else limits.push("arcade logs");
			if (reactiveLogs.status === "fulfilled") for (const log of reactiveLogs.value) chainRows.push({
				id: `reactive-${log.transactionHash}-${log.logIndex}`,
				title: "Reactive callback requested",
				detail: `Version ${log.args.version?.toString() ?? "unknown"} · Lasna`,
				href: log.transactionHash ? `https://lasna.reactscan.net/tx/${log.transactionHash}` : null
			});
			else limits.push("Reactive execution logs");
			setRows([...chainRows, ...localRows]);
			setNote(limits.length > 0 ? `Some histories were unavailable: ${limits.join(", ")}. Shown rows are the logs that returned. Nothing was invented.` : "Shown rows are origin updates, destination entitlements, arcade generation, and Reactive callback requests for this wallet.");
		});
		return () => {
			cancelled = true;
		};
	}, [actor.address]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Activity",
		lede: note,
		children: !actor.address ? null : rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-secondary",
			children: "No activity yet for this account."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "divide-y divide-line",
			children: rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex flex-wrap items-baseline justify-between gap-3 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: row.title }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-secondary",
					children: row.detail
				})] }), row.href ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					className: "text-sm text-porcelain",
					href: row.href,
					target: "_blank",
					rel: "noreferrer",
					children: "Explorer"
				}) : null]
			}, row.id))
		})
	});
}
var SplitComponent = ActivityPage;
//#endregion
export { SplitComponent as component };
