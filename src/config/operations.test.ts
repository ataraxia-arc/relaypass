import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PUBLIC_OPERATION_ACTIVATION, publicOperationEnabled } from "./operations.ts";

describe("public operation activation", () => {
  it("enables only callback-free operations", () => {
    assert.equal(publicOperationEnabled("standard"), true);
    assert.equal(publicOperationEnabled("premium"), true);
    assert.equal(publicOperationEnabled("withdraw"), true);
    assert.equal(publicOperationEnabled("price"), true);
    assert.equal(publicOperationEnabled("sale"), true);
    assert.equal(publicOperationEnabled("purchase"), false);
    assert.equal(publicOperationEnabled("renew"), false);
    assert.equal(publicOperationEnabled("revoke"), false);
    assert.equal(publicOperationEnabled("resync"), false);
    assert.equal(PUBLIC_OPERATION_ACTIVATION.purchase, false);
  });
});
