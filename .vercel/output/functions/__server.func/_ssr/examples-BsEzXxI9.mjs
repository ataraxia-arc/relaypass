import { _ as require_jsx_runtime } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as Page } from "./product-v0TQEw-M.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/examples-BsEzXxI9.js
var import_jsx_runtime = require_jsx_runtime();
function ExamplesPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Reference integrations",
		lede: "Applications that consume the deployed AccessController. Copying an example does not register an app.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "max-w-2xl border-t border-line py-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-secondary",
					children: "Ethereum Sepolia"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-2 font-display text-3xl",
					children: "Ether Arcade"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-secondary",
					children: "Standard generation is open. Premium generation calls hasAccess for Founders and reverts without it."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex flex-wrap gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/apps/arcade",
						className: "cta-primary h-11 px-4 text-sm",
						children: "Open Ether Arcade"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs/$slug",
						params: { slug: "reference-app" },
						className: "cta-secondary h-11 px-4 text-sm",
						children: "How it checks access"
					})]
				})
			]
		})
	});
}
var SplitComponent = ExamplesPage;
//#endregion
export { SplitComponent as component };
