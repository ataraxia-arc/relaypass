import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findActiveSubscription, FOUNDERS_TOPIC, MEMBERSHIP_TOPIC, type SubscriptionCriteria } from "./subscription-proof.ts";

const criteria: SubscriptionCriteria = {
  chainId: 84532,
  registry: "0x1111111111111111111111111111111111111111",
  coordinator: "0x2222222222222222222222222222222222222222",
  topic0: MEMBERSHIP_TOPIC,
  topic2: FOUNDERS_TOPIC,
};

function payload(active: boolean, topic2: string | null = FOUNDERS_TOPIC) {
  return {
    Version: 1,
    TopicFilters: [
      {
        Uid: "0xfilter",
        ChainId: 84532,
        Contract: "0x1111111111111111111111111111111111111111",
        Topics: [MEMBERSHIP_TOPIC, null, topic2, null],
        Configs: [{ Contract: "0x2222222222222222222222222222222222222222", RvmId: "0x3333333333333333333333333333333333333333", Active: active }],
      },
    ],
  };
}

describe("Lasna subscription proof", () => {
  it("accepts an active Founders filter and ignores local intent", () => {
    const proof = findActiveSubscription(payload(true), criteria);
    assert.equal(proof.active, true);
    assert.equal(proof.filterId, "0xfilter");
  });

  it("rejects an inactive config", () => {
    assert.equal(findActiveSubscription(payload(false), criteria).active, false);
  });

  it("rejects a different pass topic", () => {
    assert.equal(findActiveSubscription(payload(true, `0x${"0".repeat(63)}2`), criteria).active, false);
  });

  it("rejects a missing filter list", () => {
    assert.equal(findActiveSubscription({ TopicFilters: "nope" }, criteria).active, false);
  });
});
