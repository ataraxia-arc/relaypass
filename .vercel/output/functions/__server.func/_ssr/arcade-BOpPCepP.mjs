import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { t as sepolia } from "../_libs/viem.mjs";
import { n as useSwitchChain } from "../_libs/wagmi.mjs";
import { i as formatEth, l as useActor } from "./use-app-BgvIuFA4.mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as Notice, t as Button } from "./ui-_aCy4ZcR.mjs";
import { o as publicDeployment } from "./deployment-B-Is2oqd.mjs";
import { d as useLocalService, f as usePublicService, i as previewStandard, r as previewPremium, s as readLocalRuntime, t as getResourceBalance } from "./use-local-service-C26IKchl.mjs";
import { n as Page, t as CodeBlock } from "./product-DZEYUDKu.mjs";
import { n as SOLIDITY_EXAMPLE } from "./integration-examples-DGYm0RWd.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/arcade-BOpPCepP.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ArcadePage() {
	const actor = useActor();
	const local = useLocalService();
	const pub = usePublicService();
	const chainSwitch = useSwitchChain();
	const busy = (0, import_react.useRef)(false);
	const [chainBalance, setChainBalance] = (0, import_react.useState)(null);
	const [access, setAccess] = (0, import_react.useState)(null);
	const [accessLabel, setAccessLabel] = (0, import_react.useState)("Connect a wallet to read destination access.");
	const [standardQuote, setStandardQuote] = (0, import_react.useState)(null);
	const [premiumQuote, setPremiumQuote] = (0, import_react.useState)(null);
	const [liveNote, setLiveNote] = (0, import_react.useState)(null);
	const [message, setMessage] = (0, import_react.useState)("Standard generation is open. Premium generation asks AccessController.");
	const refresh = () => {
		if (!pub.ports || !pub.address || !pub.service) return;
		getResourceBalance(pub.ports, pub.address).then((balance) => setChainBalance(balance.toString())).catch(() => setChainBalance(null));
		pub.service.hasAccess(pub.address, "etherpass-founders", "resource-generation").then((allowed) => {
			setAccess(allowed);
			setAccessLabel(allowed ? "Destination access is active for this wallet." : "Destination access is not active for this wallet.");
		}).catch(() => {
			setAccess(null);
			setAccessLabel("Destination access could not be read.");
		});
	};
	(0, import_react.useEffect)(() => {
		refresh();
	}, [
		pub.ports,
		pub.address,
		pub.service
	]);
	const runLive = (mode) => {
		if (!local.service || !local.address) return;
		if (local.chainId !== sepolia.id) {
			setMessage("Switch the wallet to Ethereum Sepolia before generating crystals.");
			return;
		}
		local.service.generateResources(local.address, mode).then((result) => {
			setMessage(result.ok ? `On-chain balance ${result.data?.balance}.` : result.message ?? "Generation was not confirmed.");
			if (result.ok && result.data) setChainBalance(String(result.data.balance));
		});
	};
	if (readLocalRuntime()) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Relay Arcade",
		lede: "Local integration. These balances come from the destination contract.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-secondary",
				role: "status",
				children: message
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 font-display text-6xl",
				"data-testid": "crystal-balance",
				children: chainBalance ?? "—"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex flex-wrap gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "line",
					"data-testid": "generate-standard",
					onClick: () => runLive("standard"),
					children: ["Generate ", 10]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "mint",
					"data-testid": "generate-premium",
					onClick: () => runLive("premium"),
					children: ["Premium ", 50]
				})]
			})
		]
	});
	if (!pub.configured) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Relay Arcade",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "Relay Arcade is not configured.",
			children: "The destination contract address is unset, so this page will not invent a balance."
		})
	});
	const approve = (mode) => {
		if (busy.current || !pub.service || !pub.address) return;
		if (pub.chainId !== sepolia.id) {
			setLiveNote("Switch to Ethereum Sepolia before signing.");
			return;
		}
		if (mode === "premium" && access !== true) {
			setLiveNote("Premium generation was not submitted. Destination access is not active.");
			return;
		}
		busy.current = true;
		setLiveNote(mode === "premium" ? "Waiting for wallet approval of generatePremium." : "Waiting for wallet approval of generateStandard.");
		pub.service.generateResources(pub.address, mode).then((result) => {
			busy.current = false;
			if (!result.ok) {
				setLiveNote(result.message ?? "The transaction was not confirmed.");
				return;
			}
			if (result.data) setChainBalance(String(result.data.balance));
			setLiveNote("Confirmed. The balance was read back from EtherArcade.");
			setStandardQuote(null);
			setPremiumQuote(null);
			refresh();
		});
	};
	const review = (mode) => {
		if (!pub.ports) return;
		if (mode === "premium" && access !== true) {
			setPremiumQuote(null);
			setLiveNote("This wallet is not entitled. Premium was not simulated.");
			return;
		}
		(mode === "premium" ? previewPremium(pub.ports) : previewStandard(pub.ports)).then((next) => {
			if (mode === "premium") setPremiumQuote(next);
			else setStandardQuote(next);
			setLiveNote("Simulation succeeded. Nothing is submitted until you approve it in the wallet.");
		}).catch((error) => {
			if (mode === "premium") setPremiumQuote(null);
			else setStandardQuote(null);
			setLiveNote(error instanceof Error ? error.message : "The transaction could not be simulated.");
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Relay Arcade",
		lede: "A reference integration. Premium generation is enforced by AccessController. The deployed contract is EtherArcade.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				!actor.address ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
					title: "Premium generation is unavailable for this account.",
					children: "Connect a wallet to read a balance or sign a generation. No crystal count is shown before that read."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-6xl",
						"data-testid": "crystal-balance",
						children: chainBalance ?? "Reading"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-secondary",
						"data-testid": "premium-access",
						children: accessLabel
					}),
					pub.chainId !== sepolia.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "line",
						className: "mt-6",
						disabled: chainSwitch.isPending,
						onClick: () => {
							chainSwitch.switchChainAsync({ chainId: sepolia.id }).catch(() => setLiveNote("Ethereum Sepolia could not be selected."));
						},
						children: "Switch to Ethereum Sepolia"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 flex flex-wrap gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							"data-testid": "review-standard",
							onClick: () => review("standard"),
							children: "Review standard generation"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							"data-testid": "review-premium",
							disabled: access !== true,
							onClick: () => review("premium"),
							children: "Review premium generation"
						})]
					}),
					standardQuote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Review, {
						title: "Standard",
						quote: standardQuote,
						testId: "standard-review",
						onApprove: () => approve("standard"),
						approveId: "approve-standard"
					}) : null,
					premiumQuote && access ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Review, {
						title: "Premium",
						quote: premiumQuote,
						testId: "premium-review",
						onApprove: () => approve("premium"),
						approveId: "approve-premium"
					}) : null
				] }),
				liveNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					role: "status",
					children: liveNote
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 text-sm text-secondary",
					children: [
						"Contract ",
						publicDeployment.arcade.address,
						". Standard adds ",
						10,
						". Premium adds ",
						50,
						" and reverts without access."
					]
				})
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeBlock, {
					label: "The contract checks the caller",
					code: SOLIDITY_EXAMPLE
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/docs/$slug",
					params: { slug: "reference-app" },
					className: "mt-4 inline-block text-sm text-porcelain",
					children: "How this application uses access"
				})]
			})]
		})
	});
}
function Review({ title, quote, testId, onApprove, approveId }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
			className: "grid gap-2 text-sm",
			"data-testid": testId,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "text-secondary",
					children: title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [quote.amount.toString(), " crystals"] })] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "text-secondary",
					children: "Estimated fee"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
					formatEth(quote.feeWei),
					" ETH · gas ",
					quote.gas.toString()
				] })] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "text-secondary",
					children: "Balance"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
					quote.before.toString(),
					" crystals, then ",
					quote.expectedAfter.toString(),
					" if this call succeeds"
				] })] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "text-secondary",
					children: "Wallet after fee"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [formatEth(quote.walletWei - quote.feeWei), " ETH if nothing else moves"] })] })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "mint",
			className: "mt-4",
			"data-testid": approveId,
			onClick: onApprove,
			children: [
				"Approve ",
				title.toLowerCase(),
				" generation"
			]
		})]
	});
}
var SplitComponent = ArcadePage;
//#endregion
export { SplitComponent as component };
