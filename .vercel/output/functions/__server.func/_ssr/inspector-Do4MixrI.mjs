import { i as __toESM } from "../_runtime.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { dr as isAddress } from "../_libs/@wagmi/core+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { o as TextInput, t as Button } from "./ui-_aCy4ZcR.mjs";
import { n as PREMIUM_GENERATION_ID, o as publicDeployment } from "./deployment-D-TKFthr.mjs";
import { f as usePublicService } from "./use-local-service-D5hHK1FP.mjs";
import { t as CodeBlock } from "./product-v0TQEw-M.mjs";
import { r as TYPESCRIPT_EXAMPLE } from "./integration-examples-CWHKvbns.mjs";
import { i as TabsTrigger, n as TabsContent, r as TabsList, t as Tabs } from "../_libs/radix-ui__react-tabs.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/inspector-Do4MixrI.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var RECORDED_MEMBER = "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef";
var OTHER_ADDRESS = "0x000000000000000000000000000000000000dEaD";
function AccessTool() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "page-gutter mx-auto w-full max-w-3xl py-8 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-3xl",
				children: "Access"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 max-w-xl text-sm text-secondary",
				children: "Read Ethereum Sepolia. No wallet and no transaction."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tabs, {
				defaultValue: "access",
				className: "mt-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, {
						className: "flex gap-2",
						"aria-label": "Inspection",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
							value: "access",
							className: "rounded-full px-4 py-2 text-sm text-secondary data-[state=active]:bg-raised data-[state=active]:text-porcelain",
							children: "Access"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
							value: "membership",
							className: "rounded-full px-4 py-2 text-sm text-secondary data-[state=active]:bg-raised data-[state=active]:text-porcelain",
							children: "Membership"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "access",
						className: "mt-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccessPanel, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "membership",
						className: "mt-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MembershipPanel, {})
					})
				]
			})
		]
	});
}
function Fill({ onPick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-wrap gap-2 text-xs",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "rounded-full border border-line px-3 py-1 text-secondary",
			onClick: () => onPick(RECORDED_MEMBER),
			children: "Recorded member"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "rounded-full border border-line px-3 py-1 text-secondary",
			onClick: () => onPick(OTHER_ADDRESS),
			children: "Another address"
		})]
	});
}
function AccessPanel() {
	const pub = usePublicService();
	const [value, setValue] = (0, import_react.useState)("");
	const [tone, setTone] = (0, import_react.useState)("idle");
	const [detail, setDetail] = (0, import_react.useState)("");
	const label = {
		idle: "No query yet.",
		loading: "Reading access.",
		authorized: "Authorized",
		unauthorized: "Unauthorized",
		expired: "Expired",
		invalid: "That is not an Ethereum address.",
		unavailable: "The access read failed. No result was invented."
	}[tone];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "grid gap-3",
		onSubmit: (event) => {
			event.preventDefault();
			if (!isAddress(value)) {
				setTone("invalid");
				setDetail("");
				return;
			}
			if (!pub.service) {
				setTone("unavailable");
				setDetail("The access controller is not available from this session.");
				return;
			}
			setTone("loading");
			setDetail("");
			const address = value;
			pub.service.getEntitlements(address, "etherpass-founders").then((rows) => {
				const entitlement = rows[0];
				if (!entitlement) {
					setTone("unauthorized");
					setDetail("No destination entitlement for Founders.");
					return;
				}
				const when = new Date(entitlement.expiresAt).toISOString();
				if (entitlement.expiresAt <= Date.now()) {
					setTone("expired");
					setDetail(`Version ${entitlement.version}. Expired ${when}.`);
					return;
				}
				if (entitlement.active) {
					setTone("authorized");
					setDetail(`Version ${entitlement.version}. Expires ${when}.`);
					return;
				}
				setTone("unauthorized");
				setDetail(`Version ${entitlement.version} is stored. hasAccess returned false. Expires ${when}.`);
			}).catch(() => {
				setTone("unavailable");
				setDetail("");
			});
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-secondary",
				children: "Ethereum Sepolia · AccessController · Founders pass 1"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
				"aria-label": "Wallet address",
				value,
				onChange: (event) => setValue(event.target.value),
				placeholder: "0x"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fill, { onPick: setValue }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "mint",
				type: "submit",
				children: "Check access"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: tone === "authorized" ? "text-sm text-mint" : "text-sm text-secondary",
				"data-testid": "access-check",
				children: label
			}),
			detail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-secondary",
				children: detail
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
				className: "text-sm text-secondary",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { children: "Integration" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 break-all font-mono text-xs",
						children: publicDeployment.controller.address
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 break-all font-mono text-xs",
						children: PREMIUM_GENERATION_ID
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeBlock, {
							label: "TypeScript",
							code: TYPESCRIPT_EXAMPLE
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/docs/$slug",
						params: { slug: "integration" },
						className: "mt-3 inline-block text-porcelain",
						children: "Integration guide"
					})
				]
			})
		]
	});
}
function MembershipPanel() {
	const pub = usePublicService();
	const [value, setValue] = (0, import_react.useState)("");
	const [result, setResult] = (0, import_react.useState)("Reads the origin membership and the destination entitlement. It does not send a transaction.");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "grid gap-3",
		onSubmit: (event) => {
			event.preventDefault();
			if (!isAddress(value)) {
				setResult("That is not an Ethereum address.");
				return;
			}
			if (!pub.service) {
				setResult("The registry is not available from this session.");
				return;
			}
			const address = value;
			setResult("Reading membership.");
			Promise.all([pub.service.getMembership(address, "etherpass-founders"), pub.service.getEntitlements(address, "etherpass-founders")]).then(([membership, rows]) => {
				const entitlement = rows[0] ?? null;
				if (!membership && !entitlement) {
					setResult("Membership not found. Destination access is not present.");
					return;
				}
				if (!membership) {
					setResult("Origin membership was not found. Destination state was returned separately and is not treated as origin proof.");
					return;
				}
				const origin = !membership.active ? "Revoked" : membership.expiresAt <= Date.now() ? "Expired" : "Active";
				const dest = !entitlement ? "unavailable" : entitlement.expiresAt <= Date.now() ? "expired" : entitlement.active ? "authorized" : "not authorized";
				let relation = "Data unavailable";
				if (origin === "Expired") relation = "Expired";
				else if (origin === "Revoked") relation = "Revoked";
				else if (!entitlement) relation = "Destination state unavailable";
				else if (entitlement.active && entitlement.version === membership.version) relation = "Synchronized";
				else if (membership.version > entitlement.version) relation = "Destination update pending";
				else relation = "Destination access does not match the origin membership";
				setResult(`Origin ${origin}. Version ${membership.version}. Expires ${new Date(membership.expiresAt).toISOString()}. Destination ${dest}. Version ${entitlement?.version ?? "none"}. ${relation}.`);
			}).catch(() => setResult("The membership read failed. No state was invented."));
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
				"aria-label": "Member address",
				value,
				onChange: (event) => setValue(event.target.value),
				placeholder: "0x"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fill, { onPick: setValue }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "line",
				type: "submit",
				children: "Inspect membership"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-secondary",
				children: result
			})
		]
	});
}
var SplitComponent = AccessTool;
//#endregion
export { SplitComponent as component };
