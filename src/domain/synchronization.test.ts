import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deriveAccessStatus, type DestinationObservation, type OriginObservation } from "./synchronization.ts";

const origin = (patch: Partial<OriginObservation>): OriginObservation => ({
  record: "present",
  active: true,
  expired: false,
  version: 1n,
  ...patch,
});

const destination = (patch: Partial<DestinationObservation>): DestinationObservation => ({
  record: "present",
  active: true,
  expired: false,
  version: 1n,
  access: true,
  ...patch,
});

describe("cross-chain access derivation", () => {
  it("locks when neither side has a record", () => {
    const decision = deriveAccessStatus(
      { record: "missing", active: false, expired: false, version: 0n },
      { record: "missing", active: false, expired: false, version: 0n, access: false },
    );
    assert.equal(decision.phase, "premium-locked");
    assert.equal(decision.premiumAllowed, false);
  });

  it("treats a confirmed purchase without destination access as activating", () => {
    const decision = deriveAccessStatus(origin({}), destination({ record: "missing", active: false, access: false, version: 0n }));
    assert.equal(decision.phase, "activating");
    assert.equal(decision.premiumAllowed, false);
  });

  it("allows premium when versions match and the destination grants access", () => {
    const decision = deriveAccessStatus(origin({}), destination({}));
    assert.equal(decision.phase, "premium-available");
    assert.equal(decision.premiumAllowed, true);
  });

  it("keeps old destination access during a renewal", () => {
    const decision = deriveAccessStatus(origin({ version: 2n }), destination({ version: 1n }));
    assert.equal(decision.phase, "renewal-synchronizing");
    assert.equal(decision.premiumAllowed, true);
  });

  it("recognizes a renewal once the destination version catches up", () => {
    const decision = deriveAccessStatus(origin({ version: 2n }), destination({ version: 2n }));
    assert.equal(decision.phase, "premium-available");
  });

  it("keeps old destination access while a revocation is in transit", () => {
    const decision = deriveAccessStatus(origin({ version: 3n, active: false }), destination({ version: 2n }));
    assert.equal(decision.phase, "revocation-synchronizing");
    assert.equal(decision.premiumAllowed, true);
  });

  it("locks premium after the destination applies the revocation", () => {
    const decision = deriveAccessStatus(
      origin({ version: 3n, active: false }),
      destination({ version: 3n, active: false, access: false }),
    );
    assert.equal(decision.phase, "premium-locked");
  });

  it("locks an expired destination entitlement", () => {
    const decision = deriveAccessStatus(origin({}), destination({ expired: true, access: false }));
    assert.equal(decision.phase, "premium-locked");
  });

  it("uses an awaiting state when the observation window passes without a failure", () => {
    const decision = deriveAccessStatus(
      origin({}),
      destination({ record: "missing", active: false, access: false, version: 0n }),
      { callback: "unknown", windowExceeded: true },
    );
    assert.equal(decision.phase, "awaiting-confirmation");
  });

  it("locks a confirmed callback failure when no previous access exists", () => {
    const decision = deriveAccessStatus(
      origin({}),
      destination({ record: "missing", active: false, access: false, version: 0n }),
      { callback: "failed", windowExceeded: true },
    );
    assert.equal(decision.phase, "premium-locked");
  });

  it("keeps a previous valid destination permission when a later callback fails", () => {
    const decision = deriveAccessStatus(origin({ version: 2n }), destination({ version: 1n }), {
      callback: "failed",
      windowExceeded: true,
    });
    assert.equal(decision.premiumAllowed, true);
    assert.equal(decision.phase, "renewal-synchronizing");
  });

  it("treats a same-version resync as still active when both sides match", () => {
    const decision = deriveAccessStatus(origin({ version: 4n }), destination({ version: 4n }), {
      callback: "delivered",
      windowExceeded: false,
    });
    assert.equal(decision.phase, "premium-available");
  });

  it("does not treat an RPC miss as a missing membership", () => {
    const decision = deriveAccessStatus(origin({ record: "unavailable" }), destination({}));
    assert.equal(decision.phase, "access-unverified");
    assert.equal(decision.premiumAllowed, false);
  });

  it("refuses to trust a destination that is ahead of a fresh origin read", () => {
    const decision = deriveAccessStatus(origin({ version: 1n }), destination({ version: 2n }));
    assert.equal(decision.phase, "access-unverified");
  });

  it("does not allow premium when reactive observation is missing but destination access is false", () => {
    const decision = deriveAccessStatus(origin({}), destination({ access: false, active: false }), {
      callback: "unknown",
      windowExceeded: false,
    });
    assert.equal(decision.premiumAllowed, false);
  });

  it("allows premium from the destination read even when reactive observation is unavailable", () => {
    const decision = deriveAccessStatus(origin({}), destination({}), { callback: "unknown", windowExceeded: false });
    assert.equal(decision.phase, "premium-available");
  });
});
