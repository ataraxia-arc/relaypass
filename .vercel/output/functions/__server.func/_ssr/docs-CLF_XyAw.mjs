import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { b as Link, g as Outlet, p as useRouterState } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Wordmark } from "./mark-Bp9pnUVD.mjs";
import { o as Menu, t as X } from "../_libs/lucide-react.mjs";
import { t as DOC_NAV } from "./docs-article-CIm6_wsk.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/docs-CLF_XyAw.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function DocsLayout() {
	const [open, setOpen] = (0, import_react.useState)(false);
	const path = useRouterState({ select: (state) => state.location.pathname });
	(0, import_react.useEffect)(() => {
		window.scrollTo(0, 0);
	}, [path]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
			className: "sticky top-0 z-20 border-b border-line bg-obsidian/90 backdrop-blur",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "page-gutter mx-auto flex h-14 max-w-[1200px] items-center justify-between",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "hidden items-center gap-6 md:flex",
						"aria-label": "Product",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/",
								className: "text-sm text-secondary",
								children: "Product"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/docs",
								className: "text-sm text-porcelain",
								children: "Docs"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/console",
								className: "cta-primary h-9 px-3 text-sm",
								children: "Open console"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "grid size-10 place-items-center md:hidden",
						"aria-label": "Documentation menu",
						onClick: () => setOpen((value) => !value),
						children: open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-4" })
					})
				]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto grid max-w-[1200px] md:grid-cols-[14rem_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: `${open ? "block" : "hidden"} border-b border-line p-4 md:block md:border-r md:border-b-0`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					className: "grid gap-1",
					"aria-label": "Documentation",
					children: DOC_NAV.map((item) => {
						const href = item.slug ? `/docs/${item.slug}` : "/docs";
						const active = path === href;
						return item.slug ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/docs/$slug",
							params: { slug: item.slug },
							className: active ? "rounded-lg px-3 py-2 text-sm text-porcelain" : "rounded-lg px-3 py-2 text-sm text-secondary",
							onClick: () => setOpen(false),
							children: item.title
						}, href) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/docs",
							className: active ? "rounded-lg px-3 py-2 text-sm text-porcelain" : "rounded-lg px-3 py-2 text-sm text-secondary",
							onClick: () => setOpen(false),
							children: item.title
						}, href);
					})
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				id: "content",
				className: "min-w-0 overflow-x-clip px-5 py-8 pb-24 md:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
			})]
		})]
	});
}
//#endregion
export { DocsLayout as component };
