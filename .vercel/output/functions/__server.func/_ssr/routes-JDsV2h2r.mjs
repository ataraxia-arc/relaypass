import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as MarketingLayout } from "./chrome-DzD4uhi9.mjs";
import { t as CodeBlock } from "./product-DZEYUDKu.mjs";
import { n as SOLIDITY_EXAMPLE, r as TYPESCRIPT_EXAMPLE } from "./integration-examples-DGYm0RWd.mjs";
import { t as BrandLogo } from "./logos-C7rwixfH.mjs";
import { i as TabsTrigger, n as TabsContent, r as TabsList, t as Tabs } from "../_libs/radix-ui__react-tabs.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-JDsV2h2r.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function PassFallback() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid h-full place-items-center px-2",
		"data-scene-fallback": "",
		role: "img",
		"aria-label": "The Ether Pass",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "spectral-pass h-52 w-full max-w-lg sm:h-64",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spectral-pass-layer back" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spectral-pass-layer mid" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "spectral-pass-layer front",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "spectral-pass-mark",
						children: "relaypass."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "spectral-pass-meta",
						children: "Origin · Reactive · Destination"
					})]
				})
			]
		})
	});
}
var SceneBoundary = class extends import_react.Component {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch(error) {
		console.error("Ether Pass scene failed", error);
		this.props.onError();
	}
	render() {
		return this.state.failed ? this.props.fallback : this.props.children;
	}
};
function HeroCanvas({ visual = "available" }) {
	const host = (0, import_react.useRef)(null);
	const [visible, setVisible] = (0, import_react.useState)(true);
	const [reduced, setReduced] = (0, import_react.useState)(false);
	const [Scene, setScene] = (0, import_react.useState)(null);
	const [failed, setFailed] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const node = host.current;
		if (!node) return;
		const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false), { threshold: .05 });
		observer.observe(node);
		const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
		const applyMotion = () => setReduced(motion.matches);
		applyMotion();
		motion.addEventListener("change", applyMotion);
		const onHide = () => setVisible((current) => document.hidden ? false : current);
		document.addEventListener("visibilitychange", onHide);
		let cancelled = false;
		if (!(() => {
			try {
				const canvas = document.createElement("canvas");
				return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
			} catch {
				return false;
			}
		})()) setFailed(true);
		else import("./ether-pass-scene-DRx799R8.mjs").then((mod) => {
			if (!cancelled) setScene(() => mod.RelayPassScene);
		}).catch(() => {
			if (!cancelled) setFailed(true);
		});
		return () => {
			cancelled = true;
			observer.disconnect();
			motion.removeEventListener("change", applyMotion);
			document.removeEventListener("visibilitychange", onHide);
		};
	}, []);
	const state = failed ? "fallback" : Scene ? "ready" : "pending";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: host,
		className: "hero-canvas relative h-[min(18rem,calc(100svh-12rem))] w-full sm:h-[min(24rem,calc(100svh-10rem))] lg:h-[min(32rem,calc(100svh-11rem))]",
		"data-scene-role": "product",
		"data-scene-state": state,
		"data-motion": reduced ? "reduced" : "full",
		"data-testid": "ether-pass-scene",
		children: state === "ready" && Scene ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SceneBoundary, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PassFallback, {}),
			onError: () => setFailed(true),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scene, {
				visual,
				paused: !visible || document.hidden
			})
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PassFallback, {})
	});
}
var layers = [
	{
		id: "base",
		logo: "base",
		name: "Base Sepolia",
		role: "MembershipRegistry",
		body: "Records membership ownership and emits membership updates."
	},
	{
		id: "reactive",
		logo: "reactive",
		name: "Reactive Lasna",
		role: "EtherPassCoordinator",
		body: "Processes the subscribed event and requests the destination update. Without this step, nothing carries the permission across chains."
	},
	{
		id: "ethereum",
		logo: "ethereum",
		name: "Ethereum Sepolia",
		role: "AccessController",
		body: "Stores the permission. The application enforces it with hasAccess."
	}
];
function LandingPage() {
	const [layer, setLayer] = (0, import_react.useState)(layers[1]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(MarketingLayout, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "page-gutter mx-auto grid max-w-[1200px] items-center gap-6 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-12",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "max-w-xl font-display text-[clamp(2.7rem,6vw,4.75rem)] leading-[0.94] tracking-tight",
					children: "Build access across chains."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-5 max-w-md text-lg text-secondary",
					children: "Programmable membership and authorization infrastructure powered by Reactive Network."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-md text-secondary",
					children: "Connect membership ownership with application permissions across supported blockchains."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-8 flex flex-wrap gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs/$slug",
						params: { slug: "quickstart" },
						className: "cta-primary h-12 px-5",
						children: "Start building"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/console",
						className: "cta-secondary h-12 px-5",
						children: "Open console"
					})]
				})
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-[20rem] sm:h-[26rem] lg:h-[30rem]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeroCanvas, { visual: "active" })
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
			id: "architecture",
			className: "border-t border-line",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "page-gutter mx-auto max-w-[1200px] py-16",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-3xl md:text-4xl",
						children: "One membership. Connected access."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-10 grid items-stretch gap-3 lg:grid-cols-[1fr_4rem_1.15fr_4rem_1fr]",
						children: layers.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "contents",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setLayer(item),
								className: layer.id === item.id ? "rounded-2xl border border-porcelain bg-surface p-5 text-left" : "rounded-2xl border border-line bg-surface/60 p-5 text-left",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
										name: item.logo,
										label: item.name,
										className: "size-8"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-4 block text-sm text-secondary",
										children: item.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 block font-display text-xl",
										children: item.role
									})
								]
							}), index < layers.length - 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flow-line hidden h-px self-center lg:block",
								"aria-hidden": "true"
							}) : null]
						}, item.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-6 max-w-xl text-secondary",
						children: [layer.body, " This diagram is not a live transaction."]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs/$slug",
						params: { slug: "architecture" },
						className: "mt-4 inline-block text-sm text-porcelain",
						children: "Architecture"
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
			className: "border-t border-line",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "page-gutter mx-auto max-w-[1200px] py-16",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-3xl md:text-4xl",
						children: "Add programmable access to your application."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 max-w-xl text-secondary",
						children: "The protected function checks the caller. A TypeScript read can preview the same answer. Neither replaces the contract check."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tabs, {
						defaultValue: "solidity",
						className: "mt-8 max-w-3xl",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, {
								className: "flex gap-4 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
									value: "solidity",
									className: "text-secondary data-[state=active]:text-porcelain",
									children: "Solidity"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
									value: "typescript",
									className: "text-secondary data-[state=active]:text-porcelain",
									children: "TypeScript"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
								value: "solidity",
								className: "mt-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeBlock, {
									label: "hasAccess(msg.sender)",
									code: SOLIDITY_EXAMPLE
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
								value: "typescript",
								className: "mt-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeBlock, {
									label: "viem",
									code: TYPESCRIPT_EXAMPLE
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex gap-4 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/docs/$slug",
							params: { slug: "integration" },
							className: "text-porcelain",
							children: "Integration"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/console/inspector",
							className: "text-porcelain",
							children: "Check access"
						})]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "border-t border-line",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "page-gutter mx-auto flex max-w-[1200px] flex-col gap-6 py-16 md:flex-row md:items-end md:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "max-w-lg font-display text-4xl",
					children: "Build once. Synchronize automatically."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/docs/$slug",
					params: { slug: "quickstart" },
					className: "cta-primary h-12 px-5",
					children: "Start building"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "page-gutter mx-auto flex max-w-[1200px] flex-wrap gap-x-6 gap-y-2 border-t border-line py-8 text-sm text-secondary",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs",
						children: "Documentation"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/console",
						children: "Console"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/apps/arcade",
						children: "Reference integration"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "https://dev.reactive.network/",
						children: "Reactive Network"
					})
				]
			})]
		})
	] });
}
var SplitComponent = LandingPage;
//#endregion
export { SplitComponent as component };
