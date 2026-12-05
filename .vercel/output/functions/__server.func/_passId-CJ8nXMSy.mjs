import { i as __toESM } from "./_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "./_libs/@radix-ui/react-accordion+[...].mjs";
import { r as baseSepolia } from "./_libs/viem.mjs";
import { a as useConnection, i as useConnect, n as useSwitchChain, s as useBalance } from "./_libs/wagmi.mjs";
import { c as syncView, d as useDemoStore, f as useNow, i as formatEth, l as useActor, r as formatDuration } from "./_ssr/use-app-CQ4wAWfr.mjs";
import { S as useNavigate, b as Link } from "./_libs/@tanstack/react-router+[...].mjs";
import { r as Notice, t as Button } from "./_ssr/ui-_aCy4ZcR.mjs";
import { i as Route$13 } from "./_ssr/router-Bw4K4Nzq.mjs";
import { o as publicDeployment, r as assessReadiness, t as CANONICAL } from "./_ssr/deployment-D-TKFthr.mjs";
import { d as useLocalService, f as usePublicService, n as previewOriginCall, o as publicOperationEnabled, s as readLocalRuntime } from "./_ssr/use-local-service-D5hHK1FP.mjs";
import { a as SyncRail, i as SpectralPass, n as Page } from "./_ssr/product-v0TQEw-M.mjs";
import { n as originStanding } from "./_ssr/validity-CMbKN2nB.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_passId-CJ8nXMSy.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LiveCheckout({ passId }) {
	const account = useConnection();
	const balance = useBalance({
		address: account.address,
		chainId: baseSepolia.id,
		query: { enabled: Boolean(account.address) }
	});
	const { connect, connectors, isPending } = useConnect();
	const { switchChainAsync, isPending: switching } = useSwitchChain();
	const pub = usePublicService();
	const [price, setPrice] = (0, import_react.useState)(null);
	const [duration, setDuration] = (0, import_react.useState)(null);
	const [sale, setSale] = (0, import_react.useState)(null);
	const [eligibility, setEligibility] = (0, import_react.useState)("Connect a wallet to read eligibility.");
	const [review, setReview] = (0, import_react.useState)(null);
	const [note, setNote] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (passId !== "etherpass-founders" || !pub.service) return;
		let cancelled = false;
		pub.service.getProduct(passId).then((item) => {
			if (cancelled || !item) return;
			setPrice(item.priceWei);
			setDuration(item.durationSeconds);
			setSale(item.published);
		}).catch(() => {
			if (!cancelled) setNote("The registry price could not be read.");
		});
		return () => {
			cancelled = true;
		};
	}, [pub.service, passId]);
	(0, import_react.useEffect)(() => {
		if (!pub.service || !account.address || passId !== "etherpass-founders") return;
		let cancelled = false;
		pub.service.getMembership(account.address, passId).then((item) => {
			if (cancelled) return;
			if (!item) {
				setEligibility("This wallet has no Founders record. A purchase would mint version 1.");
				return;
			}
			const standing = originStanding({
				active: item.active,
				expiresAtMs: item.expiresAt
			}, Date.now());
			if (standing === "active") setEligibility("This membership is still active. The contract rejects a second purchase.");
			else if (standing === "expired") setEligibility("This membership is expired. The contract requires renewal, not another purchase.");
			else setEligibility("The previous membership was revoked. A new purchase would mint the next version.");
		}).catch(() => {
			if (!cancelled) setEligibility("Eligibility could not be read. A purchase was not prepared.");
		});
		return () => {
			cancelled = true;
		};
	}, [
		pub.service,
		account.address,
		passId
	]);
	if (passId !== "etherpass-founders") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Checkout",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "This membership is not on the public registry.",
			children: "Only EtherPass Founders is deployed."
		})
	});
	const wrongNetwork = Boolean(account.address) && account.chainId !== baseSepolia.id;
	const stage = !account.address ? "Disconnected" : wrongNetwork ? "Incorrect network" : sale === false ? "Sale paused" : "Review only";
	const opened = publicOperationEnabled("purchase");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Checkout",
		lede: "New memberships are temporarily unavailable. This page will not broadcast a purchase.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid items-start gap-8 lg:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SpectralPass, {
				label: "EtherPass Founders",
				className: "mx-auto h-64 w-full max-w-md"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-secondary",
					children: "Status"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-1 font-display text-4xl",
					"data-testid": "checkout-stage",
					children: stage
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "mt-6 grid gap-3 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Price"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								"data-testid": "checkout-price",
								children: price === null ? "Reading" : `${formatEth(price)} test ETH`
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Duration"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: duration === null ? "Reading" : formatDuration(duration) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Sale"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: sale === null ? "Reading" : sale ? "Enabled on-chain" : "Paused on-chain" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Wallet"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: balance.data ? `${formatEth(balance.data.value)} test ETH` : account.address ? "Reading" : "Not connected" })]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					children: eligibility
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-secondary",
					children: "Origin confirmation would not make destination access active. Access stays unread until AccessController says so. The destination reserve covers one conservative callback, and that slot is reserved for recovery."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap gap-3",
					children: [
						!account.address ? connectors.map((connector) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "mint",
							disabled: isPending,
							onClick: () => connect({ connector }),
							children: ["Connect ", connector.name]
						}, connector.uid)) : null,
						wrongNetwork ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "mint",
							disabled: switching,
							onClick: () => void switchChainAsync({ chainId: baseSepolia.id }).catch(() => setNote("Base Sepolia could not be selected.")),
							children: "Switch to Base Sepolia"
						}) : null,
						account.address && !wrongNetwork ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							onClick: () => {
								if (!pub.ports || price === null) return;
								setReview(null);
								previewOriginCall(pub.ports, "purchasePass", [CANONICAL.foundersPassId], price).then((next) => {
									setReview(`Simulation accepted ${formatEth(next.value)} test ETH. Estimated network fee ${formatEth(next.feeWei)} test ETH. Nothing was submitted.`);
								}).catch((error) => {
									setReview(error instanceof Error ? error.message : "The purchase simulation reverted. Nothing was submitted.");
								});
							},
							children: "Review purchase"
						}) : null,
						opened && account.address && !wrongNetwork ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "mint",
							onClick: () => {
								if (!pub.service || !account.address) return;
								setNote("Waiting for wallet approval.");
								pub.service.purchasePass(account.address, passId).then((result) => {
									setNote(result.ok ? `Origin confirmed ${result.data?.operationId ?? ""}. Destination access is not confirmed yet.` : result.message ?? "The purchase was not confirmed.");
								});
							},
							children: "Pay on Base Sepolia"
						}) : null
					]
				}),
				review ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					role: "status",
					children: review
				}) : null,
				note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-secondary",
					role: "status",
					children: note
				}) : null,
				!opened ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					children: "Payment stays closed in this application. The chain itself still accepts a direct purchase because the sale flag is on and there is no purchase cap."
				}) : null
			] })]
		})
	});
}
function CheckoutPage({ passId }) {
	const actor = useActor();
	const now = useNow();
	const navigate = useNavigate();
	const product = useDemoStore((state) => state.products.find((item) => item.id === passId && item.published));
	const membership = useDemoStore((state) => state.memberships.find((item) => item.member === actor.address && item.passId === passId));
	const account = useConnection();
	const balance = useBalance({
		address: account.address,
		chainId: baseSepolia.id,
		query: { enabled: actor.mode === "live" && Boolean(account.address) }
	});
	const { connect, connectors, isPending } = useConnect();
	const { switchChainAsync, isPending: switching } = useSwitchChain();
	const local = useLocalService();
	const pub = usePublicService();
	const [phase, setPhase] = (0, import_react.useState)("idle");
	const [message, setMessage] = (0, import_react.useState)(null);
	const [operationId, setOperationId] = (0, import_react.useState)(null);
	const [chainPrice, setChainPrice] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const service = local.service ?? (actor.mode === "live" ? pub.service : null);
		if (!service || passId !== "etherpass-founders") return;
		service.getProduct(passId).then((item) => setChainPrice(item?.priceWei ?? null));
	}, [
		local.service,
		pub.service,
		passId,
		actor.mode
	]);
	(0, import_react.useEffect)(() => {
		if (phase !== "awaiting" || !actor.address || actor.mode !== "demo") return;
		const timer = window.setTimeout(() => {
			const result = useDemoStore.getState().purchase(actor.address, passId);
			if (!result.ok) {
				setPhase(result.code === "REJECTED" ? "rejected" : "failed");
				setMessage(result.message);
				return;
			}
			setOperationId(result.data.operationId);
			setPhase("purchased");
			setMessage("Origin membership recorded. Destination access is still synchronizing.");
		}, 700);
		return () => window.clearTimeout(timer);
	}, [
		phase,
		actor.address,
		actor.mode,
		passId
	]);
	if (actor.mode === "live" && !readLocalRuntime()) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCheckout, { passId });
	if (!product) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Checkout",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, { title: "This membership is not available." })
	});
	const shownPrice = chainPrice ?? product.priceWei;
	const view = actor.address ? syncView(useDemoStore.getState(), actor.address, passId, now) : null;
	const insufficient = actor.mode === "live" && balance.data ? balance.data.value < shownPrice : false;
	const wrongNetwork = actor.mode === "live" && Boolean(account.address) && account.chainId !== baseSepolia.id;
	let stage = "Ready";
	if (actor.mode === "live" && !account.address) stage = "Disconnected";
	else if (actor.mode === "live" && isPending) stage = "Connecting";
	else if (wrongNetwork) stage = "Incorrect network";
	else if (actor.mode === "live" && balance.isLoading) stage = "Checking balance";
	else if (insufficient) stage = "Insufficient funds";
	else if (actor.mode === "live") stage = assessReadiness(publicDeployment).writesEnabled ? "Ready" : "Live writes unavailable";
	else if (phase === "awaiting") stage = "Awaiting approval";
	else if (phase === "rejected") stage = "Transaction rejected";
	else if (phase === "failed") stage = "Transaction failed";
	else if (view?.destination === "confirmed") stage = "Access active";
	else if (view?.destination === "delayed") stage = "Synchronization delayed";
	else if (view?.destination === "failed") stage = "Synchronization failed";
	else if (view?.destination === "pending" || phase === "purchased") stage = "Synchronizing destination permissions";
	else stage = "Ready";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Checkout",
		lede: actor.mode === "demo" ? "Demonstration environment. No testnet funds are required." : "New memberships are temporarily unavailable. This page will not broadcast a purchase.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-8 lg:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-lg border border-line bg-surface p-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-3xl",
					children: product.name
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "mt-4 grid gap-3 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Price"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
								"data-testid": "checkout-price",
								children: [formatEth(shownPrice), " test ETH"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Duration"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: formatDuration(product.durationSeconds) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Payment network"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: "Base Sepolia" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Permissions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "text-right",
								children: product.permissions.map((item) => item.name).join(", ")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-secondary",
								children: "Network fee"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "text-right",
								children: actor.mode === "demo" ? "Not estimated. Nothing is broadcast." : "Not estimated. No purchase will be submitted."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-4 font-medium",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [formatEth(shownPrice), " test ETH"] })]
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-lg border border-line p-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-secondary",
						children: "Status"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-1 font-display text-3xl",
						"data-testid": "checkout-stage",
						children: stage
					}),
					message ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-secondary",
						role: "status",
						children: message
					}) : null,
					operationId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 font-mono text-xs text-secondary",
						children: ["Demonstration operation ", operationId]
					}) : null,
					view && phase === "purchased" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyncRail, { view })
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 flex flex-wrap gap-3",
						children: [
							actor.mode === "demo" && stage === "Ready" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "mint",
								"data-testid": "checkout-pay",
								disabled: !actor.address || Boolean(membership && !membership.revoked),
								onClick: () => {
									setMessage(null);
									setPhase("awaiting");
								},
								children: "Pay in demonstration"
							}) : null,
							actor.mode === "live" && !account.address ? connectors.map((connector) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "mint",
								disabled: isPending,
								onClick: () => connect({ connector }),
								children: ["Connect ", connector.name]
							}, connector.uid)) : null,
							wrongNetwork ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "mint",
								disabled: switching,
								onClick: () => switchChainAsync({ chainId: baseSepolia.id }).catch(() => setMessage("Network switch failed.")),
								children: "Switch to Base Sepolia"
							}) : null,
							readLocalRuntime() && account.address && account.chainId === baseSepolia.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "mint",
								"data-testid": "checkout-pay-live",
								onClick: () => {
									if (!local.service || !actor.address) return;
									setMessage(null);
									setPhase("awaiting");
									local.service.purchasePass(actor.address, passId).then((result) => {
										if (!result.ok) {
											setPhase(result.code === "REJECTED" ? "rejected" : "failed");
											setMessage(result.message ?? "The purchase was not confirmed.");
											return;
										}
										setOperationId(result.data?.operationId ?? null);
										setPhase("purchased");
										setMessage("Origin transaction confirmed. Destination access is still separate.");
									});
								},
								children: "Pay on Base Sepolia"
							}) : null,
							stage === "Access active" || phase === "purchased" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								onClick: () => navigate({
									to: "/my-passes/$passId",
									params: { passId }
								}),
								children: "Open membership"
							}) : null,
							phase === "rejected" || phase === "failed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								onClick: () => {
									setPhase("idle");
									setMessage(null);
								},
								children: "Try again"
							}) : null,
							view?.retryable && actor.address ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								"data-testid": "retry-sync",
								onClick: () => {
									const result = useDemoStore.getState().retrySync(actor.address, passId);
									setMessage(result.ok ? "Synchronization retry scheduled." : result.message);
								},
								children: "Retry synchronization"
							}) : null
						]
					}),
					membership && !membership.revoked && phase === "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-4 text-sm text-secondary",
						children: [
							"You already have this membership. ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/my-passes/$passId",
								params: { passId },
								className: "text-porcelain",
								children: "Manage it"
							}),
							" instead of buying again."
						]
					}) : null,
					actor.mode === "live" && !readLocalRuntime() ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
						title: "New memberships are temporarily unavailable.",
						children: "No purchase will be submitted from this page."
					}) : null
				]
			})]
		})
	});
}
var SplitComponent = function CheckoutRoute() {
	const { passId } = Route$13.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckoutPage, { passId });
};
//#endregion
export { SplitComponent as component };
