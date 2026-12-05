import { i as __toESM } from "./_runtime.mjs";
import { l as chainById } from "./_ssr/config-Jt85ZP8T.mjs";
import { _ as require_jsx_runtime, i as AccordionTrigger, n as AccordionContent, r as AccordionItem, t as Accordion, v as require_react } from "./_libs/@radix-ui/react-accordion+[...].mjs";
import { c as syncView, d as useDemoStore, f as useNow, i as formatEth, l as useActor, o as remainingLabel, r as formatDuration, t as deriveMembershipStatus } from "./_ssr/use-app-BgvIuFA4.mjs";
import { b as Link } from "./_libs/@tanstack/react-router+[...].mjs";
import { r as Notice } from "./_ssr/ui-_aCy4ZcR.mjs";
import { n as Route$3 } from "./_ssr/router-CXptlO4D.mjs";
import { d as useLocalService, f as usePublicService } from "./_ssr/use-local-service-C26IKchl.mjs";
import { a as SyncRail, n as Page, r as PassArt } from "./_ssr/product-DZEYUDKu.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_passId-CqW1ZcHH.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function PassDetailsPage({ passId }) {
	const actor = useActor();
	const now = useNow();
	const product = useDemoStore((state) => state.products.find((item) => item.id === passId && item.published));
	const membership = useDemoStore((state) => state.memberships.find((item) => item.passId === passId && item.member === actor.address));
	const local = useLocalService();
	const pub = usePublicService();
	const [chainPrice, setChainPrice] = (0, import_react.useState)("Reading the registry.");
	(0, import_react.useEffect)(() => {
		const service = local.service ?? pub.service;
		if (actor.mode !== "live" || passId !== "etherpass-founders" || !service) return;
		let cancelled = false;
		service.getProduct(passId).then((item) => {
			if (cancelled) return;
			setChainPrice(item ? `${formatEth(item.priceWei)} test ETH for ${formatDuration(item.durationSeconds)} on Base Sepolia.` : "The registry did not return Founders.");
		}).catch(() => {
			if (!cancelled) setChainPrice("The registry price could not be read.");
		});
		return () => {
			cancelled = true;
		};
	}, [
		actor.mode,
		local.service,
		passId,
		pub.service
	]);
	if (actor.mode === "live" && local.runtime && passId === "etherpass-founders") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "RelayPass Founders",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-secondary",
			children: "Local integration. Checkout reads the registry price."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/checkout/$passId",
			params: { passId },
			"data-testid": "buy-pass",
			className: "mt-4 inline-flex h-11 items-center text-porcelain",
			children: "Continue to checkout"
		})]
	});
	if (actor.mode === "live" && pub.configured && passId === "etherpass-founders") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "RelayPass Founders",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-secondary",
				children: "Base Sepolia origin. Ethereum Sepolia destination. Relay Arcade checks the entitlement before premium generation."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm",
				"data-testid": "live-price",
				children: chainPrice
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-secondary",
				children: "New memberships are temporarily unavailable."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/checkout/$passId",
				params: { passId },
				"data-testid": "buy-pass",
				className: "mt-4 inline-flex h-11 items-center text-porcelain",
				children: "Review checkout"
			})
		]
	});
	if (!product || actor.mode === "live") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Membership unavailable",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: actor.mode === "live" ? "This pass is not deployed." : "That membership does not exist.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/explore",
				className: "text-porcelain",
				children: "Return to explore"
			})
		})
	});
	const status = membership ? deriveMembershipStatus(membership, now) : null;
	const view = actor.address ? syncView(useDemoStore.getState(), actor.address, passId, now) : null;
	const action = status === "active" || status === "expired" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/my-passes/$passId",
		params: { passId },
		className: "inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian",
		children: status === "expired" ? "Renew membership" : "Manage membership"
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/checkout/$passId",
		params: { passId },
		"data-testid": "buy-pass",
		className: "inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian",
		children: "Purchase"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: product.name,
		lede: product.description,
		action,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-8 lg:grid-cols-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lg:col-span-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PassArt, {
						appearance: product.appearance,
						name: product.name
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "grid gap-4 text-sm lg:col-span-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-secondary",
							children: "Price"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
							className: "text-porcelain",
							children: [formatEth(product.priceWei), " test ETH"]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-secondary",
							children: "Duration"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "text-porcelain",
							children: formatDuration(product.durationSeconds)
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-secondary",
							children: "Issuer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "break-all font-mono text-porcelain",
							children: product.issuer
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-secondary",
							children: "Your status"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
							className: "text-porcelain",
							children: [status ?? "Not owned", membership && status === "active" ? ` · ${remainingLabel(membership.expiresAt, now)}` : ""]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-secondary",
							children: "Origin"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "text-porcelain",
							children: chainById(product.originChainId)?.name
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-secondary",
							children: "Destination"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "text-porcelain",
							children: chainById(product.permissions[0]?.destinationChainId ?? 0)?.name ?? "—"
						})] })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-3xl text-porcelain",
					children: "Permissions"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-4 grid gap-3",
					children: product.permissions.map((permission) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-md border border-line px-4 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-porcelain",
								children: permission.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-secondary",
								children: permission.description
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm text-secondary",
								children: permission.simulated ? "Enforced in the demonstration." : "Conceptual — not enforced."
							})
						]
					}, permission.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-10 grid gap-4 md:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "Renewal"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-secondary",
					children: "An active membership extends from its current expiration. An expired membership renews from the current time. Renewal is not a subscription charge."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-2xl",
					children: "Revocation"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-secondary",
					children: "Only the issuer can revoke. Destination access can remain until that revocation synchronizes. Members cannot revoke their own pass."
				})] })]
			}),
			view ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-4 font-display text-3xl",
					children: "Activation"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyncRail, { view })]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Accordion, {
				type: "single",
				collapsible: true,
				className: "mt-10 border-t border-line",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AccordionItem, {
					value: "tech",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccordionTrigger, {
						className: "flex h-14 w-full items-center justify-between text-left text-porcelain",
						children: "Technical details"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AccordionContent, {
						className: "pb-4 font-mono text-sm break-all text-secondary",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Pass id ", product.id] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Origin chain ", product.originChainId] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Contract address: not deployed" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Catalog source: ", product.source === "studio" ? "published in the demonstration" : "seeded demonstration product"] })
						]
					})]
				})
			})
		]
	});
}
var SplitComponent = function PassRoute() {
	const { passId } = Route$3.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PassDetailsPage, { passId });
};
//#endregion
export { SplitComponent as component };
