import { i as __toESM } from "../_runtime.mjs";
import { l as chainById } from "./config-Jt85ZP8T.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { c as syncView, d as useDemoStore, f as useNow, i as formatEth, l as useActor, n as entitlementUsable, o as remainingLabel, t as deriveMembershipStatus } from "./use-app-BgvIuFA4.mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as Notice, t as Button } from "./ui-_aCy4ZcR.mjs";
import { t as CANONICAL } from "./deployment-B-Is2oqd.mjs";
import { d as useLocalService, f as usePublicService, n as previewOriginCall, o as publicOperationEnabled } from "./use-local-service-C26IKchl.mjs";
import { a as SyncRail, i as SpectralPass, n as Page } from "./product-DZEYUDKu.mjs";
import { n as originStanding, t as formatExpiryIso } from "./validity-CMbKN2nB.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/my-passes-Cpomotow.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function MyPassesPage() {
	const actor = useActor();
	const now = useNow();
	const products = useDemoStore((state) => state.products);
	const allMemberships = useDemoStore((state) => state.memberships);
	const entitlements = useDemoStore((state) => state.entitlements);
	useDemoStore((state) => state.syncOps);
	const memberships = allMemberships.filter((item) => item.member === actor.address);
	const local = useLocalService();
	const pub = usePublicService();
	const [liveVersion, setLiveVersion] = (0, import_react.useState)("reading");
	const [liveAccess, setLiveAccess] = (0, import_react.useState)("reading");
	const [liveNote, setLiveNote] = (0, import_react.useState)(null);
	const [originVersion, setOriginVersion] = (0, import_react.useState)(null);
	const [destinationVersion, setDestinationVersion] = (0, import_react.useState)(null);
	const [price, setPrice] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const service = local.service ?? pub.service;
		const address = local.address ?? pub.address;
		if (!service || !address) return;
		let cancelled = false;
		(async () => {
			try {
				const item = await service.getMembership(address, "etherpass-founders");
				if (cancelled) return;
				setLiveVersion(item ? `Founders · ${originStanding({
					active: item.active,
					expiresAtMs: item.expiresAt
				}, Date.now())} · version ${item.version} · ${formatExpiryIso(item.expiresAt)} · ${item.expiresAt > Date.now() && item.active ? remainingLabel(item.expiresAt, Date.now()) : "not active"}` : "This wallet has no Founders membership.");
				if (!item) {
					setOriginVersion(0);
					setLiveAccess("No origin membership. Destination access was not treated as pending.");
					return;
				}
				setOriginVersion(item.version);
				try {
					const [allowed, entitlements] = await Promise.all([service.hasAccess(address, "etherpass-founders", "resource-generation"), service.getEntitlements(address, "etherpass-founders")]);
					if (cancelled) return;
					setDestinationVersion(entitlements[0]?.version ?? 0);
					const behind = item.version > (entitlements[0]?.version ?? 0);
					setLiveAccess(allowed ? "Destination access is active." : behind ? "Destination access is not active. The destination version is older than origin." : "Destination access is not active. Origin validity is not proof of access.");
				} catch {
					if (!cancelled) setLiveAccess("Destination access could not be read.");
				}
			} catch {
				if (!cancelled) {
					setLiveVersion("unverified");
					setLiveAccess("destination access is unverified");
				}
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [
		local.service,
		local.address,
		pub.service,
		pub.address,
		liveNote
	]);
	if (!actor.ready) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "My Passes",
		lede: "Reading the registry.",
		children: null
	});
	if (actor.mode === "live" && local.runtime && local.address) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "My Passes",
		lede: "Local integration. This is the origin membership, not a destination entitlement.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				"data-testid": "live-membership",
				children: liveVersion
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-secondary",
				"data-testid": "live-destination",
				children: liveAccess
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "text-sm text-porcelain",
					"data-testid": "live-resync",
					onClick: () => {
						if (!local.service || !local.address) return;
						local.service.resyncMembership(local.address, local.address, "etherpass-founders").then((result) => {
							setLiveNote(result.ok ? "Resync submitted. Version and expiration were not changed by this action." : result.message ?? "resync failed");
						});
					},
					children: "Resync membership"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "text-sm text-porcelain",
					"data-testid": "live-renew",
					onClick: () => {
						if (!local.service || !local.address) return;
						local.service.renewPass(local.address, "etherpass-founders").then((result) => {
							setLiveNote(result.ok ? "Renewal confirmed on origin. Destination expiration follows the callback." : result.message ?? "renewal failed");
						});
					},
					children: "Renew membership"
				})]
			}),
			liveNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-secondary",
				role: "status",
				"data-testid": "live-note",
				children: liveNote
			}) : null
		]
	});
	if (actor.mode === "live" && pub.configured && actor.address) {
		const behind = originVersion !== null && destinationVersion !== null && originVersion > destinationVersion;
		const reviewAction = (kind) => {
			if (!pub.ports || !actor.address) return;
			const value = kind === "renewPass" ? price ?? 0n : 0n;
			if (kind === "renewPass" && price === null) {
				setLiveNote("The renewal price is still loading.");
				return;
			}
			previewOriginCall(pub.ports, kind, kind === "renewPass" ? [CANONICAL.foundersPassId] : [actor.address, CANONICAL.foundersPassId], value).then((next) => {
				setLiveNote(`Simulation accepted. Estimated fee ${formatEth(next.feeWei)} test ETH${kind === "renewPass" ? ` plus ${formatEth(next.value)} test ETH` : ""}. This broadcast stays off because it needs a callback.`);
			}).catch((error) => {
				setLiveNote(error instanceof Error ? error.message : "The simulation reverted. Nothing was submitted.");
			});
		};
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
			title: "My Passes",
			lede: "The membership on this wallet. Origin validity and destination access are separate.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "grid items-center gap-8 rounded-lg border border-line bg-surface p-5 md:grid-cols-[16rem_1fr]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SpectralPass, {
					label: "Founders",
					quiet: liveVersion.includes("expired") || liveVersion.includes("revoked"),
					className: "h-52"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-secondary",
						children: "RelayPass Founders"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-1 font-display text-3xl",
						"data-testid": "live-membership",
						children: liveVersion
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-secondary",
						"data-testid": "live-destination",
						children: liveAccess
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-sm text-secondary",
						children: [
							"Origin version ",
							originVersion ?? "unread",
							". Destination version ",
							destinationVersion ?? "unread",
							".",
							behind ? " A resync can deliver the newer origin version." : " A resync of the same version does not change destination access."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 flex flex-wrap gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								onClick: () => {
									if (!pub.service || !pub.ports) return;
									pub.service.getProduct("etherpass-founders").then((item) => {
										const next = item?.priceWei ?? null;
										setPrice(next);
										if (next === null) {
											setLiveNote("The renewal price could not be read. Nothing was submitted.");
											return;
										}
										return previewOriginCall(pub.ports, "renewPass", [CANONICAL.foundersPassId], next);
									}).then((next) => {
										if (!next || typeof next === "string") return;
										setLiveNote(`Simulation accepted. Estimated fee ${formatEth(next.feeWei)} test ETH plus ${formatEth(next.value)} test ETH. Renewal stays unsigned because it needs a callback.`);
									}).catch((error) => {
										setLiveNote(error instanceof Error ? error.message : "The renewal simulation reverted. Nothing was submitted.");
									});
								},
								children: "Review renewal"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								disabled: !behind,
								onClick: () => reviewAction("resyncMembership"),
								children: "Review resync"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/apps/arcade",
								className: "cta-secondary inline-flex h-11 items-center px-4 text-sm",
								children: "Open Relay Arcade"
							})
						]
					}),
					!publicOperationEnabled("renew") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 text-sm text-secondary",
						children: "Renewal and resync are reviewed here and are not submitted. Each one spends the callback reserve."
					}) : null,
					liveNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-secondary",
						role: "status",
						children: liveNote
					}) : null
				] })]
			})
		});
	}
	if (actor.mode === "live" && !actor.address) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "My Passes",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "Connect a wallet to see your memberships.",
			children: "Memberships are read for the connected account only."
		})
	});
	if (actor.mode === "live") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "My Passes",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "No on-chain membership can be shown.",
			children: "The MembershipRegistry address is unset, so this page will not display demonstration ownership as a Base Sepolia membership. A failed RPC read would stay unknown rather than become an empty pass."
		})
	});
	if (!actor.address || memberships.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "My Passes",
		lede: `Nothing is recorded for ${actor.label}.`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "No memberships yet.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/explore",
				className: "text-porcelain",
				children: "Explore memberships"
			})
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "My Passes",
		lede: "Ownership stays with this demonstration identity. Switching identity hides these records.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4",
			children: memberships.map((membership) => {
				const product = products.find((item) => item.id === membership.passId);
				const status = deriveMembershipStatus(membership, now);
				const perms = entitlements.filter((item) => item.member === membership.member && item.passId === membership.passId);
				const view = syncView(useDemoStore.getState(), membership.member, membership.passId, now);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "rounded-lg border border-line bg-surface p-5",
					"data-testid": `owned-${membership.passId}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-3xl",
								children: product?.name ?? membership.passId
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-sm text-porcelain",
								children: [
									status,
									" · ",
									status === "active" ? remainingLabel(membership.expiresAt, now) : "not active"
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-sm",
								children: product ? `${formatEth(product.priceWei)} ETH` : ""
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 text-sm text-secondary",
							children: [
								"Origin ",
								chainById(membership.originChainId)?.name,
								" · Destination ",
								view.destination,
								" · Version ",
								membership.version
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-3 text-sm text-secondary",
							children: perms.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "No destination entitlement yet." }) : perms.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								item.permissionId,
								": ",
								entitlementUsable(item, now) ? "usable" : item.active ? "recorded, not usable" : "inactive"
							] }, item.permissionId))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 flex flex-wrap gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/my-passes/$passId",
								params: { passId: membership.passId },
								className: "inline-flex h-11 items-center rounded-md bg-porcelain px-4 text-sm font-medium text-obsidian",
								children: "Details"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/apps/arcade",
								"data-testid": "open-arcade",
								className: "inline-flex h-11 items-center rounded-md border border-line px-4 text-sm",
								children: "Relay Arcade"
							})]
						})
					]
				}, membership.passId);
			})
		})
	});
}
function ManagePassPage({ passId }) {
	const actor = useActor();
	const now = useNow();
	const local = useLocalService();
	const product = useDemoStore((state) => state.products.find((item) => item.id === passId));
	const membership = useDemoStore((state) => state.memberships.find((item) => item.member === actor.address && item.passId === passId));
	const allOperations = useDemoStore((state) => state.operations);
	useDemoStore((state) => state.syncOps);
	const operations = allOperations.filter((item) => item.member === actor.address && item.passId === passId);
	const [note, setNote] = (0, import_react.useState)("");
	if (actor.mode === "live" && local.runtime) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Membership",
		lede: "Local integration. Origin renewal and resync are on My Passes. They call the registry. They do not grant destination access by themselves.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/my-passes",
			className: "text-porcelain",
			children: "My Passes"
		})
	});
	if (actor.mode === "live") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Membership",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "Renewal and revocation stay off.",
			children: "Live writes are not authorized. Origin and destination reads are on My Passes. This page will not submit a transaction."
		})
	});
	if (!membership || !actor.address) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Membership",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "This identity does not hold that membership.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/explore",
				children: "Explore memberships"
			})
		})
	});
	const status = deriveMembershipStatus(membership, now);
	const view = syncView(useDemoStore.getState(), actor.address, passId, now);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: product?.name ?? passId,
		lede: status === "active" ? `Active · ${remainingLabel(membership.expiresAt, now)}` : status,
		action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"data-testid": "renew-pass",
			className: "inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian disabled:opacity-40",
			disabled: status === "revoked",
			onClick: () => {
				const result = useDemoStore.getState().renew(actor.address, passId);
				setNote(result.ok ? "Renewal recorded on origin. Destination expiration updates after synchronization." : result.message);
			},
			children: "Renew"
		}),
		children: [
			note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-4 text-sm text-secondary",
				role: "status",
				children: note
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyncRail, { view }),
			view.retryable ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4",
				children: [view.destination !== "failed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-secondary",
					children: "The latest synchronization failed. Destination access still follows the last confirmed state until a retry succeeds."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-secondary",
					children: "Destination synchronization failed. Origin state was kept. Retry does not create another membership."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"data-testid": "retry-sync",
					className: "mt-4 h-11 rounded-md border border-line px-4 text-sm",
					onClick: () => {
						const result = useDemoStore.getState().retrySync(actor.address, passId);
						setNote(result.ok ? "Retry scheduled." : result.message);
					},
					children: "Retry synchronization"
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-10 font-display text-2xl",
				children: "Operations"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-3 divide-y divide-line",
				children: operations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "py-3 text-sm text-secondary",
					children: "No operations yet."
				}) : operations.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "py-3 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-porcelain",
						children: item.detail
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "mt-1 block font-mono text-xs text-secondary",
						children: [
							item.id,
							" · ",
							item.status
						]
					})]
				}, item.id))
			})
		]
	});
}
//#endregion
export { MyPassesPage as n, ManagePassPage as t };
