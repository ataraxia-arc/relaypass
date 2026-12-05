import {
  DEMO_ISSUER,
  DELAYED_SYNC_MS,
  PERMISSIONS,
  PREMIUM_YIELD,
  RESOURCE_PERMISSION_ID,
  SCHEMA_VERSION,
  STANDARD_YIELD,
  SYNC_DELAY_MS,
  permissionById,
  seedProducts,
  type Address,
  type Appearance,
  type CheckoutIntent,
  type MembershipProduct,
  type MembershipStatus,
  type PermissionDefinition,
  type SyncIntent,
  type SyncStatus,
} from "./config.ts";
import { validateDraft, type DraftInput } from "./validate.ts";

export interface Membership {
  member: Address;
  issuer: Address;
  passId: string;
  originChainId: number;
  purchasedAt: number;
  expiresAt: number;
  active: boolean;
  revoked: boolean;
  version: number;
}

export interface Entitlement {
  member: Address;
  issuer: Address;
  passId: string;
  permissionId: string;
  destinationChainId: number;
  expiresAt: number;
  active: boolean;
  version: number;
  syncStatus: SyncStatus;
}

export interface SyncOperation {
  id: string;
  member: Address;
  passId: string;
  version: number;
  kind: "activate" | "renew" | "revoke";
  dueAt: number;
  createdAt: number;
  status: "pending" | "delayed" | "failed" | "applied" | "obsolete";
  forced?: "fail";
}

export interface OperationRecord {
  id: string;
  kind: "purchase" | "renew" | "revoke" | "sync" | "retry" | "generate" | "publish";
  member: Address;
  passId?: string;
  version?: number;
  at: number;
  status: "confirmed" | "pending" | "failed" | "rejected";
  detail: string;
}

export interface MembershipDraft {
  id: string;
  issuer: Address;
  name: string;
  description: string;
  category: DraftInput["category"];
  priceEth: string;
  durationDays: number;
  originChainId: number;
  destinationChainId: number;
  permissionIds: string[];
  appearance: Appearance;
  updatedAt: number;
}

export interface DemoState {
  schemaVersion: number;
  seq: number;
  clockOffsetMs: number;
  nextCheckout: CheckoutIntent;
  nextSync: SyncIntent;
  products: MembershipProduct[];
  memberships: Membership[];
  entitlements: Entitlement[];
  syncOps: SyncOperation[];
  operations: OperationRecord[];
  drafts: MembershipDraft[];
  balances: Record<string, number>;
}

export type EngineCode =
  | "UNAVAILABLE"
  | "DUPLICATE"
  | "IN_FLIGHT"
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "REVOKED"
  | "INVALID"
  | "NOT_ENTITLED"
  | "REJECTED"
  | "FAILED"
  | "EXPIRED";

export interface EngineSuccess<T> {
  ok: true;
  data: T;
  state: DemoState;
}

export interface EngineFailure {
  ok: false;
  code: EngineCode;
  message: string;
  state: DemoState;
}

export type EngineResult<T> = EngineSuccess<T> | EngineFailure;

export function createInitialState(): DemoState {
  return {
    schemaVersion: SCHEMA_VERSION,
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
    balances: {},
  };
}

export function nowMs(state: DemoState, wall = Date.now()): number {
  return wall + state.clockOffsetMs;
}

export function deriveMembershipStatus(membership: Membership, now: number): MembershipStatus {
  if (membership.revoked || !membership.active) return "revoked";
  if (now >= membership.expiresAt) return "expired";
  return "active";
}

export function entitlementUsable(entitlement: Entitlement, now: number): boolean {
  return entitlement.active && entitlement.syncStatus === "confirmed" && now < entitlement.expiresAt;
}

function nextSeq(state: DemoState): { state: DemoState; id: number } {
  return { state: { ...state, seq: state.seq + 1 }, id: state.seq };
}

function findProduct(state: DemoState, passId: string): MembershipProduct | undefined {
  return state.products.find((product) => product.id === passId && product.published);
}

function findMembership(state: DemoState, member: Address, passId: string): Membership | undefined {
  return state.memberships.find((membership) => membership.member === member && membership.passId === passId);
}

function replaceMembership(state: DemoState, membership: Membership): DemoState {
  const index = state.memberships.findIndex(
    (item) => item.member === membership.member && item.passId === membership.passId,
  );
  const memberships = state.memberships.slice();
  if (index >= 0) memberships[index] = membership;
  else memberships.push(membership);
  return { ...state, memberships };
}

function inFlight(state: DemoState, member: Address, passId: string): boolean {
  return state.syncOps.some(
    (op) =>
      op.member === member &&
      op.passId === passId &&
      (op.status === "pending" || op.status === "delayed"),
  );
}

function log(state: DemoState, record: Omit<OperationRecord, "id">): DemoState {
  const issued = nextSeq(state);
  return {
    ...issued.state,
    operations: [
      { ...record, id: `demo-op-${issued.id}` },
      ...issued.state.operations,
    ].slice(0, 80),
  };
}

function scheduleSync(
  state: DemoState,
  input: { member: Address; passId: string; version: number; kind: SyncOperation["kind"]; now: number },
): DemoState {
  const intent = state.nextSync;
  const issued = nextSeq({ ...state, nextSync: "normal" });
  const op: SyncOperation = {
    id: `sync-${issued.id}`,
    member: input.member,
    passId: input.passId,
    version: input.version,
    kind: input.kind,
    createdAt: input.now,
    dueAt: input.now + (intent === "delay" ? DELAYED_SYNC_MS : SYNC_DELAY_MS),
    status: intent === "delay" ? "delayed" : "pending",
    forced: intent === "fail" ? "fail" : undefined,
  };
  return { ...issued.state, syncOps: [...issued.state.syncOps, op] };
}

function applyOp(state: DemoState, op: SyncOperation, now: number): DemoState {
  const membership = findMembership(state, op.member, op.passId);
  const mark = (status: SyncOperation["status"], detail: string, recordStatus: OperationRecord["status"]) => {
    const syncOps = state.syncOps.map((item) => (item.id === op.id ? { ...item, status } : item));
    return log({ ...state, syncOps }, {
      kind: "sync",
      member: op.member,
      passId: op.passId,
      version: op.version,
      at: now,
      status: recordStatus,
      detail,
    });
  };

  if (!membership || membership.version !== op.version) {
    return mark("obsolete", "Ignored an obsolete destination update.", "failed");
  }
  if (op.forced === "fail") {
    return mark("failed", "Destination synchronization failed. Origin state was kept.", "failed");
  }

  const product = state.products.find((item) => item.id === op.passId);
  const permissions = (product?.permissions ?? []).filter((permission) => permission.simulated);
  const entitlements = state.entitlements.slice();
  for (const permission of permissions) {
    const next: Entitlement = {
      member: op.member,
      issuer: membership.issuer,
      passId: op.passId,
      permissionId: permission.id,
      destinationChainId: permission.destinationChainId,
      expiresAt: membership.expiresAt,
      active: op.kind !== "revoke",
      version: op.version,
      syncStatus: "confirmed",
    };
    const index = entitlements.findIndex(
      (item) =>
        item.member === next.member && item.passId === next.passId && item.permissionId === next.permissionId,
    );
    if (index >= 0) entitlements[index] = next;
    else entitlements.push(next);
  }
  const synced = mark(
    "applied",
    op.kind === "revoke" ? "Destination revocation confirmed." : "Destination permission confirmed.",
    "confirmed",
  );
  return { ...synced, entitlements };
}

export function tick(state: DemoState, now: number): DemoState {
  const due = state.syncOps
    .filter((op) => (op.status === "pending" || op.status === "delayed") && op.dueAt <= now)
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  return due.reduce((current, op) => applyOp(current, op, now), state);
}

function ready(state: DemoState, now: number): DemoState {
  return tick(state, now);
}

export function hasAccess(
  state: DemoState,
  member: Address,
  passId: string,
  permissionId: string,
  now: number,
): boolean {
  const current = tick(state, now);
  return current.entitlements.some(
    (entitlement) =>
      entitlement.member === member &&
      entitlement.passId === passId &&
      entitlement.permissionId === permissionId &&
      entitlementUsable(entitlement, now),
  );
}

export function hasPermission(state: DemoState, member: Address, permissionId: string, now: number): boolean {
  const current = tick(state, now);
  return current.entitlements.some(
    (entitlement) =>
      entitlement.member === member && entitlement.permissionId === permissionId && entitlementUsable(entitlement, now),
  );
}

export function purchase(
  state: DemoState,
  member: Address,
  passId: string,
  now: number,
): EngineResult<{ operationId: string; version: number }> {
  let current = ready(state, now);
  const intent = current.nextCheckout;
  if (intent !== "ok") {
    current = { ...current, nextCheckout: "ok" };
    const rejected = intent === "reject";
    return {
      ok: false,
      code: rejected ? "REJECTED" : "FAILED",
      message: rejected
        ? "The demonstration purchase was rejected before any membership was recorded."
        : "The demonstration purchase failed before any membership was recorded.",
      state: log(current, {
        kind: "purchase",
        member,
        passId,
        at: now,
        status: rejected ? "rejected" : "failed",
        detail: rejected ? "Purchase rejected." : "Purchase failed.",
      }),
    };
  }

  const product = findProduct(current, passId);
  if (!product) {
    return { ok: false, code: "UNAVAILABLE", message: "This membership is not available.", state: current };
  }
  const existing = findMembership(current, member, passId);
  if (existing && !existing.revoked) {
    const status = deriveMembershipStatus(existing, now);
    if (status === "active") {
      return {
        ok: false,
        code: "DUPLICATE",
        message: "You already hold an active membership for this pass.",
        state: current,
      };
    }
    return {
      ok: false,
      code: "EXPIRED",
      message: "This membership has expired. Renew it instead of purchasing it again.",
      state: current,
    };
  }
  if (inFlight(current, member, passId)) {
    return {
      ok: false,
      code: "IN_FLIGHT",
      message: "A synchronization is already in progress for this membership.",
      state: current,
    };
  }

  const version = (existing?.version ?? 0) + 1;
  const membership: Membership = {
    member,
    issuer: product.issuer,
    passId,
    originChainId: product.originChainId,
    purchasedAt: now,
    expiresAt: now + product.durationSeconds * 1000,
    active: true,
    revoked: false,
    version,
  };
  current = replaceMembership(current, membership);
  current = scheduleSync(current, { member, passId, version, kind: "activate", now });
  current = log(current, {
    kind: "purchase",
    member,
    passId,
    version,
    at: now,
    status: "confirmed",
    detail: "Origin membership recorded. Destination access is not active yet.",
  });
  const operationId = current.operations[0]?.id ?? "demo-op";
  return { ok: true, data: { operationId, version }, state: current };
}

export function renew(
  state: DemoState,
  member: Address,
  passId: string,
  now: number,
): EngineResult<{ version: number; expiresAt: number }> {
  let current = ready(state, now);
  const product = findProduct(current, passId);
  const existing = findMembership(current, member, passId);
  if (!product || !existing) {
    return { ok: false, code: "NOT_FOUND", message: "No membership was found to renew.", state: current };
  }
  if (existing.revoked) {
    return {
      ok: false,
      code: "REVOKED",
      message: "A revoked membership cannot be renewed.",
      state: current,
    };
  }
  if (inFlight(current, member, passId)) {
    return {
      ok: false,
      code: "IN_FLIGHT",
      message: "Wait for the current synchronization before renewing.",
      state: current,
    };
  }
  const status = deriveMembershipStatus(existing, now);
  const base = status === "expired" ? now : existing.expiresAt;
  const expiresAt = base + product.durationSeconds * 1000;
  const version = existing.version + 1;
  current = replaceMembership(current, { ...existing, expiresAt, version, active: true, revoked: false });
  current = scheduleSync(current, { member, passId, version, kind: "renew", now });
  current = log(current, {
    kind: "renew",
    member,
    passId,
    version,
    at: now,
    status: "pending",
    detail: "Origin expiration extended. Destination update is pending.",
  });
  return { ok: true, data: { version, expiresAt }, state: current };
}

export function revoke(
  state: DemoState,
  actor: Address,
  member: Address,
  passId: string,
  now: number,
): EngineResult<{ version: number }> {
  let current = ready(state, now);
  const existing = findMembership(current, member, passId);
  if (!existing) {
    return { ok: false, code: "NOT_FOUND", message: "No membership was found to revoke.", state: current };
  }
  if (actor !== existing.issuer) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      message: "Only the authorized issuer can revoke this membership.",
      state: current,
    };
  }
  if (existing.revoked) {
    return { ok: false, code: "REVOKED", message: "This membership is already revoked.", state: current };
  }
  const version = existing.version + 1;
  current = replaceMembership(current, { ...existing, active: false, revoked: true, version });
  current = scheduleSync(current, { member, passId, version, kind: "revoke", now });
  current = log(current, {
    kind: "revoke",
    member,
    passId,
    version,
    at: now,
    status: "pending",
    detail: "Origin revocation recorded. Destination access may remain until synchronization completes.",
  });
  return { ok: true, data: { version }, state: current };
}

export function retrySync(
  state: DemoState,
  member: Address,
  passId: string,
  now: number,
): EngineResult<{ version: number }> {
  let current = ready(state, now);
  const membership = findMembership(current, member, passId);
  if (!membership) {
    return { ok: false, code: "NOT_FOUND", message: "No membership was found.", state: current };
  }
  const latest = [...current.syncOps].reverse().find((op) => op.member === member && op.passId === passId);
  if (!latest || latest.status !== "failed" || latest.version !== membership.version) {
    return {
      ok: false,
      code: "INVALID",
      message: "There is no failed synchronization to retry.",
      state: current,
    };
  }
  current = scheduleSync(current, {
    member,
    passId,
    version: membership.version,
    kind: latest.kind,
    now,
  });
  current = log(current, {
    kind: "retry",
    member,
    passId,
    version: membership.version,
    at: now,
    status: "pending",
    detail: "Synchronization retry scheduled.",
  });
  return { ok: true, data: { version: membership.version }, state: current };
}

export function generateResources(
  state: DemoState,
  member: Address,
  mode: "standard" | "premium",
  now: number,
): EngineResult<{ balance: number; yielded: number }> {
  const current = ready(state, now);
  if (mode === "premium" && !hasPermission(current, member, RESOURCE_PERMISSION_ID, now)) {
    return {
      ok: false,
      code: "NOT_ENTITLED",
      message: "Premium generation requires a confirmed destination entitlement.",
      state: current,
    };
  }
  const yielded = mode === "premium" ? PREMIUM_YIELD : STANDARD_YIELD;
  const balance = (current.balances[member] ?? 0) + yielded;
  const next = log(
    { ...current, balances: { ...current.balances, [member]: balance } },
    {
      kind: "generate",
      member,
      at: now,
      status: "confirmed",
      detail: mode === "premium" ? "Premium generation." : "Standard generation.",
    },
  );
  return { ok: true, data: { balance, yielded }, state: next };
}

export function saveDraft(
  state: DemoState,
  issuer: Address,
  draftId: string | null,
  input: DraftInput,
  now: number,
): EngineResult<{ draft: MembershipDraft }> {
  if (issuer !== DEMO_ISSUER) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      message: "Only the demonstration issuer can edit membership drafts.",
      state,
    };
  }
  const existing = draftId ? state.drafts.find((draft) => draft.id === draftId) : undefined;
  const validated = validateDraft(input, [], { publishing: false });
  if (!validated.ok) {
    return { ok: false, code: "INVALID", message: validated.issues[0] ?? "Draft is invalid.", state };
  }
  const issued = existing ? { state, id: 0 } : nextSeq(state);
  const draft: MembershipDraft = {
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
    updatedAt: now,
  };
  const drafts = existing
    ? issued.state.drafts.map((item) => (item.id === existing.id ? draft : item))
    : [draft, ...issued.state.drafts];
  return { ok: true, data: { draft }, state: { ...issued.state, drafts } };
}

export function deleteDraft(state: DemoState, issuer: Address, draftId: string): EngineResult<{ id: string }> {
  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft) return { ok: false, code: "NOT_FOUND", message: "Draft not found.", state };
  if (draft.issuer !== issuer) {
    return { ok: false, code: "UNAUTHORIZED", message: "You cannot delete another issuer's draft.", state };
  }
  return {
    ok: true,
    data: { id: draftId },
    state: { ...state, drafts: state.drafts.filter((item) => item.id !== draftId) },
  };
}

export function duplicateDraft(
  state: DemoState,
  issuer: Address,
  draftId: string,
  now: number,
): EngineResult<{ draft: MembershipDraft }> {
  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft) return { ok: false, code: "NOT_FOUND", message: "Draft not found.", state };
  if (draft.issuer !== issuer) {
    return { ok: false, code: "UNAUTHORIZED", message: "You cannot duplicate another issuer's draft.", state };
  }
  const issued = nextSeq(state);
  const copy: MembershipDraft = {
    ...draft,
    id: `draft-${issued.id}`,
    name: `${draft.name} copy`.slice(0, 48),
    updatedAt: now,
  };
  return { ok: true, data: { draft: copy }, state: { ...issued.state, drafts: [copy, ...issued.state.drafts] } };
}

export function publishDraft(
  state: DemoState,
  issuer: Address,
  draftId: string,
  now: number,
): EngineResult<{ product: MembershipProduct }> {
  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft) return { ok: false, code: "NOT_FOUND", message: "Draft not found.", state };
  if (draft.issuer !== issuer) {
    return { ok: false, code: "UNAUTHORIZED", message: "Only the owning issuer can publish this draft.", state };
  }
  const validated = validateDraft(draft, state.products.map((product) => product.id), { publishing: true });
  if (!validated.ok) {
    return { ok: false, code: "INVALID", message: validated.issues[0] ?? "Draft cannot be published.", state };
  }
  const permissions = validated.value.permissionIds
    .map((id) => permissionById(id))
    .filter((permission): permission is PermissionDefinition => Boolean(permission));
  const product: MembershipProduct = {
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
    source: "studio",
  };
  const next = log(
    {
      ...state,
      products: [...state.products, product],
      drafts: state.drafts.filter((item) => item.id !== draftId),
    },
    {
      kind: "publish",
      member: issuer,
      passId: product.id,
      at: now,
      status: "confirmed",
      detail: "Published into the demonstration catalog. No contract was deployed.",
    },
  );
  return { ok: true, data: { product }, state: next };
}

export interface SyncView {
  origin: "none" | "recorded" | "expired" | "revoked";
  coordination: "idle" | "pending" | "delayed" | "failed" | "confirmed";
  destination: "none" | "pending" | "delayed" | "failed" | "confirmed" | "expired" | "revoked";
  latest: SyncOperation | null;
  /** True when the newest sync for this membership failed and can be retried without a new purchase. */
  retryable: boolean;
}

export function syncView(state: DemoState, member: Address, passId: string, now: number): SyncView {
  const current = tick(state, now);
  const membership = findMembership(current, member, passId);
  const latest =
    [...current.syncOps].reverse().find((op) => op.member === member && op.passId === passId && op.status !== "obsolete") ??
    null;
  const ents = current.entitlements.filter((item) => item.member === member && item.passId === passId);
  const origin = !membership
    ? "none"
    : deriveMembershipStatus(membership, now) === "revoked"
      ? "revoked"
      : deriveMembershipStatus(membership, now) === "expired"
        ? "expired"
        : "recorded";

  let coordination: SyncView["coordination"] = "idle";
  if (latest?.status === "pending") coordination = "pending";
  else if (latest?.status === "delayed") coordination = latest.dueAt > now ? "delayed" : "pending";
  else if (latest?.status === "failed") coordination = "failed";
  else if (latest?.status === "applied") coordination = "confirmed";

  let destination: SyncView["destination"] = "none";
  if (ents.some((entitlement) => entitlementUsable(entitlement, now))) destination = "confirmed";
  else if (ents.some((entitlement) => entitlement.syncStatus === "confirmed" && !entitlement.active)) destination = "revoked";
  else if (ents.some((entitlement) => entitlement.syncStatus === "confirmed" && now >= entitlement.expiresAt))
    destination = "expired";
  else if (coordination === "pending") destination = "pending";
  else if (coordination === "delayed") destination = "delayed";
  else if (coordination === "failed") destination = "failed";

  return { origin, coordination, destination, latest, retryable: latest?.status === "failed" };
}

export function dehydrateState(state: DemoState): unknown {
  return {
    ...state,
    products: state.products.map((product) => ({ ...product, priceWei: product.priceWei.toString() })),
  };
}

export function hydrateState(raw: unknown): DemoState {
  const fallback = createInitialState();
  if (!raw || typeof raw !== "object") return fallback;
  const value = raw as Partial<DemoState> & { products?: Array<MembershipProduct & { priceWei: string | bigint }> };
  if (value.schemaVersion !== SCHEMA_VERSION) return fallback;
  if (!Array.isArray(value.products) || !Array.isArray(value.memberships) || !Array.isArray(value.entitlements)) {
    return fallback;
  }
  try {
    const products = value.products.map((product) => ({
      ...product,
      priceWei: BigInt(product.priceWei),
      permissions: Array.isArray(product.permissions)
        ? product.permissions.map((permission) => permissionById(permission.id) ?? permission)
        : [],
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
      schemaVersion: SCHEMA_VERSION,
    };
  } catch {
    return fallback;
  }
}

export function roundTripState(state: DemoState): DemoState {
  return hydrateState(JSON.parse(JSON.stringify(dehydrateState(state))));
}

export function blankDraft(now: number): MembershipDraft {
  return {
    id: "",
    issuer: DEMO_ISSUER,
    name: "",
    description: "",
    category: "Gaming",
    priceEth: "0.001",
    durationDays: 30,
    originChainId: 84532,
    destinationChainId: 11155111,
    permissionIds: [RESOURCE_PERMISSION_ID],
    appearance: "spectral",
    updatedAt: now,
  };
}

export { PERMISSIONS };
