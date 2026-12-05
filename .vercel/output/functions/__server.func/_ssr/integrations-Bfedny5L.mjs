import { _ as require_jsx_runtime } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { i as base, n as mainnet, r as baseSepolia, t as sepolia } from "../_libs/viem.mjs";
import { n as useSwitchChain } from "../_libs/wagmi.mjs";
import { t as Button } from "./ui-_aCy4ZcR.mjs";
import { n as Page } from "./product-v0TQEw-M.mjs";
import { t as BrandLogo } from "./logos-C7rwixfH.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/integrations-Bfedny5L.js
var import_jsx_runtime = require_jsx_runtime();
var NETWORKS = [
	{
		name: "Ethereum",
		chainId: 1,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: "https://etherscan.io",
		walletConfigured: true
	},
	{
		name: "Base",
		chainId: 8453,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: "https://basescan.org",
		walletConfigured: true
	},
	{
		name: "Arbitrum",
		chainId: 42161,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: "https://arbiscan.io",
		walletConfigured: false
	},
	{
		name: "Avalanche",
		chainId: 43114,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: "https://snowtrace.io",
		walletConfigured: false
	},
	{
		name: "BNB Chain",
		chainId: 56,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: "https://bscscan.com",
		walletConfigured: false
	},
	{
		name: "HyperEVM",
		chainId: 999,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: null,
		walletConfigured: false
	},
	{
		name: "Reactive",
		chainId: 1597,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: null,
		walletConfigured: false
	},
	{
		name: "Robinhood Chain",
		chainId: 4663,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: null,
		walletConfigured: false
	},
	{
		name: "Unichain",
		chainId: 130,
		environment: "mainnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: "https://uniscan.xyz",
		walletConfigured: false
	},
	{
		name: "Base Sepolia",
		chainId: 84532,
		environment: "testnet",
		reactive: true,
		etherpass: "deployed",
		role: "Origin",
		explorer: "https://sepolia.basescan.org",
		walletConfigured: true
	},
	{
		name: "Reactive Lasna",
		chainId: 5318007,
		environment: "testnet",
		reactive: true,
		etherpass: "deployed",
		role: "Coordination",
		explorer: "https://lasna.reactscan.net",
		walletConfigured: true
	},
	{
		name: "Ethereum Sepolia",
		chainId: 11155111,
		environment: "testnet",
		reactive: true,
		etherpass: "deployed",
		role: "Destination",
		explorer: "https://sepolia.etherscan.io",
		walletConfigured: true
	},
	{
		name: "Unichain Sepolia",
		chainId: 1301,
		environment: "testnet",
		reactive: true,
		etherpass: "not-deployed",
		role: null,
		explorer: null,
		walletConfigured: false
	}
];
var WALLETS = [
	{
		name: "MetaMask",
		logo: "metamask",
		state: "Available when injected",
		detail: "Discovered through EIP-6963. Connected only after the wallet approves.",
		href: "https://metamask.io/download/"
	},
	{
		name: "Rabby",
		logo: "rabby",
		state: "Available when injected",
		detail: "Shown when the browser announces it. Not treated as connected until selected.",
		href: "https://rabby.io/"
	},
	{
		name: "Coinbase Wallet",
		logo: "coinbase",
		state: "Available when injected",
		detail: "Uses the same discovery path. A separate Coinbase SDK is not bundled.",
		href: "https://www.coinbase.com/wallet"
	},
	{
		name: "Rainbow",
		logo: "rainbow",
		state: "Available when injected",
		detail: "Shown when the extension announces itself.",
		href: "https://rainbow.me/"
	},
	{
		name: "Trust Wallet",
		logo: "trust",
		state: "Available when injected",
		detail: "Open EtherPass in the wallet browser. There is no unverified deep link.",
		href: "https://trustwallet.com/"
	},
	{
		name: "WalletConnect",
		logo: "walletconnect",
		state: "Configuration required",
		detail: "A WalletConnect project ID is not configured, so the connector is not advertised as ready.",
		href: "https://walletconnect.com/"
	}
];
var DEPLOYED = [
	{
		name: "Base",
		logo: "base",
		role: "Origin",
		chain: "Base Sepolia",
		note: "MembershipRegistry records ownership."
	},
	{
		name: "Reactive",
		logo: "reactive",
		role: "Coordination",
		chain: "Reactive Lasna",
		note: "Omni is intended to carry the membership event."
	},
	{
		name: "Ethereum",
		logo: "ethereum",
		role: "Destination",
		chain: "Ethereum Sepolia",
		note: "AccessController and Ether Arcade enforce permission."
	}
];
function switchTarget(chainId) {
	if (chainId === mainnet.id || chainId === base.id || chainId === baseSepolia.id || chainId === sepolia.id) return chainId;
	return null;
}
function IntegrationsPage() {
	const { switchChainAsync, isPending } = useSwitchChain();
	const deployed = NETWORKS.filter((network) => network.etherpass === "deployed");
	const broader = NETWORKS.filter((network) => network.etherpass !== "deployed");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Integrations",
		lede: "The wallets, networks, and identity tools EtherPass can actually use. A logo is not a partnership.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-2xl",
				children: "Working route"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid gap-4 lg:grid-cols-3",
				children: DEPLOYED.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "stage-panel p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
							name: item.logo,
							label: item.name,
							className: "size-10"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "mt-4 font-display text-2xl",
							children: item.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-sm text-mint",
							children: [
								item.role,
								" · ",
								item.chain
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm text-secondary",
							children: item.note
						})
					]
				}, item.name))
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-12",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "Wallets"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3",
					children: WALLETS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "stage-panel flex flex-col p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
									name: item.logo,
									label: item.name,
									className: "size-10"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-display text-xl",
									children: item.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-secondary",
									children: item.state
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 flex-1 text-sm text-secondary",
								children: item.detail
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								className: "mt-4 text-sm text-porcelain",
								href: item.href,
								target: "_blank",
								rel: "noreferrer",
								children: "Official site"
							})
						]
					}, item.name))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-12",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "Deployed networks"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-4 grid gap-3",
					children: deployed.map((network) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "stage-panel flex flex-wrap items-center justify-between gap-3 p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-porcelain",
							children: network.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-secondary",
							children: [
								network.role,
								" · ",
								network.environment
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [switchTarget(network.chainId) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								disabled: isPending,
								onClick: () => {
									const chainId = switchTarget(network.chainId);
									if (chainId) switchChainAsync({ chainId }).catch(() => void 0);
								},
								children: "Switch"
							}) : null, network.explorer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								className: "inline-flex h-11 items-center text-sm text-porcelain",
								href: network.explorer,
								target: "_blank",
								rel: "noreferrer",
								children: "Explorer"
							}) : null]
						})]
					}, network.chainId))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
				className: "mt-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", {
						className: "cursor-pointer text-sm text-secondary",
						children: "Broader network compatibility"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 max-w-2xl text-sm text-secondary",
						children: "Reactive lists additional chains. EtherPass is not deployed there. These rows are compatibility context, not live membership environments."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-4 divide-y divide-line",
						children: broader.map((network) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex flex-wrap items-center justify-between gap-2 py-3 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: network.name }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-secondary",
									children: [
										"Not deployed · ",
										network.environment,
										" · not an EtherPass deployment"
									]
								}),
								network.explorer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									className: "text-porcelain",
									href: network.explorer,
									target: "_blank",
									rel: "noreferrer",
									children: "Explorer"
								}) : null
							]
						}, network.chainId))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-12 grid gap-4 md:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "stage-panel p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
							name: "ens",
							label: "ENS",
							className: "size-10"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mt-4 font-display text-2xl",
							children: "ENS"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-secondary",
							children: "Names resolve on Ethereum mainnet and appear only when the name points back to the same address. A name is not access."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "stage-panel p-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-2xl",
						children: "Applications"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-secondary",
						children: "Ether Arcade is the only connected application. Other categories are integration targets, not live products. Safe-specific flows are not implemented."
					})]
				})]
			})
		]
	});
}
var SplitComponent = IntegrationsPage;
//#endregion
export { SplitComponent as component };
