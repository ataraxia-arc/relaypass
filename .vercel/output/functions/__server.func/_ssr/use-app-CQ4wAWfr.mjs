import { i as __toESM } from "../_runtime.mjs";
import { c as SYNC_DELAY_MS, d as seedProducts, i as ETH_SEPOLIA_ID, n as DELAYED_SYNC_MS, s as PERMISSIONS, t as BASE_SEPOLIA_ID, u as permissionById } from "./config-DuH3pueD.mjs";
import { v as require_react } from "../_libs/@radix-ui/react-accordion+[...].mjs";
import { a as object, i as number, n as array, o as string, r as literal, t as _enum } from "../_libs/zod.mjs";
import { a as useConnection } from "../_libs/wagmi.mjs";
import { n as create, t as persist } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/use-app-CQ4wAWfr.js
var import_react = /* @__PURE__ */ __toESM(require_react());
/** Parse a decimal ETH string into wei. Rejects floats, signs, and more than 6 decimal places. */
function parseEthToWei(input) {
	const value = input.trim();
	if (!/^\d+(\.\d{1,6})?$/.test(value)) return null;
	const [whole, frac = ""] = value.split(".");
	if (whole.length > 7) return null;
	const padded = (frac + "000000000000000000").slice(0, 18);
	try {
		const wei = BigInt(whole) * 10n ** 18n + BigInt(padded);
		if (wei <= 0n) return null;
		return wei;
	} catch {
		return null;
	}
}
function formatEth(wei) {
	const negative = wei < 0n;
	const abs = negative ? -wei : wei;
	const whole = abs / 10n ** 18n;
	const trimmed = (abs % 10n ** 18n).toString().padStart(18, "0").slice(0, 6).replace(/0+$/, "");
	const text = trimmed.length > 0 ? `${whole.toString()}.${trimmed}` : whole.toString();
	return negative ? `-${text}` : text;
}
function formatDuration(seconds) {
	const days = Math.round(seconds / 86400);
	if (days % 30 === 0 && days >= 30) return days / 30 === 1 ? "30 days" : `${days} days`;
	if (days === 1) return "1 day";
	return `${days} days`;
}
function shortAddress(address) {
	if (address.length < 12) return address;
	return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
function remainingLabel(expiresAt, now) {
	const delta = expiresAt - now;
	if (delta <= 0) return "Expired";
	const minutes = Math.floor(delta / 6e4);
	if (minutes < 60) return `${Math.max(1, minutes)}m left`;
	const hours = Math.floor(minutes / 60);
	if (hours < 48) return `${hours}h left`;
	return `${Math.floor(hours / 24)}d left`;
}
function slugify(name) {
	return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}
var draftSchema = object({
	name: string().trim().min(2, "Name must be at least 2 characters.").max(48, "Name must be 48 characters or fewer."),
	description: string().trim().min(12, "Description must be at least 12 characters.").max(400, "Description must be 400 characters or fewer."),
	category: _enum([
		"Gaming",
		"Creators",
		"Applications",
		"Ecosystems"
	]),
	priceEth: string().trim().min(1, "Enter a price."),
	durationDays: number().int().min(1, "Duration must be at least 1 day.").max(365, "Duration cannot exceed 365 days."),
	originChainId: literal(BASE_SEPOLIA_ID, { message: "Demonstration origin is Base Sepolia." }),
	destinationChainId: literal(ETH_SEPOLIA_ID, { message: "Demonstration destination is Ethereum Sepolia." }),
	permissionIds: array(string()).min(1, "Select at least one permission."),
	appearance: _enum([
		"spectral",
		"graphite",
		"mint"
	])
});
function validateDraft(input, existingProductIds, options) {
	const parsed = draftSchema.safeParse(input);
	const issues = [];
	if (!parsed.success) for (const issue of parsed.error.issues) issues.push(issue.message);
	const data = parsed.success ? parsed.data : input;
	const priceWei = parseEthToWei(String(data.priceEth ?? ""));
	if (!priceWei) issues.push("Price must be a positive ETH amount with at most 6 decimal places.");
	if ((data.permissionIds ?? []).filter((id) => !PERMISSIONS.some((permission) => permission.id === id)).length > 0) issues.push("One or more permissions are not supported.");
	const selected = PERMISSIONS.filter((permission) => (data.permissionIds ?? []).includes(permission.id));
	if (options?.publishing && selected.every((permission) => !permission.simulated)) issues.push("Publish requires at least one simulated permission. Conceptual permissions stay in draft.");
	const slug = slugify(String(data.name ?? ""));
	if (!slug) issues.push("Name needs letters or numbers.");
	if (slug && slug !== options?.ignoreSlug && existingProductIds.includes(slug)) issues.push("A membership with this name already exists.");
	const unique = new Set(issues);
	if (!parsed.success || !priceWei || unique.size > 0) return {
		ok: false,
		issues: [...unique]
	};
	return {
		ok: true,
		value: {
			name: data.name.trim(),
			description: data.description.trim(),
			category: data.category,
			priceEth: data.priceEth.trim(),
			priceWei,
			durationDays: data.durationDays,
			durationSeconds: data.durationDays * 86400,
			originChainId: data.originChainId,
			destinationChainId: data.destinationChainId,
			permissionIds: [...new Set(data.permissionIds)],
			appearance: data.appearance,
			slug
		}
	};
}
function createInitialState() {
	return {
		schemaVersion: 1,
		seq: 1,
		clockOffsetMs: 0,
		nextCheckout: "ok",
		nextSync: "normal",
		products: seedProducts(),
		memberships: [],
		entitlements: [],
		syncOps: [],
		operations: [],
		drafts: [],
		balances: {}
	};
}
function deriveMembershipStatus(membership, now) {
	if (membership.revoked || !membership.active) return "revoked";
	if (now >= membership.expiresAt) return "expired";
	return "active";
}
function entitlementUsable(entitlement, now) {
	return entitlement.active && entitlement.syncStatus === "confirmed" && now < entitlement.expiresAt;
}
function nextSeq(state) {
	return {
		state: {
			...state,
			seq: state.seq + 1
		},
		id: state.seq
	};
}
function findProduct(state, passId) {
	return state.products.find((product) => product.id === passId && product.published);
}
function findMembership(state, member, passId) {
	return state.memberships.find((membership) => membership.member === member && membership.passId === passId);
}
function replaceMembership(state, membership) {
	const index = state.memberships.findIndex((item) => item.member === membership.member && item.passId === membership.passId);
	const memberships = state.memberships.slice();
	if (index >= 0) memberships[index] = membership;
	else memberships.push(membership);
	return {
		...state,
		memberships
	};
}
function inFlight(state, member, passId) {
	return state.syncOps.some((op) => op.member === member && op.passId === passId && (op.status === "pending" || op.status === "delayed"));
}
function log(state, record) {
	const issued = nextSeq(state);
	return {
		...issued.state,
		operations: [{
			...record,
			id: `demo-op-${issued.id}`
		}, ...issued.state.operations].slice(0, 80)
	};
}
function scheduleSync(state, input) {
	const intent = state.nextSync;
	const issued = nextSeq({
		...state,
		nextSync: "normal"
	});
	const op = {
		id: `sync-${issued.id}`,
		member: input.member,
		passId: input.passId,
		version: input.version,
		kind: input.kind,
		createdAt: input.now,
		dueAt: input.now + (intent === "delay" ? DELAYED_SYNC_MS : SYNC_DELAY_MS),
		status: intent === "delay" ? "delayed" : "pending",
		forced: intent === "fail" ? "fail" : void 0
	};
	return {
		...issued.state,
		syncOps: [...issued.state.syncOps, op]
	};
}
function applyOp(state, op, now) {
	const membership = findMembership(state, op.member, op.passId);
	const mark = (status, detail, recordStatus) => {
		const syncOps = state.syncOps.map((item) => item.id === op.id ? {
			...item,
			status
		} : item);
		return log({
			...state,
			syncOps
		}, {
			kind: "sync",
			member: op.member,
			passId: op.passId,
			version: op.version,
			at: now,
			status: recordStatus,
			detail
		});
	};
	if (!membership || membership.version !== op.version) return mark("obsolete", "Ignored an obsolete destination update.", "failed");
	if (op.forced === "fail") return mark("failed", "Destination synchronization failed. Origin state was kept.", "failed");
	const permissions = (state.products.find((item) => item.id === op.passId)?.permissions ?? []).filter((permission) => permission.simulated);
	const entitlements = state.entitlements.slice();
	for (const permission of permissions) {
		const next = {
			member: op.member,
			issuer: membership.issuer,
			passId: op.passId,
			permissionId: permission.id,
			destinationChainId: permission.destinationChainId,
			expiresAt: membership.expiresAt,
			active: op.kind !== "revoke",
			version: op.version,
			syncStatus: "confirmed"
		};
		const index = entitlements.findIndex((item) => item.member === next.member && item.passId === next.passId && item.permissionId === next.permissionId);
		if (index >= 0) entitlements[index] = next;
		else entitlements.push(next);
	}
	return {
		...mark("applied", op.kind === "revoke" ? "Destination revocation confirmed." : "Destination permission confirmed.", "confirmed"),
		entitlements
	};
}
function tick(state, now) {
	return state.syncOps.filter((op) => (op.status === "pending" || op.status === "delayed") && op.dueAt <= now).sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)).reduce((current, op) => applyOp(current, op, now), state);
}
function ready(state, now) {
	return tick(state, now);
}
function hasPermission(state, member, permissionId, now) {
	return tick(state, now).entitlements.some((entitlement) => entitlement.member === member && entitlement.permissionId === permissionId && entitlementUsable(entitlement, now));
}
function purchase(state, member, passId, now) {
	let current = ready(state, now);
	const intent = current.nextCheckout;
	if (intent !== "ok") {
		current = {
			...current,
			nextCheckout: "ok"
		};
		const rejected = intent === "reject";
		return {
			ok: false,
			code: rejected ? "REJECTED" : "FAILED",
			message: rejected ? "The demonstration purchase was rejected before any membership was recorded." : "The demonstration purchase failed before any membership was recorded.",
			state: log(current, {
				kind: "purchase",
				member,
				passId,
				at: now,
				status: rejected ? "rejected" : "failed",
				detail: rejected ? "Purchase rejected." : "Purchase failed."
			})
		};
	}
	const product = findProduct(current, passId);
	if (!product) return {
		ok: false,
		code: "UNAVAILABLE",
		message: "This membership is not available.",
		state: current
	};
	const existing = findMembership(current, member, passId);
	if (existing && !existing.revoked) {
		if (deriveMembershipStatus(existing, now) === "active") return {
			ok: false,
			code: "DUPLICATE",
			message: "You already hold an active membership for this pass.",
			state: current
		};
		return {
			ok: false,
			code: "EXPIRED",
			message: "This membership has expired. Renew it instead of purchasing it again.",
			state: current
		};
	}
	if (inFlight(current, member, passId)) return {
		ok: false,
		code: "IN_FLIGHT",
		message: "A synchronization is already in progress for this membership.",
		state: current
	};
	const version = (existing?.version ?? 0) + 1;
	const membership = {
		member,
		issuer: product.issuer,
		passId,
		originChainId: product.originChainId,
		purchasedAt: now,
		expiresAt: now + product.durationSeconds * 1e3,
		active: true,
		revoked: false,
		version
	};
	current = replaceMembership(current, membership);
	current = scheduleSync(current, {
		member,
		passId,
		version,
		kind: "activate",
		now
	});
	current = log(current, {
		kind: "purchase",
		member,
		passId,
		version,
		at: now,
		status: "confirmed",
		detail: "Origin membership recorded. Destination access is not active yet."
	});
	return {
		ok: true,
		data: {
			operationId: current.operations[0]?.id ?? "demo-op",
			version
		},
		state: current
	};
}
function renew(state, member, passId, now) {
	let current = ready(state, now);
	const product = findProduct(current, passId);
	const existing = findMembership(current, member, passId);
	if (!product || !existing) return {
		ok: false,
		code: "NOT_FOUND",
		message: "No membership was found to renew.",
		state: current
	};
	if (existing.revoked) return {
		ok: false,
		code: "REVOKED",
		message: "A revoked membership cannot be renewed.",
		state: current
	};
	if (inFlight(current, member, passId)) return {
		ok: false,
		code: "IN_FLIGHT",
		message: "Wait for the current synchronization before renewing.",
		state: current
	};
	const expiresAt = (deriveMembershipStatus(existing, now) === "expired" ? now : existing.expiresAt) + product.durationSeconds * 1e3;
	const version = existing.version + 1;
	current = replaceMembership(current, {
		...existing,
		expiresAt,
		version,
		active: true,
		revoked: false
	});
	current = scheduleSync(current, {
		member,
		passId,
		version,
		kind: "renew",
		now
	});
	current = log(current, {
		kind: "renew",
		member,
		passId,
		version,
		at: now,
		status: "pending",
		detail: "Origin expiration extended. Destination update is pending."
	});
	return {
		ok: true,
		data: {
			version,
			expiresAt
		},
		state: current
	};
}
function revoke(state, actor, member, passId, now) {
	let current = ready(state, now);
	const existing = findMembership(current, member, passId);
	if (!existing) return {
		ok: false,
		code: "NOT_FOUND",
		message: "No membership was found to revoke.",
		state: current
	};
	if (actor !== existing.issuer) return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "Only the authorized issuer can revoke this membership.",
		state: current
	};
	if (existing.revoked) return {
		ok: false,
		code: "REVOKED",
		message: "This membership is already revoked.",
		state: current
	};
	const version = existing.version + 1;
	current = replaceMembership(current, {
		...existing,
		active: false,
		revoked: true,
		version
	});
	current = scheduleSync(current, {
		member,
		passId,
		version,
		kind: "revoke",
		now
	});
	current = log(current, {
		kind: "revoke",
		member,
		passId,
		version,
		at: now,
		status: "pending",
		detail: "Origin revocation recorded. Destination access may remain until synchronization completes."
	});
	return {
		ok: true,
		data: { version },
		state: current
	};
}
function retrySync(state, member, passId, now) {
	let current = ready(state, now);
	const membership = findMembership(current, member, passId);
	if (!membership) return {
		ok: false,
		code: "NOT_FOUND",
		message: "No membership was found.",
		state: current
	};
	const latest = [...current.syncOps].reverse().find((op) => op.member === member && op.passId === passId);
	if (!latest || latest.status !== "failed" || latest.version !== membership.version) return {
		ok: false,
		code: "INVALID",
		message: "There is no failed synchronization to retry.",
		state: current
	};
	current = scheduleSync(current, {
		member,
		passId,
		version: membership.version,
		kind: latest.kind,
		now
	});
	current = log(current, {
		kind: "retry",
		member,
		passId,
		version: membership.version,
		at: now,
		status: "pending",
		detail: "Synchronization retry scheduled."
	});
	return {
		ok: true,
		data: { version: membership.version },
		state: current
	};
}
function generateResources(state, member, mode, now) {
	const current = ready(state, now);
	if (mode === "premium" && !hasPermission(current, member, "resource-generation", now)) return {
		ok: false,
		code: "NOT_ENTITLED",
		message: "Premium generation requires a confirmed destination entitlement.",
		state: current
	};
	const yielded = mode === "premium" ? 50 : 10;
	const balance = (current.balances[member] ?? 0) + yielded;
	const next = log({
		...current,
		balances: {
			...current.balances,
			[member]: balance
		}
	}, {
		kind: "generate",
		member,
		at: now,
		status: "confirmed",
		detail: mode === "premium" ? "Premium generation." : "Standard generation."
	});
	return {
		ok: true,
		data: {
			balance,
			yielded
		},
		state: next
	};
}
function saveDraft(state, issuer, draftId, input, now) {
	if (issuer !== "0x2222222222222222222222222222222222222222") return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "Only the demonstration issuer can edit membership drafts.",
		state
	};
	const existing = draftId ? state.drafts.find((draft) => draft.id === draftId) : void 0;
	const validated = validateDraft(input, [], { publishing: false });
	if (!validated.ok) return {
		ok: false,
		code: "INVALID",
		message: validated.issues[0] ?? "Draft is invalid.",
		state
	};
	const issued = existing ? {
		state,
		id: 0
	} : nextSeq(state);
	const draft = {
		id: existing?.id ?? `draft-${issued.id}`,
		issuer,
		name: validated.value.name,
		description: validated.value.description,
		category: validated.value.category,
		priceEth: validated.value.priceEth,
		durationDays: validated.value.durationDays,
		originChainId: validated.value.originChainId,
		destinationChainId: validated.value.destinationChainId,
		permissionIds: validated.value.permissionIds,
		appearance: validated.value.appearance,
		updatedAt: now
	};
	const drafts = existing ? issued.state.drafts.map((item) => item.id === existing.id ? draft : item) : [draft, ...issued.state.drafts];
	return {
		ok: true,
		data: { draft },
		state: {
			...issued.state,
			drafts
		}
	};
}
function deleteDraft(state, issuer, draftId) {
	const draft = state.drafts.find((item) => item.id === draftId);
	if (!draft) return {
		ok: false,
		code: "NOT_FOUND",
		message: "Draft not found.",
		state
	};
	if (draft.issuer !== issuer) return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "You cannot delete another issuer's draft.",
		state
	};
	return {
		ok: true,
		data: { id: draftId },
		state: {
			...state,
			drafts: state.drafts.filter((item) => item.id !== draftId)
		}
	};
}
function duplicateDraft(state, issuer, draftId, now) {
	const draft = state.drafts.find((item) => item.id === draftId);
	if (!draft) return {
		ok: false,
		code: "NOT_FOUND",
		message: "Draft not found.",
		state
	};
	if (draft.issuer !== issuer) return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "You cannot duplicate another issuer's draft.",
		state
	};
	const issued = nextSeq(state);
	const copy = {
		...draft,
		id: `draft-${issued.id}`,
		name: `${draft.name} copy`.slice(0, 48),
		updatedAt: now
	};
	return {
		ok: true,
		data: { draft: copy },
		state: {
			...issued.state,
			drafts: [copy, ...issued.state.drafts]
		}
	};
}
function publishDraft(state, issuer, draftId, now) {
	const draft = state.drafts.find((item) => item.id === draftId);
	if (!draft) return {
		ok: false,
		code: "NOT_FOUND",
		message: "Draft not found.",
		state
	};
	if (draft.issuer !== issuer) return {
		ok: false,
		code: "UNAUTHORIZED",
		message: "Only the owning issuer can publish this draft.",
		state
	};
	const validated = validateDraft(draft, state.products.map((product) => product.id), { publishing: true });
	if (!validated.ok) return {
		ok: false,
		code: "INVALID",
		message: validated.issues[0] ?? "Draft cannot be published.",
		state
	};
	const permissions = validated.value.permissionIds.map((id) => permissionById(id)).filter((permission) => Boolean(permission));
	const product = {
		id: validated.value.slug,
		issuer,
		name: validated.value.name,
		description: validated.value.description,
		category: validated.value.category,
		priceWei: validated.value.priceWei,
		durationSeconds: validated.value.durationSeconds,
		originChainId: validated.value.originChainId,
		permissions,
		published: true,
		appearance: validated.value.appearance,
		source: "studio"
	};
	const next = log({
		...state,
		products: [...state.products, product],
		drafts: state.drafts.filter((item) => item.id !== draftId)
	}, {
		kind: "publish",
		member: issuer,
		passId: product.id,
		at: now,
		status: "confirmed",
		detail: "Published into the demonstration catalog. No contract was deployed."
	});
	return {
		ok: true,
		data: { product },
		state: next
	};
}
function syncView(state, member, passId, now) {
	const current = tick(state, now);
	const membership = findMembership(current, member, passId);
	const latest = [...current.syncOps].reverse().find((op) => op.member === member && op.passId === passId && op.status !== "obsolete") ?? null;
	const ents = current.entitlements.filter((item) => item.member === member && item.passId === passId);
	const origin = !membership ? "none" : deriveMembershipStatus(membership, now) === "revoked" ? "revoked" : deriveMembershipStatus(membership, now) === "expired" ? "expired" : "recorded";
	let coordination = "idle";
	if (latest?.status === "pending") coordination = "pending";
	else if (latest?.status === "delayed") coordination = latest.dueAt > now ? "delayed" : "pending";
	else if (latest?.status === "failed") coordination = "failed";
	else if (latest?.status === "applied") coordination = "confirmed";
	let destination = "none";
	if (ents.some((entitlement) => entitlementUsable(entitlement, now))) destination = "confirmed";
	else if (ents.some((entitlement) => entitlement.syncStatus === "confirmed" && !entitlement.active)) destination = "revoked";
	else if (ents.some((entitlement) => entitlement.syncStatus === "confirmed" && now >= entitlement.expiresAt)) destination = "expired";
	else if (coordination === "pending") destination = "pending";
	else if (coordination === "delayed") destination = "delayed";
	else if (coordination === "failed") destination = "failed";
	return {
		origin,
		coordination,
		destination,
		latest,
		retryable: latest?.status === "failed"
	};
}
function dehydrateState(state) {
	return {
		...state,
		products: state.products.map((product) => ({
			...product,
			priceWei: product.priceWei.toString()
		}))
	};
}
function hydrateState(raw) {
	const fallback = createInitialState();
	if (!raw || typeof raw !== "object") return fallback;
	const value = raw;
	if (value.schemaVersion !== 1) return fallback;
	if (!Array.isArray(value.products) || !Array.isArray(value.memberships) || !Array.isArray(value.entitlements)) return fallback;
	try {
		const products = value.products.map((product) => ({
			...product,
			priceWei: BigInt(product.priceWei),
			permissions: Array.isArray(product.permissions) ? product.permissions.map((permission) => permissionById(permission.id) ?? permission) : []
		}));
		return {
			...fallback,
			...value,
			products,
			memberships: value.memberships ?? [],
			entitlements: value.entitlements ?? [],
			syncOps: value.syncOps ?? [],
			operations: value.operations ?? [],
			drafts: value.drafts ?? [],
			balances: value.balances ?? {},
			schemaVersion: 1
		};
	} catch {
		return fallback;
	}
}
function snapshot(state) {
	return {
		schemaVersion: state.schemaVersion,
		seq: state.seq,
		clockOffsetMs: state.clockOffsetMs,
		nextCheckout: state.nextCheckout,
		nextSync: state.nextSync,
		products: state.products,
		memberships: state.memberships,
		entitlements: state.entitlements,
		syncOps: state.syncOps,
		operations: state.operations,
		drafts: state.drafts,
		balances: state.balances
	};
}
function nowOf(state) {
	return Date.now() + state.clockOffsetMs;
}
var memory = /* @__PURE__ */ new Map();
var useDemoStore = create()(persist((set, get) => ({
	...createInitialState(),
	purchase: (member, passId) => {
		const result = purchase(snapshot(get()), member, passId, nowOf(get()));
		set(result.state);
		return result;
	},
	renew: (member, passId) => {
		const result = renew(snapshot(get()), member, passId, nowOf(get()));
		set(result.state);
		return result;
	},
	revoke: (actor, member, passId) => {
		const result = revoke(snapshot(get()), actor, member, passId, nowOf(get()));
		set(result.state);
		return result;
	},
	retrySync: (member, passId) => {
		const result = retrySync(snapshot(get()), member, passId, nowOf(get()));
		set(result.state);
		return result;
	},
	generate: (member, mode) => {
		const result = generateResources(snapshot(get()), member, mode, nowOf(get()));
		set(result.state);
		return result;
	},
	saveDraft: (issuer, draftId, input) => {
		const result = saveDraft(snapshot(get()), issuer, draftId, input, nowOf(get()));
		set(result.state);
		return result;
	},
	deleteDraft: (issuer, draftId) => {
		const result = deleteDraft(snapshot(get()), issuer, draftId);
		set(result.state);
		return result;
	},
	duplicateDraft: (issuer, draftId) => {
		const result = duplicateDraft(snapshot(get()), issuer, draftId, nowOf(get()));
		set(result.state);
		return result;
	},
	publishDraft: (issuer, draftId) => {
		const result = publishDraft(snapshot(get()), issuer, draftId, nowOf(get()));
		set(result.state);
		return result;
	},
	setNextSync: (intent) => set({ nextSync: intent }),
	setNextCheckout: (intent) => set({ nextCheckout: intent }),
	advanceDays: (days) => set({ clockOffsetMs: get().clockOffsetMs + days * 864e5 }),
	alignClockToExpiry: (deltaMs) => {
		const state = get();
		const now = Date.now() + state.clockOffsetMs;
		const expirations = state.memberships.filter((membership) => !membership.revoked).map((membership) => membership.expiresAt);
		if (expirations.length === 0) return false;
		set({ clockOffsetMs: (expirations.filter((expiresAt) => expiresAt >= now).sort((a, b) => a - b)[0] ?? expirations.sort((a, b) => b - a)[0]) + deltaMs - Date.now() });
		return true;
	},
	resetClock: () => set({ clockOffsetMs: 0 }),
	tickNow: () => {
		const current = snapshot(get());
		const next = tick(current, nowOf(current));
		if (next !== current) set(next);
	},
	resetDemo: () => set(createInitialState())
}), {
	name: "etherpass-demo-v1",
	version: 1,
	storage: {
		getItem: (name) => {
			const raw = typeof localStorage === "undefined" ? memory.get(name) : localStorage.getItem(name);
			if (!raw) return null;
			try {
				const parsed = JSON.parse(raw);
				return {
					state: hydrateState(parsed.state),
					version: parsed.version ?? 1
				};
			} catch {
				return null;
			}
		},
		setItem: (name, value) => {
			const raw = JSON.stringify({
				state: dehydrateState(value.state),
				version: value.version ?? 1
			});
			if (typeof localStorage === "undefined") memory.set(name, raw);
			else localStorage.setItem(name, raw);
		},
		removeItem: (name) => {
			if (typeof localStorage === "undefined") memory.delete(name);
			else localStorage.removeItem(name);
		}
	},
	partialize: snapshot
}));
function readSession(raw) {
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw);
		const mode = parsed.state?.mode === "live" ? "live" : "demo";
		const identity = parsed.state?.demoIdentity;
		return {
			state: {
				mode,
				demoIdentity: identity === "issuer" || identity === "other" ? identity : "member"
			},
			version: parsed.version ?? 0
		};
	} catch {
		return null;
	}
}
var useSession = create()(persist((set) => ({
	mode: "demo",
	demoIdentity: "member",
	setMode: (mode) => set({ mode }),
	setDemoIdentity: (demoIdentity) => set({ demoIdentity })
}), {
	name: "etherpass-session-v1",
	storage: {
		getItem: (name) => {
			return readSession(typeof localStorage === "undefined" ? null : localStorage.getItem(name));
		},
		setItem: (name, value) => {
			if (typeof localStorage === "undefined") return;
			localStorage.setItem(name, JSON.stringify(value));
		},
		removeItem: (name) => {
			if (typeof localStorage === "undefined") return;
			localStorage.removeItem(name);
		}
	}
}));
function useHydrated() {
	const [ready, setReady] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const mark = () => {
			if (useDemoStore.persist.hasHydrated() && useSession.persist.hasHydrated()) setReady(true);
		};
		mark();
		const stopDemo = useDemoStore.persist.onFinishHydration(mark);
		const stopSession = useSession.persist.onFinishHydration(mark);
		return () => {
			stopDemo();
			stopSession();
		};
	}, []);
	return ready;
}
function useNow(interval = 1e3) {
	const offset = useDemoStore((state) => state.clockOffsetMs);
	const [wall, setWall] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		const id = window.setInterval(() => setWall(Date.now()), interval);
		return () => window.clearInterval(id);
	}, [interval]);
	return wall + offset;
}
function useDemoClock() {
	const hydrated = useHydrated();
	(0, import_react.useEffect)(() => {
		if (!hydrated) return;
		useDemoStore.getState().tickNow();
		const id = window.setInterval(() => useDemoStore.getState().tickNow(), 500);
		return () => window.clearInterval(id);
	}, [hydrated]);
}
function useActor() {
	const hydrated = useHydrated();
	const address = useConnection().address ?? null;
	const issuer = "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef";
	if (!hydrated) return {
		ready: false,
		mode: "live",
		address: null,
		kind: "none",
		label: "Loading",
		isIssuer: false
	};
	return {
		ready: true,
		mode: "live",
		address,
		kind: address ? "wallet" : "none",
		label: address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "No wallet",
		isIssuer: address?.toLowerCase() === issuer.toLowerCase()
	};
}
//#endregion
export { parseEthToWei as a, syncView as c, useDemoStore as d, useNow as f, formatEth as i, useActor as l, validateDraft as m, entitlementUsable as n, remainingLabel as o, useSession as p, formatDuration as r, shortAddress as s, deriveMembershipStatus as t, useDemoClock as u };
