import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { a as http, n as mainnet, o as createPublicClient, r as baseSepolia, t as sepolia } from "../_libs/viem.mjs";
import { a as useConnection, i as useConnect, n as useSwitchChain, r as useDisconnect, s as useBalance } from "../_libs/wagmi.mjs";
import { i as formatEth, s as shortAddress, u as useDemoClock } from "./use-app-CQ4wAWfr.mjs";
import { b as Link, g as Outlet, p as useRouterState } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Wordmark } from "./mark-Bp9pnUVD.mjs";
import { a as DialogOverlay, c as DialogTrigger, o as DialogPortal, r as DialogContent, s as DialogTitle, t as Dialog } from "../_libs/@radix-ui/react-dialog+[...].mjs";
import { t as Button } from "./ui-_aCy4ZcR.mjs";
import { a as ScrollText, c as Fingerprint, i as Ticket, l as BookOpen, n as Waypoints, o as Menu, s as LayoutDashboard, t as X } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/chrome-AFKSBoYy.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var mainnetClient = createPublicClient({
	chain: mainnet,
	transport: http("https://ethereum-rpc.publicnode.com")
});
/** Reverse name, accepted only when forward resolution returns the same address. */
async function resolveEnsName(address) {
	const name = await mainnetClient.getEnsName({ address });
	if (!name) return null;
	if ((await mainnetClient.getEnsAddress({ name }))?.toLowerCase() !== address.toLowerCase()) return null;
	return name;
}
function safeIcon(icon) {
	if (!icon) return null;
	if (icon.startsWith("data:image/") || icon.startsWith("https://")) return icon;
	return null;
}
function WalletMenu() {
	const account = useConnection();
	const { connect, connectors, isPending, error: connectError } = useConnect();
	const { disconnect } = useDisconnect();
	const { switchChainAsync, isPending: switching } = useSwitchChain();
	const balanceChain = account.chainId === sepolia.id ? sepolia.id : baseSepolia.id;
	const balance = useBalance({
		address: account.address,
		chainId: balanceChain,
		query: { enabled: Boolean(account.address) }
	});
	const [open, setOpen] = (0, import_react.useState)(false);
	const [ens, setEns] = (0, import_react.useState)(null);
	const [localError, setLocalError] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const network = account.chainId === baseSepolia.id ? "Base Sepolia" : account.chainId === sepolia.id ? "Ethereum Sepolia" : account.address ? "Unsupported network" : null;
	(0, import_react.useEffect)(() => {
		if (!account.address) {
			setEns(null);
			return;
		}
		let cancelled = false;
		resolveEnsName(account.address).then((name) => {
			if (!cancelled) setEns(name);
		}).catch(() => {
			if (!cancelled) setEns(null);
		});
		return () => {
			cancelled = true;
		};
	}, [account.address]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"data-testid": "wallet-menu",
				className: "h-10 rounded-full border border-line px-3 text-sm",
				children: account.address ? shortAddress(account.address) : "Connect wallet"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "fixed inset-0 z-40 bg-obsidian/70" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "fixed top-16 right-4 z-50 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-4",
			"aria-describedby": void 0,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "font-display text-xl",
					children: account.address ? ens ?? "Account" : "Connect"
				}),
				account.address ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 grid gap-3 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "break-all font-mono text-xs",
							children: account.address
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: network }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-secondary",
							children: balance.data ? `${formatEth(balance.data.value)} ${balance.data.symbol}` : "Balance unread"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								onClick: () => {
									navigator.clipboard.writeText(account.address ?? "").then(() => {
										setCopied(true);
										window.setTimeout(() => setCopied(false), 1200);
									});
								},
								children: copied ? "Copied" : "Copy address"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								onClick: () => disconnect(),
								children: "Disconnect"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [account.chainId !== baseSepolia.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								disabled: switching,
								onClick: () => void switchChainAsync({ chainId: baseSepolia.id }).catch((error) => setLocalError(error instanceof Error ? error.message : "rejected")),
								children: "Switch to Base Sepolia"
							}) : null, account.chainId !== sepolia.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								disabled: switching,
								onClick: () => void switchChainAsync({ chainId: sepolia.id }).catch((error) => setLocalError(error instanceof Error ? error.message : "rejected")),
								children: "Switch to Ethereum Sepolia"
							}) : null]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/console/settings",
							className: "text-secondary",
							onClick: () => setOpen(false),
							children: "Display preferences"
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 grid gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-secondary",
							children: "Installed wallets appear through EIP-6963. WalletConnect needs a project ID and is not enabled."
						}),
						connectors.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: "No injected wallet was found. Open this page in the wallet browser on mobile."
						}) : null,
						connectors.map((connector) => {
							const icon = safeIcon(connector.icon);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex min-h-11 items-center gap-3 rounded-md border border-line px-3 text-left text-sm",
								disabled: isPending,
								onClick: () => {
									connect({ connector }, {
										onSuccess: () => setOpen(false),
										onError: (error) => setLocalError(error.message)
									});
								},
								children: [
									icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: icon,
										alt: "",
										className: "size-6"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "grid size-6 place-items-center rounded-sm bg-raised text-xs",
										children: connector.name.slice(0, 1)
									}),
									"Connect ",
									connector.name
								]
							}, connector.uid);
						})
					]
				}),
				connectError || localError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-pink",
					children: localError || connectError?.message
				}) : null
			]
		})] })]
	});
}
var PRIMARY = [
	{
		to: "/console",
		label: "Overview",
		icon: LayoutDashboard
	},
	{
		to: "/console/inspector",
		label: "Access",
		icon: Fingerprint
	},
	{
		to: "/console/memberships",
		label: "Memberships",
		icon: Ticket
	},
	{
		to: "/console/contracts",
		label: "Contracts",
		icon: ScrollText
	}
];
var MORE = [
	{
		to: "/console/activity",
		label: "Activity",
		icon: Waypoints
	},
	{
		to: "/apps/arcade",
		label: "Reference",
		icon: BookOpen
	},
	{
		to: "/docs",
		label: "Docs",
		icon: BookOpen
	}
];
var TITLES = [
	["/apps/arcade", "Ether Arcade"],
	["/examples", "Reference"],
	["/checkout", "Checkout"],
	["/console/memberships", "Memberships"],
	["/console/permissions", "Permissions"],
	["/console/inspector", "Access"],
	["/console/contracts", "Contracts"],
	["/console/activity", "Activity"],
	["/console/settings", "Settings"],
	["/console", "Console"]
];
function isActive(path, to) {
	if (to === "/console") return path === "/console";
	if (to === "/docs") return path === "/docs" || path.startsWith("/docs/");
	return path === to || path.startsWith(`${to}/`);
}
function NavLink({ to, label, icon: Icon, path, onClick, compact = false }) {
	const active = isActive(path, to);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		onClick,
		preload: "intent",
		"aria-current": active ? "page" : void 0,
		"aria-label": label,
		draggable: false,
		title: label,
		className: active ? "nav-link flex min-h-11 items-center gap-3 rounded-xl bg-raised px-3 text-sm text-porcelain" : "nav-link flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-secondary hover:bg-raised/60 hover:text-porcelain",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
			className: "size-4 shrink-0",
			"aria-hidden": "true"
		}), compact ? null : label]
	});
}
function AppShell() {
	useDemoClock();
	const [more, setMore] = (0, import_react.useState)(false);
	const [collapsed, setCollapsed] = (0, import_react.useState)(false);
	const path = useRouterState({ select: (state) => state.location.pathname });
	const title = TITLES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? "EtherPass";
	(0, import_react.useEffect)(() => {
		window.scrollTo(0, 0);
	}, [path]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: collapsed ? "min-h-screen md:grid md:grid-cols-[4.5rem_1fr]" : "min-h-screen md:grid md:grid-cols-[15.5rem_1fr]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "hidden border-r border-line md:flex md:flex-col md:px-3 md:py-5",
				children: [
					collapsed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "mx-auto",
						"aria-label": "etherpass home",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-mint",
							children: "ep."
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "mt-4 hidden size-9 items-center justify-center rounded-lg text-secondary hover:text-porcelain md:flex",
						"aria-label": collapsed ? "Expand sidebar" : "Collapse sidebar",
						onClick: () => setCollapsed((value) => !value),
						children: collapsed ? "»" : "«"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "mt-6 grid gap-1",
						"aria-label": "Console",
						children: PRIMARY.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
							...item,
							path,
							compact: collapsed
						}, item.to))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "mt-4 grid gap-1",
						"aria-label": "More",
						children: MORE.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
							...item,
							path,
							compact: collapsed
						}, item.to))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "page-gutter sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-obsidian/90 backdrop-blur",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, {
							compact: true,
							className: "md:hidden"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "sr-only",
							"data-testid": "workspace-title",
							children: title
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-secondary",
							"data-testid": "network-indicator",
							children: "Testnet"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WalletMenu, {})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
					id: "content",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
				}, path)]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-obsidian/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden",
				"aria-label": "Mobile console",
				children: [PRIMARY.map((item) => {
					const active = isActive(path, item.to);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: item.to,
						"aria-current": active ? "page" : void 0,
						className: active ? "nav-link flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-porcelain" : "nav-link flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-secondary",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, {
							className: "size-4",
							"aria-hidden": "true"
						}), item.label]
					}, item.to);
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "nav-link flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-secondary",
					onClick: () => setMore(true),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
						className: "size-4",
						"aria-hidden": "true"
					}), "More"]
				})]
			}),
			more ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-obsidian/80 md:hidden",
				onClick: () => setMore(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute inset-x-0 bottom-0 rounded-t-2xl border border-line bg-surface p-4 pb-8",
					onClick: (event) => event.stopPropagation(),
					role: "dialog",
					"aria-label": "More",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-2 flex justify-end",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "grid size-10 place-items-center",
							onClick: () => setMore(false),
							"aria-label": "Close",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid gap-1",
						children: MORE.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
							...item,
							path,
							onClick: () => setMore(false)
						}, item.to))
					})]
				})
			}) : null
		]
	});
}
function MarketingLayout({ children }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "sticky top-0 z-20 border-b border-line/80 bg-obsidian/80 backdrop-blur-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "page-gutter mx-auto flex h-[4.25rem] max-w-[1200px] items-center justify-between gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "hidden items-center gap-7 md:flex",
						"aria-label": "Marketing",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/",
								className: "text-sm text-secondary hover:text-porcelain",
								children: "Product"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/docs",
								className: "text-sm text-secondary hover:text-porcelain",
								children: "Docs"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/console",
								className: "text-sm text-secondary hover:text-porcelain",
								children: "Console"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/docs/$slug",
								params: { slug: "quickstart" },
								className: "cta-primary h-10 px-4 text-sm",
								children: "Start building"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "grid size-11 place-items-center rounded-xl border border-line md:hidden",
						"aria-expanded": open,
						"aria-label": "Menu",
						onClick: () => setOpen((value) => !value),
						children: open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-4" })
					})
				]
			}), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "page-gutter grid gap-1 border-t border-line bg-obsidian py-3 md:hidden",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "rounded-lg px-3 py-3 text-sm",
						onClick: () => setOpen(false),
						children: "Product"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs",
						className: "rounded-lg px-3 py-3 text-sm",
						onClick: () => setOpen(false),
						children: "Docs"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/console",
						className: "rounded-lg px-3 py-3 text-sm",
						onClick: () => setOpen(false),
						children: "Console"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs/$slug",
						params: { slug: "quickstart" },
						className: "cta-primary mt-2 justify-center",
						onClick: () => setOpen(false),
						children: "Start building"
					})
				]
			}) : null]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
			id: "content",
			children
		})]
	});
}
//#endregion
export { MarketingLayout as n, AppShell as t };
