import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { affordableOperations, protocolFeeWei } from "./funding.ts";

describe("callback budget", () => {
  it("counts one conservative destination callback and keeps the rest for recovery", () => {
    const reserve = 14_999_732_973_498_495n;
    const fee = protocolFeeWei(20_000_000_000n, 1100n, 300_000n, 150_000n);
    assert.equal(fee, 9_900_000_000_000_000n);
    assert.equal(affordableOperations(reserve, fee), 1);
    assert.equal(affordableOperations(reserve - fee, fee), 0);
  });

  it("does not treat today's tiny Sepolia gas price as spare capacity", () => {
    const reserve = 14_999_732_973_498_495n;
    const spot = protocolFeeWei(537_001n, 1100n, 300_000n, 150_000n);
    assert.ok(affordableOperations(reserve, spot) > 1000);
    const spike = protocolFeeWei(50_000_000_000n, 1100n, 300_000n, 150_000n);
    assert.equal(affordableOperations(reserve, spike), 0);
  });
});
