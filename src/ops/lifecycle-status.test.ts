import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lifecycleSentence, type LifecycleFlags } from "./lifecycle-status.ts";

const done: LifecycleFlags = {
  registry: true,
  coordinator: true,
  controller: true,
  arcade: true,
  destination: true,
  coordinatorReserve: true,
  controllerReserve: true,
  activated: true,
  purchased: true,
  destinationAccess: true,
  premium: true,
  problems: [],
};

describe("signer lifecycle status", () => {
  it("does not leave a pending activation message after premium is verified", () => {
    const sentence = lifecycleSentence(done, true);
    assert.equal(sentence, "Autonomous cross-chain membership lifecycle verified.");
    assert.equal(sentence.includes("awaiting"), false);
    assert.equal(sentence.includes("not active"), false);
  });

  it("keeps origin confirmation distinct from destination access", () => {
    const sentence = lifecycleSentence({ ...done, destinationAccess: false, premium: false }, true);
    assert.match(sentence, /Destination access is not active/);
    assert.equal(sentence.includes("verified."), false);
  });
});
