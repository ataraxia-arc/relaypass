import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEMO_ISSUER,
  DEMO_MEMBER,
  DEMO_OTHER,
  DELAYED_SYNC_MS,
  FOUNDERS_ID,
  PREMIUM_YIELD,
  RESOURCE_PERMISSION_ID,
  STANDARD_YIELD,
  SYNC_DELAY_MS,
} from "./config.ts";
import {
  createInitialState,
  deriveMembershipStatus,
  duplicateDraft,
  generateResources,
  hasAccess,
  hasPermission,
  hydrateState,
  publishDraft,
  purchase,
  renew,
  retrySync,
  revoke,
  roundTripState,
  saveDraft,
  syncView,
  tick,
  type DemoState,
} from "./engine.ts";
import { formatEth, parseEthToWei } from "./money.ts";
import { validateDraft } from "./validate.ts";
import { livePurchase, contractsConfigured } from "../services/blockchain.ts";

const T0 = 1_700_000_000_000;

function bought(state = createInitialState(), at = T0) {
  const result = purchase(state, DEMO_MEMBER, FOUNDERS_ID, at);
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("purchase failed");
  return result.state;
}

describe("money and draft validation", () => {
  it("parses precise wei and rejects bad prices", () => {
    assert.equal(parseEthToWei("0.001"), 1_000_000_000_000_000n);
    assert.equal(formatEth(1_000_000_000_000_000n), "0.001");
    assert.equal(parseEthToWei("0"), null);
    assert.equal(parseEthToWei("-1"), null);
    assert.equal(parseEthToWei("0.0000001"), null);
    assert.equal(parseEthToWei("1.2.3"), null);
    assert.equal(parseEthToWei("0.25"), 250_000_000_000_000_000n);
  });

  it("rejects invalid duration, permissions, and duplicate names", () => {
    const bad = validateDraft(
      {
        name: "x",
        description: "too short",
        category: "Gaming",
        priceEth: "0",
        durationDays: 0,
        originChainId: 1,
        destinationChainId: 1,
        permissionIds: [],
        appearance: "spectral",
      },
      [],
      { publishing: true },
    );
    assert.equal(bad.ok, false);
    const conceptual = validateDraft(
      {
        name: "Concept only",
        description: "A conceptual permission that cannot be published alone.",
        category: "Creators",
        priceEth: "0.01",
        durationDays: 14,
        originChainId: 84532,
        destinationChainId: 11155111,
        permissionIds: ["creator-library"],
        appearance: "graphite",
      },
      [],
      { publishing: true },
    );
    assert.equal(conceptual.ok, false);
    if (!conceptual.ok) assert.match(conceptual.issues.join(" "), /simulated permission/);
    const clash = validateDraft(
      {
        name: "EtherPass Founders",
        description: "This name is already present in the catalog.",
        category: "Ecosystems",
        priceEth: "0.002",
        durationDays: 10,
        originChainId: 84532,
        destinationChainId: 11155111,
        permissionIds: [RESOURCE_PERMISSION_ID],
        appearance: "spectral",
      },
      [FOUNDERS_ID],
      { publishing: true },
    );
    assert.equal(clash.ok, false);
  });
});

describe("membership lifecycle", () => {
  it("keeps destination access closed until synchronization", () => {
    const state = bought();
    assert.equal(hasAccess(state, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + 1000), false);
    const view = syncView(state, DEMO_MEMBER, FOUNDERS_ID, T0 + 1000);
    assert.equal(view.origin, "recorded");
    assert.equal(view.destination, "pending");
    const active = tick(state, T0 + SYNC_DELAY_MS);
    assert.equal(hasAccess(active, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS), true);
    assert.equal(syncView(active, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS).destination, "confirmed");
  });

  it("rejects a duplicate purchase and isolates accounts", () => {
    const state = tick(bought(), T0 + SYNC_DELAY_MS);
    const again = purchase(state, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 1);
    assert.equal(again.ok, false);
    if (!again.ok) assert.equal(again.code, "DUPLICATE");
    assert.equal(hasAccess(state, DEMO_OTHER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS), false);
    const guest = generateResources(state, DEMO_OTHER, "standard", T0 + SYNC_DELAY_MS);
    assert.equal(guest.ok, true);
    if (guest.ok) assert.equal(guest.state.balances[DEMO_MEMBER] ?? 0, 0);
  });

  it("renews from the existing expiration, then from now once expired", () => {
    const state = tick(bought(), T0 + SYNC_DELAY_MS);
    const membership = state.memberships[0]!;
    const renewed = renew(state, DEMO_MEMBER, FOUNDERS_ID, membership.expiresAt - 5_000);
    assert.equal(renewed.ok, true);
    if (!renewed.ok) return;
    assert.equal(renewed.data.expiresAt, membership.expiresAt + state.products[0]!.durationSeconds * 1000);
    assert.equal(renewed.data.version, membership.version + 1);
    const beforeSync = T0 + SYNC_DELAY_MS + 10;
    const mid = renew(tick(bought(), beforeSync), DEMO_MEMBER, FOUNDERS_ID, beforeSync);
    assert.equal(mid.ok, true);
    if (!mid.ok) return;
    assert.equal(hasAccess(mid.state, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, beforeSync), true);
    const synced = tick(mid.state, beforeSync + SYNC_DELAY_MS);
    const ent = synced.entitlements.find((item) => item.member === DEMO_MEMBER)!;
    assert.equal(ent.expiresAt, mid.data.expiresAt);
    assert.equal(ent.version, mid.data.version);

    const expiredAt = membership.expiresAt + 1;
    const expired = tick(bought(), expiredAt);
    assert.equal(deriveMembershipStatus(expired.memberships[0]!, expiredAt), "expired");
    assert.equal(hasPermission(expired, DEMO_MEMBER, RESOURCE_PERMISSION_ID, expiredAt), false);
    const restarted = renew(expired, DEMO_MEMBER, FOUNDERS_ID, expiredAt);
    assert.equal(restarted.ok, true);
    if (restarted.ok) assert.equal(restarted.data.expiresAt, expiredAt + expired.products[0]!.durationSeconds * 1000);
  });

  it("lets destination access linger during revocation, then denies it", () => {
    const state = tick(bought(), T0 + SYNC_DELAY_MS);
    const denied = revoke(state, DEMO_MEMBER, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 50);
    assert.equal(denied.ok, false);
    if (!denied.ok) assert.equal(denied.code, "UNAUTHORIZED");
    const pending = revoke(state, DEMO_ISSUER, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 50);
    assert.equal(pending.ok, true);
    if (!pending.ok) return;
    assert.equal(
      hasAccess(pending.state, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS + 80),
      true,
    );
    assert.equal(syncView(pending.state, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 80).destination, "confirmed");
    const done = tick(pending.state, T0 + SYNC_DELAY_MS + 50 + SYNC_DELAY_MS);
    assert.equal(hasPermission(done, DEMO_MEMBER, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS + 50 + SYNC_DELAY_MS), false);
    assert.equal(
      syncView(done, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 50 + SYNC_DELAY_MS).destination,
      "revoked",
    );
  });

  it("ignores obsolete destination updates", () => {
    const purchased = bought();
    const revoked = revoke(purchased, DEMO_ISSUER, DEMO_MEMBER, FOUNDERS_ID, T0 + 500);
    assert.equal(revoked.ok, true);
    if (!revoked.ok) return;
    const afterOld = tick(revoked.state, T0 + SYNC_DELAY_MS);
    assert.equal(hasAccess(afterOld, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS), false);
    assert.equal(afterOld.syncOps.some((op) => op.version === 1 && op.status === "obsolete"), true);
    const finished = tick(afterOld, T0 + 500 + SYNC_DELAY_MS);
    assert.equal(hasPermission(finished, DEMO_MEMBER, RESOURCE_PERMISSION_ID, T0 + 500 + SYNC_DELAY_MS), false);
    const replay: DemoState = {
      ...finished,
      syncOps: finished.syncOps.map((op) =>
        op.version === 1 ? { ...op, status: "pending", dueAt: T0 + 500 + SYNC_DELAY_MS } : op,
      ),
    };
    const ignored = tick(replay, T0 + 500 + SYNC_DELAY_MS);
    assert.equal(hasPermission(ignored, DEMO_MEMBER, RESOURCE_PERMISSION_ID, T0 + 500 + SYNC_DELAY_MS), false);
    assert.equal(ignored.memberships[0]?.version, 2);
  });

  it("supports delayed and failed synchronization with retry", () => {
    const delayed = purchase({ ...createInitialState(), nextSync: "delay" }, DEMO_MEMBER, FOUNDERS_ID, T0);
    assert.equal(delayed.ok, true);
    if (!delayed.ok) return;
    assert.equal(syncView(delayed.state, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 10).coordination, "delayed");
    assert.equal(hasAccess(delayed.state, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS + 10), false);
    const later = tick(delayed.state, T0 + DELAYED_SYNC_MS);
    assert.equal(hasAccess(later, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + DELAYED_SYNC_MS), true);

    const failed = purchase({ ...createInitialState(), nextSync: "fail" }, DEMO_MEMBER, FOUNDERS_ID, T0);
    assert.equal(failed.ok, true);
    if (!failed.ok) return;
    const broken = tick(failed.state, T0 + SYNC_DELAY_MS);
    assert.equal(syncView(broken, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS).destination, "failed");
    assert.equal(syncView(broken, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS).retryable, true);
    assert.equal(hasPermission(broken, DEMO_MEMBER, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS), false);
    const retried = retrySync(broken, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 5);
    assert.equal(retried.ok, true);
    if (!retried.ok) return;
    const fixed = tick(retried.state, T0 + SYNC_DELAY_MS + 5 + SYNC_DELAY_MS);
    assert.equal(hasAccess(fixed, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS + 5 + SYNC_DELAY_MS), true);

    const active = tick(purchase(createInitialState(), DEMO_MEMBER, FOUNDERS_ID, T0).state, T0 + SYNC_DELAY_MS);
    const renewFail = renew({ ...active, nextSync: "fail" }, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 10);
    assert.equal(renewFail.ok, true);
    if (!renewFail.ok) return;
    const stalled = tick(renewFail.state, T0 + SYNC_DELAY_MS + 10 + SYNC_DELAY_MS);
    const stalledView = syncView(stalled, DEMO_MEMBER, FOUNDERS_ID, T0 + SYNC_DELAY_MS + 10 + SYNC_DELAY_MS);
    assert.equal(stalledView.destination, "confirmed");
    assert.equal(stalledView.retryable, true);
    assert.equal(hasPermission(stalled, DEMO_MEMBER, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS + 10 + SYNC_DELAY_MS), true);
    assert.equal(stalled.entitlements[0]?.expiresAt, active.entitlements[0]?.expiresAt);
  });

  it("rejects checkout before origin state changes", () => {
    const rejected = purchase({ ...createInitialState(), nextCheckout: "reject" }, DEMO_MEMBER, FOUNDERS_ID, T0);
    assert.equal(rejected.ok, false);
    if (!rejected.ok) assert.equal(rejected.code, "REJECTED");
    assert.equal(rejected.state.memberships.length, 0);
    assert.equal(rejected.state.nextCheckout, "ok");
  });
});

describe("arcade, studio, persistence, live mode", () => {
  it("blocks premium generation until the destination entitlement exists", () => {
    const state = bought();
    const denied = generateResources(state, DEMO_MEMBER, "premium", T0 + 100);
    assert.equal(denied.ok, false);
    if (!denied.ok) assert.equal(denied.code, "NOT_ENTITLED");
    const standard = generateResources(state, DEMO_MEMBER, "standard", T0 + 100);
    assert.equal(standard.ok, true);
    if (standard.ok) assert.equal(standard.data.yielded, STANDARD_YIELD);
    const active = tick(state, T0 + SYNC_DELAY_MS);
    const premium = generateResources(active, DEMO_MEMBER, "premium", T0 + SYNC_DELAY_MS);
    assert.equal(premium.ok, true);
    if (premium.ok) {
      assert.equal(premium.data.yielded, PREMIUM_YIELD);
      assert.equal(premium.data.balance, PREMIUM_YIELD);
    }
    const expiredAt = active.memberships[0]!.expiresAt + 1;
    const expired = generateResources(active, DEMO_MEMBER, "premium", expiredAt);
    assert.equal(expired.ok, false);
  });

  it("publishes a valid studio draft into the shared catalog", () => {
    const draft = saveDraft(
      createInitialState(),
      DEMO_ISSUER,
      null,
      {
        name: "Atelier Hours",
        description: "A studio-published gaming membership for the demonstration catalog.",
        category: "Gaming",
        priceEth: "0.004",
        durationDays: 12,
        originChainId: 84532,
        destinationChainId: 11155111,
        permissionIds: [RESOURCE_PERMISSION_ID, "creator-library"],
        appearance: "graphite",
      },
      T0,
    );
    assert.equal(draft.ok, true);
    if (!draft.ok) return;
    const published = publishDraft(draft.state, DEMO_ISSUER, draft.data.draft.id, T0 + 1);
    assert.equal(published.ok, true);
    if (!published.ok) return;
    assert.equal(published.data.product.published, true);
    assert.equal(published.data.product.priceWei, 4_000_000_000_000_000n);
    assert.equal(published.state.drafts.length, 0);
    const boughtNew = purchase(published.state, DEMO_MEMBER, published.data.product.id, T0 + 2);
    assert.equal(boughtNew.ok, true);
    const stranger = publishDraft(draft.state, DEMO_MEMBER, draft.data.draft.id, T0 + 1);
    assert.equal(stranger.ok, false);
    const copy = duplicateDraft(draft.state, DEMO_ISSUER, draft.data.draft.id, T0 + 3);
    assert.equal(copy.ok, true);
  });

  it("restores versioned state and drops corrupt snapshots", () => {
    const state = tick(bought(), T0 + SYNC_DELAY_MS);
    const restored = roundTripState(state);
    assert.equal(restored.products[0]?.priceWei, state.products[0]?.priceWei);
    assert.equal(restored.memberships.length, 1);
    assert.equal(hasAccess(restored, DEMO_MEMBER, FOUNDERS_ID, RESOURCE_PERMISSION_ID, T0 + SYNC_DELAY_MS), true);
    const reset = hydrateState({ schemaVersion: 0, products: [] });
    assert.equal(reset.memberships.length, 0);
    assert.equal(reset.products.length, 2);
    assert.equal(hydrateState(null).schemaVersion, 1);
  });

  it("does not fabricate live contract calls", async () => {
    assert.equal(contractsConfigured(), false);
    const result = await livePurchase();
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "NOT_CONFIGURED");
  });
});
