import { _ as require_jsx_runtime } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as SpectralPass } from "./product-DZEYUDKu.mjs";
import { r as StudioPage } from "./studio-DElCPK18.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/memberships-D1L3Yz5c.js
var import_jsx_runtime = require_jsx_runtime();
function MembershipsRoute() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "page-gutter mx-auto max-w-6xl pt-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/passes/$passId",
			params: { passId: "etherpass-founders" },
			"data-testid": "pass-etherpass-founders",
			className: "grid max-w-3xl items-center gap-4 md:grid-cols-[12rem_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SpectralPass, {
				label: "Founders",
				className: "h-36"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-3xl",
				children: "RelayPass Founders"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-secondary",
				children: "New memberships are temporarily unavailable."
			})] })]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StudioPage, {})] });
}
//#endregion
export { MembershipsRoute as component };
