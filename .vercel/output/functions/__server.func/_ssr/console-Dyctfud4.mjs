import { _ as require_jsx_runtime } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as BrandLogo } from "./logos-C7rwixfH.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/console-Dyctfud4.js
var import_jsx_runtime = require_jsx_runtime();
function ConsoleOverview() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "page-gutter mx-auto w-full max-w-3xl py-8 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-3xl",
				children: "Start building"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 grid gap-3 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/console/inspector",
						className: "rounded-2xl border border-line bg-surface p-4 text-sm",
						children: "Check access"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs/$slug",
						params: { slug: "quickstart" },
						className: "rounded-2xl border border-line bg-surface p-4 text-sm",
						children: "Integrate RelayPass"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/apps/arcade",
						className: "rounded-2xl border border-line bg-surface p-4 text-sm",
						children: "Open reference application"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 flex flex-wrap items-center gap-3 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
							name: "base",
							label: "Base",
							className: "size-5"
						}), " Base Sepolia"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-secondary",
						children: "→"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
							name: "reactive",
							label: "Reactive",
							className: "size-5"
						}), " Reactive Lasna"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-secondary",
						children: "→"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
							name: "ethereum",
							label: "Ethereum",
							className: "size-5"
						}), " Ethereum Sepolia"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-secondary",
				children: "Founders membership. One destination permission. Addresses live under Contracts."
			})
		]
	});
}
var SplitComponent = ConsoleOverview;
//#endregion
export { SplitComponent as component };
