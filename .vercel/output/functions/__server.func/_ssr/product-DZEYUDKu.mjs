import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/product-DZEYUDKu.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Page({ title, lede, children, action }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "page-gutter mx-auto w-full max-w-6xl pt-8 pb-28 md:pb-16",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-2xl",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-3xl tracking-tight text-porcelain md:text-4xl",
					children: title
				}), lede ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-secondary",
					children: lede
				}) : null]
			}), action]
		}), children]
	});
}
function SpectralPass({ label = "Origin · Reactive · Destination", quiet = false, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("spectral-pass", quiet && "is-quiet", className),
		"aria-hidden": "true",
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
					children: label
				})]
			})
		]
	});
}
function PassArt({ appearance, name }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SpectralPass, {
		label: name,
		quiet: appearance === "graphite",
		className: "h-40"
	});
}
var copy = {
	none: "Not recorded",
	recorded: "Origin membership recorded",
	expired: "Origin membership expired",
	revoked: "Origin membership revoked",
	idle: "Waiting",
	pending: "Pending",
	delayed: "Delayed",
	failed: "Failed",
	confirmed: "Confirmed"
};
function SyncRail({ view }) {
	const steps = [
		{
			key: "origin",
			name: "Base Sepolia",
			role: "Origin",
			state: view.origin
		},
		{
			key: "omni",
			name: "Reactive Omni",
			role: "Coordination",
			state: view.coordination
		},
		{
			key: "dest",
			name: "Ethereum Sepolia",
			role: "Destination",
			state: view.destination
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
		className: "grid gap-3 md:grid-cols-3",
		children: steps.map((step) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: "rounded-md border border-line bg-obsidian px-4 py-3",
			"data-testid": `sync-${step.key}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-secondary",
					children: step.role
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 font-medium text-porcelain",
					children: step.name
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-porcelain",
					"data-testid": step.key === "dest" ? "sync-destination" : void 0,
					children: copy[step.state] ?? step.state
				})
			]
		}, step.key))
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mt-3 text-sm text-secondary",
		children: "Origin payment and destination access are separate. A recorded purchase does not activate access by itself."
	})] });
}
function CodeBlock({ code, label }) {
	const [copied, setCopied] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-full overflow-hidden rounded-lg border border-line bg-obsidian",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between border-b border-line px-4 py-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-mono text-xs text-secondary",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "h-9 rounded-md px-3 text-sm text-porcelain hover:bg-raised",
				onClick: async () => {
					try {
						await navigator.clipboard.writeText(code);
						setCopied(true);
						window.setTimeout(() => setCopied(false), 1600);
					} catch {
						setCopied(false);
					}
				},
				children: copied ? "Copied" : "Copy"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
			className: "overflow-x-auto p-4 font-mono text-sm leading-6 text-porcelain",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: code })
		})]
	});
}
//#endregion
export { SyncRail as a, SpectralPass as i, Page as n, PassArt as r, CodeBlock as t };
