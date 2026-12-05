import { _ as require_jsx_runtime } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/mark-B2gmSeP-.js
var import_jsx_runtime = require_jsx_runtime();
/** Optically balanced three-layer pass. Not a ring, not a letterform. */
function Mark({ className, title }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 40 40",
		className,
		role: title ? "img" : "presentation",
		"aria-hidden": title ? void 0 : true,
		"aria-label": title,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				width: "40",
				height: "40",
				rx: "10",
				fill: "#090A0F"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "6.2",
				y: "16.4",
				width: "20.4",
				height: "12.6",
				rx: "2.6",
				fill: "none",
				stroke: "#E15CC2",
				strokeWidth: "1.45"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "9.2",
				y: "13.2",
				width: "20.4",
				height: "12.6",
				rx: "2.6",
				fill: "none",
				stroke: "#3F66ED",
				strokeWidth: "1.45"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "12.2",
				y: "10",
				width: "20.4",
				height: "12.6",
				rx: "2.6",
				fill: "#03F2D8",
				fillOpacity: "0.08",
				stroke: "#03F2D8",
				strokeWidth: "1.6"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M16.2 16.2h8.2",
				stroke: "#F5F7FA",
				strokeWidth: "1.2",
				strokeLinecap: "round",
				opacity: "0.9"
			})
		]
	});
}
function Wordmark({ className, to = "/", compact = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		className: cn("inline-flex items-center gap-2.5 text-porcelain", className),
		"aria-label": "relaypass home",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, { className: compact ? "size-8 shrink-0" : "size-10 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: cn("font-display tracking-tight", compact ? "text-lg" : "text-[1.35rem]"),
			children: ["relaypass", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-mint",
				children: "."
			})]
		})]
	});
}
//#endregion
export { Wordmark as t };
