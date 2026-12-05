import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

function load(name: string): Array<{ type: string; name?: string }> {
  const raw = readFileSync(new URL(`./abis/${name}.json`, import.meta.url), "utf8");
  const abi = JSON.parse(raw) as Array<{ type: string; name?: string }>;
  assert.ok(Array.isArray(abi));
  return abi;
}

function names(abi: Array<{ type: string; name?: string }>, type: string): string[] {
  return abi.filter((item) => item.type === type).map((item) => item.name ?? "");
}

describe("compiled contract ABIs", () => {
  it("exports the origin membership surface", () => {
    const abi = load("MembershipRegistry");
    for (const name of [
      "purchasePass",
      "renewPass",
      "revokePass",
      "resyncMembership",
      "getPass",
      "getMembership",
      "isMembershipActive",
      "withdraw",
    ]) {
      assert.ok(names(abi, "function").includes(name), name);
    }
    assert.ok(names(abi, "event").includes("MembershipUpdated"));
  });

  it("exports destination access and arcade surfaces", () => {
    const access = load("AccessController");
    assert.ok(names(access, "function").includes("applyMembershipUpdate"));
    assert.ok(names(access, "function").includes("hasAccess"));
    assert.ok(names(access, "function").includes("getEntitlement"));
    const arcade = load("EtherArcade");
    assert.ok(names(arcade, "function").includes("generateStandard"));
    assert.ok(names(arcade, "function").includes("generatePremium"));
    assert.ok(names(arcade, "function").includes("getResourceBalance"));
  });

  it("exports the coordinator surface without enabling live checkout", () => {
    const abi = load("EtherPassCoordinator");
    for (const name of [
      "react",
      "configureDestination",
      "activateSubscription",
      "suspendSubscription",
      "resumeSubscription",
      "coverReactiveDebt",
      "subscriptionCriteria",
    ]) {
      assert.ok(names(abi, "function").includes(name), name);
    }
    assert.ok(names(abi, "event").includes("MembershipCallbackRequested"));
    assert.equal(names(abi, "event").includes("MembershipSynchronized"), false);
  });
});
