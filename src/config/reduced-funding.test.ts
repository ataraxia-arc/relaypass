import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PLAN } from "../../scripts/etherpass-signer-readiness.mjs";
import { REDUCED, assessReducedFunding, budgetPrice } from "./reduced-funding.ts";

const ETH = 10n ** 18n;
const live = {
  baseWei: 6_000_000_000_000_000n,
  sepoliaWei: 50_000_000_000_000_000n,
  lasnaWei: 0n,
  baseGasPrice: 6_000_000n,
  sepoliaGasPrice: 160n,
  lasnaGasPrice: 112_000_000_000n,
  sepoliaCoeffPer1000: 1100n,
  sepoliaExtraGas: 150_000n,
  lasnaCoeffPer1000: 1000n,
  lasnaExtraGas: 100_000n,
};

describe("reduced one-lifecycle funding", () => {
  it("keeps the conservative reserves unchanged", () => {
    assert.equal(PLAN.coordinatorReserveWei, 2n * ETH);
    assert.equal(PLAN.controllerReserveWei, 50_000_000_000_000_000n);
    assert.equal(REDUCED.coordinatorReserveWei, ETH);
    assert.equal(REDUCED.controllerReserveWei, 15_000_000_000_000_000n);
    assert.equal(REDUCED.callbackGasLimit, 1_000_000n);
  });

  it("supports the faucet projection and still refuses deployment before Lasna is read", () => {
    const report = assessReducedFunding(live);
    assert.equal(report.faucetSupported, true);
    assert.equal(report.deploymentReady, false);
    assert.match(report.reasons.join(" "), /not been observed/);
    assert.equal(report.callbackFitsReserve, true);
    assert.equal(budgetPrice(live.baseGasPrice, REDUCED.planning.base), REDUCED.planning.base);
  });

  it("accepts deployment only from observed balances that cover one lifecycle", () => {
    const report = assessReducedFunding({
      ...live,
      sepoliaWei: 29_000_000_000_000_000n,
      lasnaWei: 2n * ETH,
    });
    assert.equal(report.deploymentReady, true);
    assert.equal(report.faucetSupported, false);
    assert.equal(report.reasons.length, 0);
  });

  it("rejects the faucet when a full callback no longer fits in 0.015 ETH", () => {
    const report = assessReducedFunding({ ...live, sepoliaGasPrice: 20_000_000_000n });
    assert.equal(report.faucetSupported, false);
    assert.equal(report.deploymentReady, false);
    assert.match(report.faucetReasons.join(" "), /0\.015 ETH reserve does not cover/);
  });

  it("rejects a 2 lREACT balance that cannot also pay the 1 lREACT reserve", () => {
    const report = assessReducedFunding({
      ...live,
      sepoliaWei: 29_000_000_000_000_000n,
      lasnaWei: REDUCED.coordinatorReserveWei,
    });
    assert.equal(report.deploymentReady, false);
    assert.match(report.reasons.join(" "), /1 lREACT reserve/);
  });

  it("does not charge a verified registry deploy against the remaining Base balance", () => {
    const spent = REDUCED.registryDeployGas * REDUCED.planning.base;
    const report = assessReducedFunding(
      {
        ...live,
        baseWei: 6_000_000_000_000_000n - spent,
        sepoliaWei: 29_000_000_000_000_000n,
        lasnaWei: 2n * ETH,
      },
      { baseGas: REDUCED.purchaseGas },
    );
    assert.equal(report.deploymentReady, true);
    assert.equal(report.faucetSupported, false);
  });
});
