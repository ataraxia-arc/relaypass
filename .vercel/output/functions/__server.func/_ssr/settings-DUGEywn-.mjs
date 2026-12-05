import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { r as baseSepolia, t as sepolia } from "../_libs/viem.mjs";
import { a as useConnection, n as useSwitchChain, o as useBlockNumber, r as useDisconnect } from "../_libs/wagmi.mjs";
import { r as Notice, t as Button } from "./ui-_aCy4ZcR.mjs";
import { i as explorerAddress, o as publicDeployment } from "./deployment-B-Is2oqd.mjs";
import { n as Page } from "./product-DZEYUDKu.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/settings-DUGEywn-.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SettingsPage() {
	const account = useConnection();
	const { disconnect } = useDisconnect();
	const { switchChainAsync, isPending } = useSwitchChain();
	const block = useBlockNumber({
		chainId: baseSepolia.id,
		query: { retry: 1 }
	});
	const [reduce, setReduce] = (0, import_react.useState)(false);
	const [note, setNote] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setReduce(window.localStorage.getItem("etherpass-motion") === "reduce");
	}, []);
	const registry = publicDeployment.registry.address ? explorerAddress(baseSepolia.id, publicDeployment.registry.address) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Settings",
		lede: "Wallet, network, and display preferences stored on this device. Membership state stays on-chain.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid max-w-xl gap-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Notice, {
					title: "Connected account",
					children: [account.address ? account.address : "No wallet is connected.", " Changing wallets changes the memberships you see. It does not transfer them."]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [
						account.address ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							onClick: () => disconnect(),
							children: "Disconnect"
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							disabled: isPending,
							onClick: () => void switchChainAsync({ chainId: baseSepolia.id }).catch(() => setNote("Base Sepolia could not be selected.")),
							children: "Base Sepolia"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							disabled: isPending,
							onClick: () => void switchChainAsync({ chainId: sepolia.id }).catch(() => setNote("Ethereum Sepolia could not be selected.")),
							children: "Ethereum Sepolia"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							onClick: () => {
								const next = !reduce;
								setReduce(next);
								window.localStorage.setItem("etherpass-motion", next ? "reduce" : "full");
								window.dispatchEvent(new Event("etherpass-motion"));
							},
							children: reduce ? "Motion reduced" : "Reduce motion"
						})
					]
				}),
				registry ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					className: "text-sm text-porcelain",
					href: registry,
					target: "_blank",
					rel: "noreferrer",
					children: "Registry on BaseScan"
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
					title: "Base Sepolia",
					children: block.data !== void 0 ? `Latest block ${block.data.toString()}.` : block.isError ? "The network did not respond." : "Checking the network."
				}),
				note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-secondary",
					role: "status",
					children: note
				}) : null
			]
		})
	});
}
var SplitComponent = SettingsPage;
//#endregion
export { SplitComponent as component };
