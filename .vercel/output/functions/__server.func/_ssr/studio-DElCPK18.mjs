import { i as __toESM } from "../_runtime.mjs";
import { r as DEMO_ISSUER, s as PERMISSIONS } from "./config-Jt85ZP8T.mjs";
import { _ as require_jsx_runtime, v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { a as parseEthToWei, c as syncView, d as useDemoStore, f as useNow, i as formatEth, l as useActor, m as validateDraft, p as useSession, r as formatDuration, t as deriveMembershipStatus } from "./use-app-BgvIuFA4.mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as TextArea, i as Select, n as ConfirmDialog, o as TextInput, r as Notice, t as Button } from "./ui-_aCy4ZcR.mjs";
import { t as CANONICAL } from "./deployment-B-Is2oqd.mjs";
import { a as previewWithdraw, c as readProceeds, d as useLocalService, f as usePublicService, l as setPassPrice, n as previewOriginCall, p as withdrawProceeds, u as setPassSale } from "./use-local-service-C26IKchl.mjs";
import { n as Page, r as PassArt } from "./product-DZEYUDKu.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/studio-DElCPK18.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function issuesForField(issues, field) {
	return issues.filter((issue) => {
		if (field === "name") return /^(Name must|Name needs|A membership with this name)/.test(issue);
		if (field === "description") return issue.startsWith("Description must");
		if (field === "price") return issue.startsWith("Price must") || issue.startsWith("Enter a price");
		if (field === "duration") return issue.startsWith("Duration ");
		return /permission/i.test(issue);
	});
}
function isFieldIssue(issue) {
	return [
		"name",
		"description",
		"price",
		"duration",
		"permissions"
	].some((field) => issuesForField([issue], field).length > 0);
}
function FieldIssues({ id, issues }) {
	if (issues.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		id,
		role: "alert",
		className: "text-sm text-pink",
		children: issues.join(" ")
	});
}
function PublicStudio() {
	const actor = useActor();
	const pub = usePublicService();
	const [product, setProduct] = (0, import_react.useState)("Reading Founders from Base Sepolia.");
	const [issuer, setIssuer] = (0, import_react.useState)(null);
	const [proceeds, setProceeds] = (0, import_react.useState)(null);
	const [review, setReview] = (0, import_react.useState)(null);
	const [note, setNote] = (0, import_react.useState)(null);
	const [lookup, setLookup] = (0, import_react.useState)("");
	const [inspection, setInspection] = (0, import_react.useState)(null);
	const [saleOn, setSaleOn] = (0, import_react.useState)(null);
	const [priceInput, setPriceInput] = (0, import_react.useState)("");
	const [priceReady, setPriceReady] = (0, import_react.useState)(false);
	const [saleReady, setSaleReady] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!pub.service) return;
		let cancelled = false;
		pub.service.getProduct("etherpass-founders").then((item) => {
			if (cancelled || !item) return;
			setIssuer(item.issuer);
			setSaleOn(item.published);
			setProduct(`${formatEth(item.priceWei)} ETH · ${formatDuration(item.durationSeconds)} · sale ${item.published ? "enabled" : "paused"}`);
		}).catch(() => {
			if (!cancelled) setProduct("The registry could not be read.");
		});
		return () => {
			cancelled = true;
		};
	}, [pub.service]);
	(0, import_react.useEffect)(() => {
		if (!pub.ports || !actor.address) return;
		let cancelled = false;
		readProceeds(pub.ports, actor.address).then((amount) => {
			if (!cancelled) setProceeds(`${formatEth(amount)} ETH`);
		}).catch(() => {
			if (!cancelled) setProceeds(null);
		});
		return () => {
			cancelled = true;
		};
	}, [pub.ports, actor.address]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Studio",
		lede: "Issuer tools read the deployed registry. The contract, not this page, decides who can withdraw.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Notice, {
				title: "Founders is the configured product.",
				children: [product, " Creating another pass is not offered here. The coordinator only synchronizes Founders."]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "mt-6 grid gap-3 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-secondary",
						children: "On-chain issuer"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						className: "break-all font-mono text-xs",
						children: issuer ?? "unread"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-secondary",
						children: "Proceeds of the connected wallet"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: actor.address ? proceeds ?? "Reading" : "Connect the issuer wallet" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-secondary",
				children: "Revocation and resync stay unsigned. Each one needs a callback. Price and sale changes do not, and the contract still rejects every wallet that is not the issuer."
			}),
			actor.address ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "line",
					onClick: () => {
						if (!pub.ports) return;
						setReview(null);
						previewWithdraw(pub.ports).then((next) => {
							setReview(`${formatEth(next.amount)} ETH · estimated fee ${formatEth(next.feeWei)} ETH`);
							setNote("Simulation succeeded. Nothing moves until you approve the withdrawal.");
						}).catch((error) => {
							setNote(error instanceof Error ? error.message : "Withdrawal could not be simulated.");
						});
					},
					children: "Review withdrawal"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "mint",
					disabled: !review,
					onClick: () => {
						if (!pub.ports || !review) return;
						setNote("Waiting for wallet approval.");
						previewWithdraw(pub.ports).then(async (next) => {
							const result = await withdrawProceeds(pub.ports, next.amount);
							setNote(result.ok ? `Withdrawal confirmed ${result.data?.operationId}` : result.message ?? "Withdrawal was not confirmed.");
							if (result.ok) {
								setProceeds("0 ETH");
								setReview(null);
							}
						}).catch((error) => {
							setNote(error instanceof Error ? error.message : "Withdrawal could not be simulated.");
						});
					},
					children: "Withdraw proceeds"
				})]
			}) : null,
			review ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-secondary",
				children: review
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 grid max-w-xl gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-2xl",
						children: "Product"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-secondary",
						children: "Price and sale changes are issuer-only and do not ask Reactive for a callback. Another pass cannot become destination access: the coordinator and AccessController accept Founders only."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
						"aria-label": "Next price in test ETH",
						value: priceInput,
						onChange: (event) => {
							setPriceInput(event.target.value);
							setPriceReady(false);
						},
						placeholder: "0.001"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								onClick: () => {
									if (!pub.ports) return;
									const wei = parseEthToWei(priceInput);
									if (wei === null) {
										setNote("Enter a price greater than zero, with at most 6 decimal places.");
										return;
									}
									previewOriginCall(pub.ports, "setPrice", [CANONICAL.foundersPassId, wei], 0n).then((next) => {
										setPriceReady(true);
										setNote(`Price change simulated. Estimated fee ${formatEth(next.feeWei)} test ETH. Nothing was submitted.`);
									}).catch((error) => {
										setPriceReady(false);
										setNote(error instanceof Error ? error.message : "The price change was rejected by the contract.");
									});
								},
								children: "Review price"
							}),
							priceReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "mint",
								onClick: () => {
									if (!pub.ports) return;
									const wei = parseEthToWei(priceInput);
									if (wei === null) return;
									setNote("Waiting for wallet approval of the new price.");
									setPassPrice(pub.ports, wei).then((result) => {
										setPriceReady(false);
										setNote(result.ok ? "Price updated on Base Sepolia." : result.message ?? "The price was not changed.");
									});
								},
								children: "Change price"
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "line",
								disabled: saleOn === null,
								onClick: () => {
									if (!pub.ports || saleOn === null) return;
									previewOriginCall(pub.ports, "setSaleEnabled", [CANONICAL.foundersPassId, !saleOn], 0n).then((next) => {
										setSaleReady(true);
										setNote(`${saleOn ? "Pausing" : "Reopening"} sales simulated. Estimated fee ${formatEth(next.feeWei)} test ETH. Nothing was submitted.`);
									}).catch((error) => {
										setSaleReady(false);
										setNote(error instanceof Error ? error.message : "The sale change was rejected. Only the issuer can sign it.");
									});
								},
								children: saleOn === false ? "Review reopen" : "Review pause"
							}),
							saleReady && saleOn !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "mint",
								onClick: () => {
									if (!pub.ports || saleOn === null) return;
									const next = !saleOn;
									setNote("Waiting for wallet approval of the sale change.");
									setPassSale(pub.ports, next).then((result) => {
										setSaleReady(false);
										if (result.ok) setSaleOn(next);
										setNote(result.ok ? next ? "Sales are enabled on-chain." : "New sales are paused on-chain. Existing memberships are unchanged. Renewal does not use this flag." : result.message ?? "The sale was not changed.");
									});
								},
								children: saleOn ? "Pause new sales" : "Reopen sales"
							}) : null
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-8 grid max-w-xl gap-3",
				onSubmit: (event) => {
					event.preventDefault();
					if (!pub.service || !lookup.startsWith("0x") || lookup.length !== 42) {
						setInspection("Enter a member address.");
						return;
					}
					const member = lookup;
					setInspection("Reading membership.");
					Promise.all([pub.service.getMembership(member, "etherpass-founders"), pub.service.hasAccess(member, "etherpass-founders", "resource-generation")]).then(([membership, allowed]) => {
						if (!membership) {
							setInspection(allowed ? "No origin membership. Destination access returned true." : "No Founders membership. Destination access is false.");
							return;
						}
						const standing = membership.active && membership.expiresAt > Date.now() ? "active" : membership.active ? "expired" : "revoked";
						setInspection(`Origin ${standing}. Version ${membership.version}. Expires ${new Date(membership.expiresAt).toISOString()}. Destination access is ${allowed ? "active" : "not active"}.`);
					}).catch(() => setInspection("The membership could not be read."));
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
					"aria-label": "Member address",
					value: lookup,
					onChange: (event) => setLookup(event.target.value),
					placeholder: "0x"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "line",
					type: "submit",
					children: "Look up member"
				})]
			}),
			inspection ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-secondary",
				children: inspection
			}) : null,
			note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-secondary",
				role: "status",
				children: note
			}) : null
		]
	});
}
function StudioPage() {
	const actor = useActor();
	const products = useDemoStore((state) => state.products).filter((item) => item.issuer === DEMO_ISSUER);
	const memberships = useDemoStore((state) => state.memberships);
	const operations = useDemoStore((state) => state.operations);
	const drafts = useDemoStore((state) => state.drafts);
	const local = useLocalService();
	const [subject, setSubject] = (0, import_react.useState)("");
	const [liveMessage, setLiveMessage] = (0, import_react.useState)(null);
	const [inspection, setInspection] = (0, import_react.useState)(null);
	const [proceedsLabel, setProceedsLabel] = (0, import_react.useState)(null);
	const [confirmRevoke, setConfirmRevoke] = (0, import_react.useState)(false);
	if (!actor.ready) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Studio",
		lede: "Reading the registry.",
		children: null
	});
	if (actor.mode === "live" && local.runtime) {
		const runtime = local.runtime;
		const issuer = Boolean(local.address && local.address.toLowerCase() === runtime.issuer.toLowerCase());
		const inspect = async () => {
			if (!local.service || !subject.startsWith("0x")) {
				setInspection("Enter the member address to inspect.");
				return;
			}
			const member = subject;
			try {
				const membership = await local.service.getMembership(member, "etherpass-founders");
				let access = "destination access is unverified";
				try {
					access = await local.service.hasAccess(member, "etherpass-founders", "resource-generation") ? "destination access is active" : "destination access is not active";
				} catch {
					access = "destination access is unverified";
				}
				setInspection(membership ? `Origin version ${membership.version}, ${membership.revoked ? "revoked" : "active"}. ${access}. The destination stays authoritative until the callback.` : `No origin membership. ${access}.`);
			} catch (error) {
				setInspection(error instanceof Error ? error.message : "The membership could not be read.");
			}
		};
		const act = async (kind) => {
			if (!local.service || !local.address || !issuer || !subject.startsWith("0x")) return;
			const result = kind === "revoke" ? await local.service.revokePass(local.address, subject, "etherpass-founders") : await local.service.resyncMembership(local.address, subject, "etherpass-founders");
			setLiveMessage(result.ok ? `Confirmed ${result.data?.operationId}` : result.message ?? "The transaction was not confirmed.");
			if (result.ok) await inspect();
		};
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
			title: "Studio",
			lede: "Local integration. Issuer authority comes from the registry, not a demonstration switch.",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
					title: issuer ? "This wallet is the Founders issuer." : "This wallet is not the issuer.",
					children: "Publication of new passes is not a contract method. Revocation, resync, and proceeds withdrawal are. Destination revocation stays pending until the callback."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-4 grid gap-1 text-sm text-secondary",
					children: ["Member", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
						"data-testid": "issuer-member",
						value: subject,
						onChange: (event) => setSubject(event.target.value),
						placeholder: "0x"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 flex flex-wrap gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							"data-testid": "issuer-inspect",
							onClick: () => void inspect(),
							children: "Inspect member"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							"data-testid": "issuer-revoke",
							disabled: !issuer,
							onClick: () => setConfirmRevoke(true),
							children: "Revoke membership"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							"data-testid": "issuer-resync",
							disabled: !issuer,
							onClick: () => void act("resync"),
							children: "Resync membership"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							"data-testid": "issuer-proceeds",
							disabled: !issuer || !local.ports,
							onClick: () => {
								if (!local.ports) return;
								readProceeds(local.ports, runtime.issuer).then((amount) => setProceedsLabel(`${formatEth(amount)} ETH`), () => setProceedsLabel("Proceeds could not be read."));
							},
							children: "Read proceeds"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "line",
							"data-testid": "issuer-withdraw",
							disabled: !issuer || !local.ports,
							onClick: () => {
								if (!local.ports) return;
								readProceeds(local.ports, runtime.issuer).then(async (amount) => {
									if (amount === 0n) {
										setLiveMessage("There are no proceeds to withdraw.");
										return;
									}
									const result = await withdrawProceeds(local.ports, amount);
									setLiveMessage(result.ok ? `Withdrawal confirmed ${result.data?.operationId}` : result.message ?? "Withdrawal was not confirmed.");
									if (result.ok) setProceedsLabel("0 ETH");
								});
							},
							children: "Withdraw proceeds"
						})
					]
				}),
				proceedsLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					"data-testid": "issuer-proceeds-value",
					children: proceedsLabel
				}) : null,
				inspection ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					"data-testid": "issuer-inspection",
					children: inspection
				}) : null,
				liveMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					role: "status",
					"data-testid": "issuer-result",
					children: liveMessage
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
					open: confirmRevoke,
					title: "Revoke membership?",
					body: "Origin revocation is recorded now. Destination access remains until the callback. This does not delete crystals already generated.",
					confirmLabel: "Revoke",
					onOpenChange: setConfirmRevoke,
					onConfirm: () => void act("revoke")
				})
			]
		});
	}
	if (actor.mode === "live") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PublicStudio, {});
	if (!actor.isIssuer) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Studio",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, {
			title: "Issuer tools use the demonstration issuer identity.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "text-porcelain",
				onClick: () => useSession.getState().setDemoIdentity("issuer"),
				children: "Switch to demo issuer"
			})
		})
	});
	const members = new Set(memberships.map((item) => item.member)).size;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Studio",
		lede: "Counts come from the demonstration records on this browser. There is no revenue figure because none was collected on-chain.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "grid gap-4 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-line p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-sm text-secondary",
							children: "Published memberships"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "font-display text-4xl",
							children: products.length
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-line p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-sm text-secondary",
							children: "Member records"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "font-display text-4xl",
							children: members
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-line p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-sm text-secondary",
							children: "Drafts"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "font-display text-4xl",
							children: drafts.length
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 flex flex-wrap gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/studio/builder",
					className: "inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian",
					children: "Open builder"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/studio/members",
					"data-testid": "studio-members",
					className: "inline-flex h-11 items-center rounded-md border border-line px-4 text-sm",
					children: "Membership administration"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-10 font-display text-2xl",
				children: "Recent operations"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "mt-3 divide-y divide-line",
				children: [operations.slice(0, 6).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "py-3 text-sm text-secondary",
					children: item.detail
				}, item.id)), operations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "py-3 text-sm text-secondary",
					children: "No operations yet."
				}) : null]
			})
		]
	});
}
var emptyDraft = () => ({
	name: "",
	description: "",
	category: "Gaming",
	priceEth: "0.001",
	durationDays: 30,
	originChainId: 84532,
	destinationChainId: 11155111,
	permissionIds: ["resource-generation"],
	appearance: "spectral"
});
function BuilderPage() {
	const actor = useActor();
	const drafts = useDemoStore((state) => state.drafts);
	const products = useDemoStore((state) => state.products);
	const [draftId, setDraftId] = (0, import_react.useState)(null);
	const [input, setInput] = (0, import_react.useState)(emptyDraft);
	const [message, setMessage] = (0, import_react.useState)(null);
	const [attempted, setAttempted] = (0, import_react.useState)(false);
	const issues = (0, import_react.useMemo)(() => {
		const result = validateDraft(input, products.map((product) => product.id), { publishing: false });
		return result.ok ? [] : result.issues;
	}, [input, products]);
	if (actor.mode !== "demo" || !actor.isIssuer) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Builder",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, { title: "The pass builder is not part of the public registry." })
	});
	const patch = (partial) => setInput((current) => ({
		...current,
		...partial
	}));
	const load = (draft) => {
		setDraftId(draft.id);
		setInput({
			name: draft.name,
			description: draft.description,
			category: draft.category,
			priceEth: draft.priceEth,
			durationDays: draft.durationDays,
			originChainId: draft.originChainId,
			destinationChainId: draft.destinationChainId,
			permissionIds: draft.permissionIds,
			appearance: draft.appearance
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Pass builder",
		lede: "Publishing adds the membership to the demonstration catalog. It does not deploy a contract.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-8 lg:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "grid gap-3",
				onSubmit: (event) => {
					event.preventDefault();
					setAttempted(true);
					const result = useDemoStore.getState().saveDraft(DEMO_ISSUER, draftId, input);
					if (!result.ok) setMessage(issues.includes(result.message) ? null : result.message);
					else {
						setDraftId(result.data.draft.id);
						setMessage("Draft saved in this browser.");
					}
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-sm text-secondary",
						children: [
							"Name",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
								value: input.name,
								"aria-invalid": attempted && issuesForField(issues, "name").length > 0,
								"aria-describedby": attempted && issuesForField(issues, "name").length > 0 ? "draft-name-error" : void 0,
								onChange: (event) => patch({ name: event.target.value })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldIssues, {
								id: "draft-name-error",
								issues: attempted ? issuesForField(issues, "name") : []
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "grid gap-1 text-sm text-secondary",
						children: [
							"Description",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextArea, {
								value: input.description,
								"aria-invalid": attempted && issuesForField(issues, "description").length > 0,
								"aria-describedby": attempted && issuesForField(issues, "description").length > 0 ? "draft-description-error" : void 0,
								onChange: (event) => patch({ description: event.target.value })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldIssues, {
								id: "draft-description-error",
								issues: attempted ? issuesForField(issues, "description") : []
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "grid gap-1 text-sm text-secondary",
							children: ["Category", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								value: input.category,
								onChange: (event) => patch({ category: event.target.value }),
								children: [
									"Gaming",
									"Creators",
									"Applications",
									"Ecosystems"
								].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: item }, item))
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "grid gap-1 text-sm text-secondary",
							children: ["Appearance", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
								value: input.appearance,
								onChange: (event) => patch({ appearance: event.target.value }),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "spectral",
										children: "Spectral"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "mint",
										children: "Mint"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "graphite",
										children: "Graphite"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "grid gap-1 text-sm text-secondary",
							children: [
								"Price (test ETH)",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
									value: input.priceEth,
									"aria-invalid": attempted && issuesForField(issues, "price").length > 0,
									"aria-describedby": attempted && issuesForField(issues, "price").length > 0 ? "draft-price-error" : void 0,
									onChange: (event) => patch({ priceEth: event.target.value })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldIssues, {
									id: "draft-price-error",
									issues: attempted ? issuesForField(issues, "price") : []
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "grid gap-1 text-sm text-secondary",
							children: [
								"Duration (days)",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
									type: "number",
									min: 1,
									max: 365,
									value: input.durationDays,
									"aria-invalid": attempted && issuesForField(issues, "duration").length > 0,
									"aria-describedby": attempted && issuesForField(issues, "duration").length > 0 ? "draft-duration-error" : void 0,
									onChange: (event) => patch({ durationDays: Number(event.target.value) })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldIssues, {
									id: "draft-duration-error",
									issues: attempted ? issuesForField(issues, "duration") : []
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
						className: "grid gap-2",
						"aria-describedby": attempted && issuesForField(issues, "permissions").length > 0 ? "draft-permission-error" : void 0,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
							className: "text-sm text-secondary",
							children: "Permissions"
						}), PERMISSIONS.map((permission) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								className: "mt-1",
								checked: input.permissionIds.includes(permission.id),
								onChange: (event) => {
									const next = event.target.checked ? [...input.permissionIds, permission.id] : input.permissionIds.filter((id) => id !== permission.id);
									patch({ permissionIds: next });
								}
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-porcelain",
								children: permission.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-0.5 block text-secondary",
								children: permission.simulated ? "Simulated and usable." : "Conceptual only."
							})] })]
						}, permission.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldIssues, {
						id: "draft-permission-error",
						issues: attempted ? issuesForField(issues, "permissions") : []
					}),
					attempted && issues.some((issue) => !isFieldIssue(issue)) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "text-sm text-pink",
						role: "alert",
						children: issues.filter((issue) => !isFieldIssue(issue)).map((issue) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: issue }, issue))
					}) : null,
					attempted && issues.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-secondary",
						role: "status",
						children: "Correct the highlighted fields, then save the draft again."
					}) : null,
					message ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-secondary",
						role: "status",
						children: message
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								variant: "solid",
								children: "Save draft"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "mint",
								onClick: () => {
									if (!draftId) {
										setMessage("Save the draft before publishing.");
										return;
									}
									const result = useDemoStore.getState().publishDraft(DEMO_ISSUER, draftId);
									setMessage(result.ok ? "Published to the demonstration catalog. No contract was deployed." : issues.includes(result.message) ? null : result.message);
									if (result.ok) {
										setDraftId(null);
										setInput(emptyDraft());
										setAttempted(false);
									}
								},
								children: "Publish to demo catalog"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "line",
								onClick: () => {
									const blob = new Blob([JSON.stringify(input, null, 2)], { type: "application/json" });
									const url = URL.createObjectURL(blob);
									const anchor = document.createElement("a");
									anchor.href = url;
									anchor.download = "etherpass-draft.json";
									anchor.click();
									URL.revokeObjectURL(url);
								},
								children: "Export JSON"
							})
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PassArt, {
					appearance: input.appearance,
					name: input.name || "Untitled pass"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-secondary",
					children: input.description || "Description appears here."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-8 font-display text-2xl",
					children: "Drafts"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-3 grid gap-2",
					children: [drafts.map((draft) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "text-left text-sm text-porcelain",
							onClick: () => load(draft),
							children: draft.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "text-sm text-secondary",
								onClick: () => useDemoStore.getState().duplicateDraft(DEMO_ISSUER, draft.id),
								children: "Duplicate"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "text-sm text-secondary",
								onClick: () => {
									useDemoStore.getState().deleteDraft(DEMO_ISSUER, draft.id);
									if (draftId === draft.id) {
										setDraftId(null);
										setInput(emptyDraft());
									}
								},
								children: "Delete"
							})]
						})]
					}, draft.id)), drafts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "text-sm text-secondary",
						children: "No drafts saved."
					}) : null]
				})
			] })]
		})
	});
}
function MembersPage() {
	const actor = useActor();
	const now = useNow();
	const [query, setQuery] = (0, import_react.useState)("");
	const [status, setStatus] = (0, import_react.useState)("all");
	const [pending, setPending] = (0, import_react.useState)(null);
	const [note, setNote] = (0, import_react.useState)(null);
	const products = useDemoStore((state) => state.products);
	const memberships = useDemoStore((state) => state.memberships);
	const snapshot = useDemoStore();
	if (!actor.isIssuer || actor.mode !== "demo") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Members",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Notice, { title: "Member administration is not available on the public registry." })
	});
	const ownedIds = new Set(products.filter((product) => product.issuer === actor.address).map((product) => product.id));
	const rows = memberships.filter((membership) => {
		if (!ownedIds.has(membership.passId)) return false;
		if (!membership.member.toLowerCase().includes(query.trim().toLowerCase())) return false;
		const current = deriveMembershipStatus(membership, now);
		return status === "all" || current === status;
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: "Members",
		lede: "Revocation updates origin state immediately and destination access only after synchronization.",
		children: [
			note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-4 text-sm text-secondary",
				children: note
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 grid gap-3 md:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
					value: query,
					onChange: (event) => setQuery(event.target.value),
					placeholder: "Search wallet or demo identity",
					"aria-label": "Search members"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
					value: status,
					onChange: (event) => setStatus(event.target.value),
					"aria-label": "Filter status",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "all",
							children: "All statuses"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "active",
							children: "Active"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "expired",
							children: "Expired"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "revoked",
							children: "Revoked"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "scroll-x",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full min-w-[40rem] text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "text-secondary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 font-medium",
								children: "Member"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 font-medium",
								children: "Pass"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 font-medium",
								children: "Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 font-medium",
								children: "Destination"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-2 font-medium",
								children: "Action"
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((membership) => {
						const view = syncView(snapshot, membership.member, membership.passId, now);
						const current = deriveMembershipStatus(membership, now);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t border-line",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 font-mono",
									children: membership.member
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3",
									children: products.find((product) => product.id === membership.passId)?.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3",
									children: current
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3",
									children: view.destination
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "h-10 rounded-md border border-line px-3 disabled:opacity-40",
										disabled: current === "revoked",
										"data-testid": "revoke-open",
										onClick: () => setPending({
											member: membership.member,
											passId: membership.passId
										}),
										children: "Revoke"
									})
								})
							]
						}, `${membership.member}-${membership.passId}`);
					}) })]
				}), rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-6 text-sm text-secondary",
					children: "No member records match."
				}) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(pending),
				title: "Revoke membership?",
				body: "Origin revocation is recorded now. Destination access remains until synchronization finishes. This cannot be renewed afterward.",
				confirmLabel: "Revoke",
				onOpenChange: (open) => {
					if (!open) setPending(null);
				},
				onConfirm: () => {
					if (!pending || !actor.address) return;
					const result = useDemoStore.getState().revoke(actor.address, pending.member, pending.passId);
					setNote(result.ok ? "Revocation recorded. Destination denial is pending synchronization." : result.message);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-6 text-sm text-secondary",
				children: [
					"Seed prices stay in the catalog. Example: Founders is ",
					formatEth(products[0]?.priceWei ?? 0n),
					" test ETH."
				]
			})
		]
	});
}
//#endregion
export { MembersPage as n, StudioPage as r, BuilderPage as t };
