import { _ as require_jsx_runtime } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { a as DialogOverlay, i as DialogDescription, n as DialogClose, o as DialogPortal, r as DialogContent, s as DialogTitle, t as Dialog } from "../_libs/@radix-ui/react-dialog+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ui-_aCy4ZcR.js
var import_jsx_runtime = require_jsx_runtime();
var variants = {
	solid: "bg-porcelain text-obsidian hover:opacity-90",
	mint: "bg-mint text-obsidian hover:opacity-90",
	ghost: "bg-transparent text-porcelain hover:bg-raised",
	line: "border border-line bg-transparent text-porcelain hover:border-secondary"
};
function Button({ variant = "solid", className, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		className: cn("inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-opacity duration-200 disabled:cursor-not-allowed disabled:opacity-40", variants[variant], className),
		...props
	});
}
function TextInput(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		...props,
		className: cn("h-11 w-full rounded-md border border-line bg-obsidian px-3 text-base text-porcelain placeholder:text-secondary", props.className)
	});
}
function TextArea(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
		...props,
		className: cn("min-h-28 w-full rounded-md border border-line bg-obsidian px-3 py-2 text-base text-porcelain placeholder:text-secondary", props.className)
	});
}
function Select(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
		...props,
		className: cn("h-11 rounded-md border border-line bg-surface px-3 text-base text-porcelain", props.className)
	});
}
function Notice({ title, children, tone = "neutral" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("rounded-md border bg-surface px-4 py-3", tone === "bad" ? "border-pink" : tone === "warn" ? "border-orchid" : "border-line"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "font-medium text-porcelain",
			children: title
		}), children ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-1 text-sm text-secondary",
			children
		}) : null]
	});
}
function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onOpenChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "fixed inset-0 z-40 bg-obsidian/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-surface p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "font-display text-2xl text-porcelain",
					children: title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
					className: "mt-2 text-sm text-secondary",
					children: body
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex justify-end gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							children: "Cancel"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "mint",
						onClick: () => {
							onConfirm();
							onOpenChange(false);
						},
						children: confirmLabel
					})]
				})
			]
		})] })
	});
}
//#endregion
export { TextArea as a, Select as i, ConfirmDialog as n, TextInput as o, Notice as r, Button as t };
